-- GTM Engine: core data model (PostgreSQL / Supabase)
-- One CRM for every track. Track-specific behaviour (stages, playbooks, weights)
-- hangs off the `track` field instead of separate pipelines.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Fixed value lists (enums). Dropdowns stop messy data at the source.
-- ---------------------------------------------------------------------------
create type track_type as enum ('big_tech', 'startup_network', 'part_time');
create type tier_type as enum ('A', 'B', 'C');
create type persona_type as enum (
  'founder', 'hiring_manager', 'team_member', 'recruiter',
  'head_of_sales', 'revops', 'executive', 'other'
);
create type source_type as enum ('rule', 'ai', 'human');
create type review_status as enum ('auto_applied', 'needs_review', 'confirmed', 'rejected');
create type signal_kind as enum (
  'job_post', 'funding', 'exec_hire', 'site_visit', 'news', 'reply', 'other'
);
create type activity_kind as enum ('email_out', 'email_in', 'linkedin', 'call', 'meeting', 'note');
create type answer_risk as enum ('standard', 'risky');           -- risky = legal / self-ID / attestation
create type field_status as enum ('filled', 'escalated', 'blank');

-- ---------------------------------------------------------------------------
-- Core entities
-- ---------------------------------------------------------------------------
create table companies (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  domain          text unique,                 -- dedupe key
  track           track_type not null,
  funding_stage   text,
  headcount       int,
  tools_mentioned text[] default '{}',         -- from job descriptions
  sponsors_visa   boolean,                     -- null = unknown
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table contacts (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references companies(id) on delete cascade,
  full_name        text not null,
  raw_title        text,
  persona          persona_type,               -- normalised via title_lookup
  department       text,
  email            text,
  email_verified   boolean not null default false,
  linkedin_url     text,
  schools          text[] default '{}',        -- for alumni matching (CMU, Exeter)
  past_employers   text[] default '{}',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (company_id, email)
);

-- One row per thing being pursued: a job application, a networking thread, a part-time pitch.
create table opportunities (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references companies(id) on delete cascade,
  track         track_type not null,
  title         text not null,                 -- e.g. "GTM Engineer Intern"
  job_url       text,
  stage         text not null,                 -- validated against track_stages below
  owner_note    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Each track has its own ordered stage list (one CRM, several pipelines).
create table track_stages (
  track       track_type not null,
  stage       text not null,
  position    int not null,
  primary key (track, stage)
);

create table opportunity_contacts (
  opportunity_id uuid references opportunities(id) on delete cascade,
  contact_id     uuid references contacts(id) on delete cascade,
  role           text,                         -- decision_maker / referrer / recruiter ... (auto-tagged)
  role_source    source_type,
  role_status    review_status default 'needs_review',
  role_reason    text,
  primary key (opportunity_id, contact_id)
);

create table activities (
  id             uuid primary key default gen_random_uuid(),
  contact_id     uuid references contacts(id) on delete set null,
  opportunity_id uuid references opportunities(id) on delete set null,
  kind           activity_kind not null,
  occurred_at    timestamptz not null default now(),
  subject        text,
  body           text,
  transcript_url text
);

create table signals (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references companies(id) on delete cascade,
  kind         signal_kind not null,
  detected_at  timestamptz not null default now(),
  source       text,                           -- which feed / tool
  payload      jsonb default '{}'
);

-- ---------------------------------------------------------------------------
-- Scoring (every score keeps its reason, model and version so it can be audited)
-- ---------------------------------------------------------------------------
create table company_scores (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references companies(id) on delete cascade,
  fit_score      int check (fit_score between 0 and 100),
  timing_score   int check (timing_score between 0 and 100),
  tier           tier_type,
  reason         text,
  model          text,                         -- e.g. claude-sonnet-5-5, or 'formula'
  scorer_version text not null,
  scored_at      timestamptz not null default now()
);

create table contact_scores (
  id             uuid primary key default gen_random_uuid(),
  contact_id     uuid not null references contacts(id) on delete cascade,
  opportunity_id uuid references opportunities(id) on delete cascade,
  score          int check (score between 0 and 100),
  tags           text[] default '{}',          -- e.g. {alumni_cmu, same_department, hiring_manager}
  reason         text,
  scorer_version text not null,
  scored_at      timestamptz not null default now()
);

-- Rules first: known title -> persona answers. AI only sees titles not in here.
create table title_lookup (
  raw_title_normalised text primary key,       -- lower-cased, trimmed
  persona              persona_type not null,
  source               source_type not null,
  confirmed            boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Apply branch
-- ---------------------------------------------------------------------------
create table answer_bank (
  question_id        text primary key,         -- e.g. 'work_auth_sponsorship'
  canonical_question text not null,
  answer             text not null,
  risk               answer_risk not null default 'standard',
  approved           boolean not null default false,  -- only approved answers are ever auto-filled
  updated_at         timestamptz not null default now()
);

create table application_fields (
  id                  uuid primary key default gen_random_uuid(),
  opportunity_id      uuid not null references opportunities(id) on delete cascade,
  platform            text,                    -- greenhouse / lever / ashby / workday / other
  raw_question        text not null,
  matched_question_id text references answer_bank(question_id),
  match_confidence    numeric(4,3),
  status              field_status not null,
  escalation_reason   text,                    -- essay / unknown / risky / captcha
  ai_draft            text,
  final_answer        text,
  edited_by_human     boolean not null default false,
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Evals: labelled examples and run results for every AI step
-- ---------------------------------------------------------------------------
create table eval_cases (
  id         uuid primary key default gen_random_uuid(),
  step       text not null,                    -- title_mapping / company_tier / role_tagging / question_match / draft
  input      jsonb not null,
  expected   jsonb not null
);

create table eval_runs (
  id            uuid primary key default gen_random_uuid(),
  step          text not null,
  model         text not null,
  prompt_version text not null,
  cases_total   int not null,
  cases_correct int not null,
  cost_usd      numeric(10,4),
  ran_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Seed: stages per track
-- ---------------------------------------------------------------------------
insert into track_stages (track, stage, position) values
  ('big_tech', 'sourced', 1), ('big_tech', 'applied', 2), ('big_tech', 'recruiter_screen', 3),
  ('big_tech', 'interviews', 4), ('big_tech', 'offer', 5), ('big_tech', 'closed', 6),
  ('startup_network', 'researched', 1), ('startup_network', 'reached_out', 2),
  ('startup_network', 'chat', 3), ('startup_network', 'trial_project', 4), ('startup_network', 'closed', 5),
  ('part_time', 'pitched', 1), ('part_time', 'scoped', 2), ('part_time', 'started', 3), ('part_time', 'closed', 4);

-- Useful indexes
create index on contacts (company_id);
create index on opportunities (company_id, track);
create index on signals (company_id, detected_at desc);
create index on company_scores (company_id, scored_at desc);
create index on application_fields (opportunity_id, status);

-- ---------------------------------------------------------------------------
-- Row level security: on for every table. No policies yet, so the public
-- (anon) API can read nothing; server-side automations use the service role.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

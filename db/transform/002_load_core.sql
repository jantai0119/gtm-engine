-- T of ELT, part 2: staging -> core tables. Idempotent: re-running after a new
-- notion-sync updates existing rows (matched on Notion page id) and adds new ones.
-- Run db/transform/dry_run.sql first and read it.

begin;

-- 1. One company per merge key; display name = most common raw spelling.
with names as (
  select company_key, company_raw, count(*) n,
         row_number() over (partition by company_key order by count(*) desc, company_raw) rn
  from stg_notion_applications
  where company_key is not null
  group by company_key, company_raw
)
insert into companies (name, name_key)
select company_raw, company_key from names where rn = 1
on conflict (name_key) do nothing;

-- 2. Record how each raw spelling was resolved (rule vs override), for review.
insert into company_name_map (raw_name_key, company_id, source, confirmed)
select distinct on (company_key(s.company_raw))
       company_key(s.company_raw), c.id,
       case when s.key_overridden then 'ai'::source_type else 'rule'::source_type end,
       not s.key_overridden
from stg_notion_applications s
join companies c on c.name_key = s.company_key
where s.company_key is not null
on conflict (raw_name_key) do update set company_id = excluded.company_id;

-- 3. Opportunities.
insert into opportunities (
  company_id, track, title, job_url, stage, notion_page_id, posting_url, req_id, fit, why_fit,
  source, location, internship_term, date_applied, deadline, resume_version, confirmation,
  work_auth_notes, high_priority, pipeline_owner, notes, created_at, updated_at)
select c.id, 'posted_role', coalesce(s.role, s.title), s.notion_url, s.status, s.page_id,
       s.posting_url, s.req_id, s.fit, s.why_fit, s.source, s.location, s.internship_term,
       s.date_applied, s.deadline, s.resume_version, s.confirmation, s.work_auth_notes,
       s.high_priority, s.pipeline_owner, s.notes, s.created_at, s.updated_at
from stg_notion_applications s
join companies c on c.name_key = s.company_key
where not s.archived
on conflict (notion_page_id) do update set
  company_id = excluded.company_id, title = excluded.title, stage = excluded.stage,
  posting_url = excluded.posting_url, req_id = excluded.req_id, fit = excluded.fit,
  why_fit = excluded.why_fit, source = excluded.source, location = excluded.location,
  internship_term = excluded.internship_term, date_applied = excluded.date_applied,
  deadline = excluded.deadline, resume_version = excluded.resume_version,
  confirmation = excluded.confirmation, work_auth_notes = excluded.work_auth_notes,
  high_priority = excluded.high_priority, pipeline_owner = excluded.pipeline_owner,
  notes = excluded.notes, updated_at = excluded.updated_at;

commit;

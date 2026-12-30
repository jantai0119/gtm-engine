# gtm-engine — brief for coding agents

Jan Tai's job-search CRM, built as a GTM-engineering portfolio project: find roles, log them,
triage, apply, follow up — with scripts doing the fixed work and models only making judgement
calls. Jan is learning as he builds: explain what you change in plain words, briefly.

## Read first
- `docs/system-overview.md` — what's done, in progress, next
- `docs/integrations.md` — every outside service: auth, secret names, limits, gotchas
- `docs/scout-rules.md` — the single source of truth for what roles count and how they're handled
- `docs/backlog.md` — agreed ideas not started
- `docs/decisions/` — ADRs (why each tool was chosen); add one for any real choice

## Layout
- `db/schema.sql` — core tables. `db/transform/` — Notion → Supabase ELT (done, one-time). `db/intake/` — intake rules
- `supabase/functions/` — Edge Functions: `notion-sync` (legacy import), `add-role` (scout intake)
- `web/` — tracker app (Next.js 16, App Router, `proxy.ts` not middleware), hosted on Vercel, root dir `web`
- `scouts/grok/` — legacy Grok scout snapshot, scripts and prompts (being replaced; don't extend)

## Stack
- Supabase project `gtm-engine`, ref `lfvmixjamalglckpivab`, us-east-1. Postgres + Edge Functions (Deno/TypeScript)
- Vercel deploys `web/` from GitHub `main`
- Key tables: `companies`, `opportunities` (track `posted_role`, stage must exist in `track_stages`),
  `company_name_map`, `company_key_overrides`, `intake_events`, `app_users`
- Company matching: `company_key()` + `company_key_overrides`. Intake: `ingest_role()`.

## Rules (non-negotiable)
- **Never put secret values in code, commits, docs or chat.** Name them only. Secrets live in Supabase
  Edge Function secrets, Vercel env vars, or a git-ignored `.env`. Publishable/anon keys are public by design.
- **RLS stays on for every table.** The tracker reads/writes as the logged-in user; access is the
  `app_users` allow-list via `is_app_user()`. Server-side jobs use the service role inside Edge Functions only.
- **Writes get a dry run first** (`?dry_run=1` on intake; read-only SELECT checks before bulk SQL). Bulk changes are idempotent.
- **Schema changes are migrations**, and the SQL is also saved in the repo.
- **Never auto-submit an application without passing `docs/scout-rules.md` checks.** Never guess an answer
  to an eligibility question. Never solve CAPTCHAs. No LinkedIn scraping or automation.
- Rules first, AI second: if a check can be code (dates, caps, sponsorship wording, dedupe), make it code.
- Every automated action is logged so coverage, error rate and cost can be measured.

## Current focus (Dec 31, 2026)
1. Tracker v1 deployed and Jan logged in (Supabase Auth URL config must include the Vercel URL)
2. Board checker in the repo: company + ATS registry table, scheduled poll of Greenhouse/Ashby/Lever/Workday
   feeds, diff against last run, new roles into `ingest_role()`, coverage metrics per run
3. Scoring step: rules + model, versioned prompt, labelled eval set, cost per role
4. Move the application bot to read approvals from Supabase, then stop Notion writes

## Conventions
- Commit small, with messages that say what and why. Push to `main` unless the change is risky; then branch.
- Plain language in docs. Dates as "Dec 31, 2026".

# Integrations

How each outside service is wired into gtm-engine: what it's for, how we authenticate,
where the credential lives, limits, and gotchas. Read this before touching any integration.

**Rule: this file names secrets, it never contains their values.** Values live in
Supabase Edge Function secrets or a local `.env` (git-ignored).

---

## Supabase (database + server-side code)

| | |
|---|---|
| Purpose | Source of truth: Postgres database, Edge Functions |
| Project | `gtm-engine`, ref `lfvmixjamalglckpivab`, region us-east-1, free tier |
| Account | Jan's Supabase org (jantaihongching0119@gmail.com) |
| Claude access | Supabase MCP connector (migrations, SQL, deploy functions) |
| API URL | `https://lfvmixjamalglckpivab.supabase.co` |

**Keys**
- `anon` / publishable key: public by design. With RLS on and no policies, it can read nothing.
- `service_role` key: full access, bypasses RLS. Only used inside Edge Functions, where
  Supabase injects it as `SUPABASE_SERVICE_ROLE_KEY`. Never put it in code, chat, or the browser.

**Security model:** RLS is enabled on every table with no policies. Only server-side
code (service role) reads or writes. Add policies when a front end needs direct access.

**Gotchas**
- The cloud workspace Claude runs in cannot reach `*.supabase.co` directly. Anything that
  needs an HTTP call into Supabase goes through the MCP, or the database calls out itself
  via `pg_net` (`net.http_post`; read results from `net._http_response`).
- Schema changes: `apply_migration`. Data queries: `execute_sql`.

## Notion (legacy tracker, being retired)

| | |
|---|---|
| Purpose | Old job tracker. Source for the one-time migration and catch-up syncs |
| Database | Applications, id `d759f617cb3347529adc232cb2c7a5f7` (under "Official Job Tracker") |
| Ignored | Companies db (old, 27 rows), Contacts db (empty) |
| Auth | Internal connection `gtm-engine-sync`, read-only, shared with the Applications db only |
| Secret | `NOTION_TOKEN` (Supabase Edge Function secret) |
| API version | `2022-06-28`, `POST /v1/databases/{id}/query` |

**Limits**
- 100 rows per request; page with `start_cursor` / `next_cursor`.
- Rate limit is roughly 3 requests/second on average; a `429` response carries `Retry-After`.
  `notion-sync` waits and retries.
- Claude's Notion MCP connector has a workspace-wide quota for SQL/rows queries (hit it once
  during migration; resets in about an hour). View-mode queries on a saved view still work.

**Gotchas**
- Each property type has a different JSON shape (title / rich_text arrays, select.name,
  date.start, checkbox, url). Parsing lives in `stg_notion_applications`.
- Relation properties (Company page, People) point at databases the connection can't see,
  so they arrive as bare IDs. Ignored.

## Edge Functions

| Function | What it does | Needs | Trigger |
|---|---|---|---|
| `notion-sync` | Copies every Applications page, untouched, into `raw_notion_applications` (upsert on page id) | `NOTION_TOKEN` | Manual, via `pg_net` from SQL |
| `add-role` | Intake for scouts: validates, dedupes and saves roles via `ingest_role()`; logs to `intake_events`. JWT off; auth is header `x-intake-key` | `INTAKE_KEY` | Grok scout tasks (POST, `?dry_run=1` to test) |

Code: `supabase/functions/<name>/index.ts`. The repo copy is the master; redeploy from it.
`notion-sync` has JWT verification on (callers send the anon key as `Authorization: Bearer <anon>`). `add-role` has it off and checks its own `x-intake-key` instead, so scouts never need a Supabase key.

## Data flow (ELT)

```
Notion API --notion-sync--> raw_notion_applications (jsonb, untouched)
          --stg_notion_applications view (typed columns, company_key)-->
          --db/transform/002_load_core.sql--> companies, company_name_map, opportunities
```

Re-run order after new Notion data: call `notion-sync` → read `db/transform/dry_run.sql`
→ run `002_load_core.sql`. All steps are idempotent.

## Vercel (tracker hosting)

| | |
|---|---|
| Purpose | Hosts the tracker web app (`web/`, Next.js 16) |
| Deploys | Automatically from GitHub `main` (Vercel Git integration); project root directory `web` |
| Env vars | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (both public by design) |
| Auth | Supabase magic-link login; RLS lets only emails in `app_users` read or update roles |

**Gotchas**
- The cloud workspace can't reach Vercel's API, so the CLI can't deploy from here. Deploys go through GitHub.
- Supabase Auth must list the Vercel URL under Authentication → URL Configuration (Site URL and
  Redirect URLs, e.g. `https://<app>.vercel.app/auth/callback`), or login links fail.

## Figma

| | |
|---|---|
| Purpose | Architecture diagrams (FigJam) |
| Account | jant@andrew.cmu.edu, team "Jan Tai's team" (not the Gmail account) |
| Board | https://www.figma.com/board/OBH6STCGwiZASeuBIpPBnz |

## Planned (not wired yet)

| Service | For | Secret name |
|---|---|---|
| Anthropic API | Reasoning stage: scoring, tagging, question matching | `ANTHROPIC_API_KEY` |
| n8n | Orchestration / scheduled runs | `N8N_WEBHOOK_BASE_URL` |
| GitHub | Code hosting | (repo name pending) |

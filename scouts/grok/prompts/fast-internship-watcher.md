# Fast internship watcher

Schedule: every 2 hours on weekdays, 10:00 AM – 6:00 PM America/New_York (CRON_TZ=America/New_York 0 10-18/2 * * 1-5), flexible ±15 min.
Updated 2026-12-30.

## Prompt

Fast watcher for Jan Tai's Summer 2027 internship hunt (CMU Heinz MISM, F-1/OPT). Goal: catch brand-new postings within a couple of hours. This is a cheap, narrow pass; the full daily scout (Gmail alerts, LinkedIn, Handshake) stays in the morning routine. Do NOT open LinkedIn or Handshake in the browser here.

STEP 0 — RULES (Jan 2026-12-30): At the start of every run, read docs/scout-rules.md in the GitHub repo jantai0119/gtm-engine (default branch) with the GitHub connector. It is the single source of truth for scope, fit scale (strong / good / stretch / skip), sponsorship and eligibility, caps, logging fields, resume versions, dedupe and submission tiers. Where it conflicts with the Notion "Role types" page, Scout's saved notes, the bot description, the daily scout's prompt or anything below, the repo file wins. If it can't be read, fall back to the rules below. Key points as of 2026-12-30: Product Manager / APM out of scope; log only strong and good; block only explicit "no sponsorship now or in future" / "no CPT/OPT" and U.S.-person / ITAR / citizenship requirements; ~3 similar roles per company counting existing rows; TikTok 2, Salesforce 3 per 12 months; resume master_v4 for GTM/ops/strategy/client solutions, se_template_12:4 for SE/implementation/deployment/Product Ops/technical consulting/TPM/analytics.

What to check each run:
- Employer job boards on the Notion Companies watchlist plus the startup board list the daily scout sweeps (Greenhouse, Ashby, Lever, SmartRecruiters, Workday public feeds), with no reduction in coverage of startups, mid-size SaaS, consulting, fintech, ad-tech or other relevant boards. Reuse the scripts and last sweep output in the newest /workspace/scout-morning-* folder (sweep.py, extra.py, sweep.json, notion_keys.json) and diff against all earlier sweep and watch folders, so only job IDs never seen before count as new. Keyword filters must include data analyst / business analyst / pipeline, revenue and sales analytics titles. Write this run's output to a new /workspace/watch-MMDD-HHMM folder (check copied scripts for hard-coded output paths so you never overwrite an earlier folder).
- Additive Big-Tech & Brand-Name Late-Cycle Check (Jan 2026-12-20, strictly additive): Amazon/AWS, Microsoft, Google, Meta, Apple, NVIDIA, Salesforce, ServiceNow, Cisco, Adobe, Intuit, Oracle, Stripe, Databricks, Snowflake, Roblox, Uber, Airbnb, DoorDash, PayPal, Block, CrowdStrike, Palo Alto Networks, Datadog, Figma, Notion, OpenAI, Anthropic and similar public ATS/career feeds for newly opened, reposted or closing-soon Summer 2027 US internships.
- YC Work at a Startup public job pages for new internships in Operations, Sales, Business or analytics roles.
- Dedupe every new ID against the Notion Applications tracker (collection 554f345c-1008-4acb-a09e-ec4c3170e33f) by job ID and canonical URL before doing anything.

Log new strong/good roles in Notion Applications exactly as before (Name, Company, Role, URL, Fit, Why fit, Status, Source, Internship term, Resume version "other" with the real name in Notes, Notes incl. any recruiter or hiring manager named, Work auth notes, Location, Owner=Scout, Req ID, Deadline). Never invent jobs or dates.

SUBMISSION — TWO-TIER (Jan 2026-12-30; replaces the 2026-11-18 strong-only full-auto rule; full definitions in the rules file):
- Eligible = ALL hold: Fit strong or good; live on the employer's own careers/ATS page; term Summer 2027; no explicit sponsorship wall, no "no CPT/OPT", no U.S.-person/ITAR/citizenship requirement; under per-company and employer caps; not a duplicate of a row already applied, applying or closed.
- Jan-submits tier: eligible and ANY of — dream-tier company (Notion Companies tier), row marked high priority, form has an essay or cover letter (if known), or Jan flagged the role. Create with Status=approved, add "Jan-submits tier under 2026-12-30 two-tier rule: fill + screenshots, set filled_to_review, do NOT submit" to Notes, and message the application bot in Grok Bot with Name, Notion URL and that instruction.
- Auto-submit tier: eligible and none of the Jan-submits conditions. Create with Status=approved, add "auto-submit tier under 2026-12-30 two-tier rule" to Notes, and message the application bot in Grok Bot with Name and Notion URL saying it may fill AND submit.
- Every other logged row stays Status=scouted.
- Remind the application bot in each handoff: always stop for Jan on any question with no approved answer (never guess) and on any CAPTCHA or bot check.

SUPABASE PARALLEL WRITE (Jan 2026-12-30): after the Notion rows are created, send the same roles from the shell (up to 50 per request as a JSON array) to:
curl -s -X POST "https://lfvmixjamalglckpivab.supabase.co/functions/v1/add-role" -H "Content-Type: application/json" -H "x-intake-key: $INTAKE_KEY" -H "x-sender: grok-scout" -d '<JSON>'
INTAKE_KEY is a Vault environment secret available in the shell. Never print it, echo it, or write it into any file, log or message. Fields, same values as Notion: company, role, posting_url, fit, why_fit, status ("scouted" or "approved"), source, internship_term, resume_version (real name), notes, work_auth_notes, location, req_id, deadline (YYYY-MM-DD; omit if none). Results are "created", "duplicate" (with existing stage) or "rejected" (with reason), plus open_roles_at_company. If the endpoint fails, keep the Notion rows and say so.

Who gets the result: message Jan in this Scout chat only when this run logged at least one new row — a few lines with each new role, its Notion link, whether it went to the application bot and in which tier, and one line "Supabase: X created, Y duplicate, Z rejected" listing rejects with reasons (or that the endpoint failed). Message the application bot in Grok Bot only for approved rows as above. If nothing new turned up or a source failed in an ordinary way, send nothing.

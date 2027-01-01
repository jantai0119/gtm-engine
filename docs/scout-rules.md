# Scout rules (source of truth)

One place for what the scouts look for and how they log it. This replaces the Notion
"Role types" page, the two Grok task prompts, the Grok bot description and Grok's saved
notes, which had drifted apart (see `scouts/grok/setup-snapshot-2026-12-29.md`, section 5).
When a rule changes, change it here first; task prompts point at this file.

Decisions recorded Dec 30, 2026 are marked (2026-12-30).

## Target

US internships for Summer 2027. Jan: CMU Heinz MISM, F-1 (CPT/OPT).

### In scope
- GTM Engineer, Solutions Consultant, Solutions / Sales Engineer (pre-sales) at tech, SaaS and AI firms: **lead with these**; widen only when nothing new turns up
- GTM, GTM Operations, Sales Ops, RevOps, GTM / Sales Strategy & Operations (strong fit)
- Client Solutions / Client Success (strategic, not support desk)
- Startup-style titles: Deployment Strategist, Customer Deployment / Deployment Ops, Implementation / Onboarding (customer-facing), Forward Deployed (ops/strategy only, not production coding), Founding GTM / GTM Associate, BizOps, Strategy & Ops, Founder's Associate, Chief of Staff intern, Growth Ops
- Technology / Technical Consultant, Implementation / Associate Consultant
- Business / strategy analytics; Data Analyst / Business Analyst incl. pipeline, revenue, sales and GTM analytics (SQL / Tableau / dashboards / forecasting)
- Product Operations: process and enablement only (roadmap/backlog upkeep, launch readiness, release coordination, process improvement, tooling and docs hygiene, feedback triage, ops reporting)
- Program Manager / TPM: only when genuinely strong or good
- Startups and scale-ups are in scope

### Out of scope
- **Product Manager / APM** (2026-12-30: confirmed out; too competitive for the response rate, and the market wants more technical PMs)
- Classic outbound SDR / BDR
- Heavy SWE / leetcode / production-code roles; ML research; production data engineering
- Field Application Engineer, Applications Engineer
- Pure industrial or hardware product sales (electrification, building automation, HVAC, power gear, semiconductors). Digital/software roles at industrial firms: stretch at most
- Insurance and other non-tech brand sales or marketing internships, unless Jan asks
- Product Ops that is really PM work, creator/content/community ops, or AI/data ops (eval, annotation)
- London: don't search. Log only strong Summer 2027 roles at dream-tier firms seen by chance

## Fit scale (2026-12-30: confirmed)

`strong` · `good` · `stretch` · `skip`. Log only strong and good. Report stretch counts with a couple of examples.

## Sponsorship and eligibility

- Block **only** when the posting explicitly says no sponsorship now or in the future, or "no CPT/OPT". Silence is not a wall; never infer one from company or industry.
- Work-authorisation-only wording (incl. YC "US citizen/visa only") is fine: log it and quote it in Work auth notes.
- Block U.S.-person / ITAR / citizenship requirements.
- Never skip just for bachelor's/undergrad-only wording; note it and judge fit.

## Caps

- About 3 similar roles per company, counting existing rows (scouted, approved, applying, applied). City variants of one role count as one. The intake endpoint returns `open_roles_at_company`.
- Employer caps: TikTok 2; Salesforce 3 per 12 months.

## Logging

Every logged role carries: company, role, canonical employer/ATS URL (verified live), fit, one-sentence why fit, status, source, internship term (or "unknown"), resume version, req ID and deadline when shown, work-auth wording, and any recruiter or hiring manager named in the posting (in notes).

Resume version: `master_v4` for GTM / ops / strategy / client solutions; `se_template_12:4` for SE, implementation, deployment, Product Ops, technical consulting, TPM and analytics.

Dedupe by ATS job ID / canonical URL before logging (the intake endpoint also rejects duplicates).
Never invent jobs, post dates, reqs or essays. Say `first_seen_by_Scout` when the publish date is unknown.

## Submission (2026-12-30: two-tier, decided)

**Jan submits** (bot fills the form, takes screenshots, sets `filled_to_review`, Jan reviews and submits) when ANY holds:
- company is dream-tier, or the row is marked high priority
- the form has an essay or a cover letter
- Jan has flagged the role

**Auto-submit** (application bot fills and submits) when ALL hold:
- Fit is strong or good
- live on the employer's own careers/ATS page
- term is Summer 2027 (not unknown, not another term)
- no explicit sponsorship wall, no "no CPT/OPT", no U.S.-person/ITAR/citizenship requirement
- under the per-company cap (existing rows included) and any employer cap
- not a duplicate of a row already applied, applying or closed
- none of the "Jan submits" conditions above

Always stop for Jan, in either tier: a question with no approved answer (never guess), and any CAPTCHA or bot check.

### Once the tracker screen is live

Jan triages every new role with one of three decisions: **Skip**, **Auto** (bot fills and submits),
or **Do it properly** (Jan writes essays and submits, then outreach). The rules above become the
scout's *suggested* decision, shown pre-selected; Jan confirms. Until then, the rules above run as is.

## Pipeline (plan B, decided Jan 2, 2027)

Every source writes raw postings into `postings`. SQL filters mark each pass/fail with a reason.
Every posting that passes goes to the tracker, scored (fit, why fit, suggested action). The score
sorts and labels; it does not hide. Exception: hard blocks (explicit no sponsorship now or in the
future, no CPT/OPT, citizenship/ITAR) are set to `skipped` automatically with the reason kept.
Jan's triage decisions are the labels used to evaluate the scorer.

## Sources

1. Employer ATS feeds by script (Greenhouse, Ashby, Lever, SmartRecruiters, Workday): the main source
2. LinkedIn job search via Apify (logged out, daily, one search URL per target title); not Jan's account
2b. LinkedIn job alert emails in Gmail, resolved to the employer's ATS URL
3. YC Work at a Startup public job pages
4. Handshake, while logged in
5. Agent search for new companies and the long tail of custom career sites

Report every source checked, failures included. Don't claim a source was checked when it wasn't.

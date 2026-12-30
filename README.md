# GTM Engine

A job search run as a go-to-market motion. Companies are accounts, recruiters and founders are contacts, applications and networking threads are opportunities. The engine covers the full GTM engineering pipeline: sourcing, enrichment, orchestration, AI reasoning and output, plus an auto-apply branch, post-call automation, evals and a feedback loop.

Architecture diagram: [FigJam board](https://www.figma.com/board/OBH6STCGwiZASeuBIpPBnz)

## Principles

- **Rules first, AI second.** Fixed rules live in code (lookup tables, hard stops). AI is used only where judgment is needed.
- **One CRM, several tracks.** Big tech, startup networking and part-time share stages 1 to 4. Stages, playbooks and score weights differ per track.
- **Every AI output is auditable.** Scores and tags store a reason, the model and a version.
- **Humans stay in the loop where it matters.** Tier A outreach, risky application questions, essays and final submit are always reviewed.
- **Everything is measured.** Evals for every AI step, completion metrics for applications, reply and interview rates by track, tier and angle.

## Stack

| Layer | Tool | Why (see `docs/decisions`) |
|---|---|---|
| Database / CRM | Postgres on Supabase | ADR 0001 |
| Orchestration | n8n | ADR 0002 |
| Reasoning | Claude API (Haiku for classification, Sonnet for judgment) | ADR 0003 (to write) |
| Enrichment | Clay or Deepline waterfall | ADR 0004 (to write) |
| Application autofill | Playwright adapters per platform | ADR 0005 (to write) |
| Interface | Small web app built with Claude Code | ADR 0006 (to write) |

## Repository layout

```
db/schema.sql          Data model
docs/decisions/        Architecture decision records (tool choices, cost per action)
data/                  Seed data (answer bank, title lookup)
```

## Roadmap

| Phase | Scope | Done when |
|---|---|---|
| 0. Foundation | Repo, schema, decision log, accounts (Supabase, n8n, Claude API) | Schema deployed to Supabase |
| 1. CRM core | Import existing Notion tracker, basic interface over companies / contacts / opportunities | Current pipeline lives in the new CRM |
| 2. Enrich + clean | Waterfall enrichment, email verification, title lookup + AI fallback, track assignment | New companies arrive enriched and normalised |
| 3. Reasoning + evals | Company fit and timing scores, tiers, contact scoring, first eval sets | Scores stored with reasons; eval accuracy tracked |
| 4. Outreach | Tiered sequences, reply classifier, A/B angles | Outreach runs from the CRM with replies logged |
| 5. Apply | Answer bank, question matching, platform adapters, Blocked queue | Applications autofilled with completion metrics |
| 6. After contact + dashboard | Transcript auto-tagging, pre-call briefs, follow-ups, dashboard, recalibration | Feedback loop closed |

## Integrations

How each outside service (Supabase, Notion, Figma, planned APIs) is wired up, with limits and gotchas: [docs/integrations.md](docs/integrations.md).

## Start here

- [docs/system-overview.md](docs/system-overview.md): what runs today, what is being built, status of each piece
- [docs/scout-rules.md](docs/scout-rules.md): the single source of truth for what scouts look for
- [scouts/grok/](scouts/grok/): Grok scout setup snapshot and (soon) its scripts

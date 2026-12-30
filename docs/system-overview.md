# System overview

What runs today, what's being built, and where each piece lives.

## The pipeline

```
FIND            LOG                    REVIEW / APPLY              FOLLOW UP
scouts  ──►  Supabase (via add-role)  ──►  tracker screen  ──►  outreach, interviews
             companies, opportunities       application bot
```

## Status by piece (Dec 30, 2026)

| Piece | Old way (Notion era) | Target | Status |
|---|---|---|---|
| Database | Notion Applications db | Supabase Postgres (`companies`, `opportunities`, …) | **Done**. 370 companies, 885 roles migrated |
| Migration | — | `notion-sync` + SQL transforms (one-time ELT) | **Done**. Re-run only if needed |
| Scout writes | Grok writes rows into Notion | Grok POSTs to `add-role` endpoint | **Built**. Parallel run: Grok writes to both |
| Job-board checking | Grok's `sweep.py` on Grok's machine, unversioned | Scripts in this repo, scheduled, with coverage metrics | Scripts being moved into `scouts/grok/` |
| Rules | Spread over Notion, 2 prompts, bot description, Grok notes | `docs/scout-rules.md` | **Done**. Prompts to point here |
| Review screen | Notion table views | Tracker web app (`web/`) on Vercel, Jan-only login | **Live** (Dec 31, 2026); sign-ups disabled |
| Application bot | Reads approved rows from Notion | Reads from Supabase | After tracker screen |
| Enrichment + scoring | Grok's judgement in prompt | Script + model, with evals and cost per role | Later |

## Why it's built this way

- **Rules first, AI second.** Fixed scripts collect, dedupe and validate; models only make judgement calls (fit, why fit).
- **One source of truth** for data (Supabase) and for rules (`docs/scout-rules.md`).
- **Narrow keys.** Scouts get a key that can only add roles (`INTAKE_KEY`), never the database admin key.
- **Every action is logged.** `intake_events` records each attempt, so coverage and error rates can be measured.
- **Parallel run before cutover.** Notion stays live until the tracker screen and application bot have moved.

Details: `docs/integrations.md` (services, keys, limits) · `docs/decisions/` (why each tool was chosen).

# Postings (candidates from every source)

`postings` (renamed from `board_postings`, Jan 2, 2027) holds every posting any source finds:
`source` = `ats_board` (the scanner) | `linkedin_apify` | later `vc_board`, `yc`.

Per posting: source job id (`external_id`), company, title, location, source URL, `apply_url`,
`description`, `raw` JSON, first/last seen, then pipeline fields: `filter_status`/`filter_reason`,
score (`fit`, `why_fit`, `suggested_action`, `blocked`, `score_reason`, `scorer_version`, `model`,
`cost_usd`, `scored_at`) and `opportunity_id` once it reaches the tracker.

`ingest_runs`: one row per pulled run (e.g. Apify): fetched, new, passed filter, scored, sent, cost,
counts per filter reason, errors.

## Intake dedupe (`ingest_role()` v2)
Checked in order: source job id → normalised posting URL → company + req id → company + normalised
title (`title_key`, roles created in the last 180 days). Duplicates report which rule matched
(`matched_on`). Statuses accepted: scouted, approved, skipped (hard blocks). Also accepts
`suggested_action`, `source_job_id`, `posting_id`.

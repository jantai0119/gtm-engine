# LinkedIn via Apify

- Apify task `TESzykTom1y8xlz3L` (actor `curious_coder/linkedin-jobs-scraper`, logged out): 22 search URLs,
  `keywords=<role> intern`, `geoId=103644278` (US), `f_E=1`, `f_TPR=r86400` (24h), `sortBy=DD`.
  Logged-out pages ignored `f_E` alone, so "intern" is in each keyword. `f_JT=I` triggered a login wall.
- `linkedin-ingest` Edge Function (secret `APIFY_TOKEN`): latest SUCCEEDED run → skip if already in
  `ingest_runs` → dataset pages of 500 → `record_linkedin_postings()` in batches of 200 → `apply_posting_filters()`.
- pg_cron `linkedin-ingest` every 6 hours at :20 (idempotent).

## Filters (`apply_posting_filters()`, all sources)
fail: `title_or_location` (`title_matches()`), `wrong_term` (mentions 2028, not 2027).
pass + blocked: explicit sponsorship wall (a sentence with sponsor/immigration/work authorisation + a negation +
"in the future" or CPT/OPT/F-1), or a `role_filters` `block` pattern (ITAR, export-controlled, US person,
citizenship, clearance). Blocked postings reach the tracker auto-skipped with `block_reason`.
Tested on Truist, Enterprise (blocked), Planet (ITAR, blocked), SHRM "we do not sponsor work visas" and
"authorized without sponsorship" (kept, per docs/scout-rules.md).

## First run (Jan 2, 2027)
612 results, $1.22 (~$0.002 each). 136 passed (22%), 40 blocked, rest failed on title/location or term.
Yield per keyword: GTM 36/82, partnerships 16/55, revenue ops 14/28, strategy & ops 10/30 ... founders associate 0/20,
TPM 1/50, forward deployed 1/29. Passing set is still noisy (warehouse ops, insurance sales): scoring handles precision.

## Filter tightened (Jan 2, 2027)
Generic words (sales, operations, business, analyst, account, customer, growth) now only count in pairs
(e.g. "sales operations", "business analyst"); more non-US locations excluded. LinkedIn run 1 passes went
136 → 33 (+12 blocked). Scanner passes ~560. Remaining precision is the scoring step's job.

# Board checker

Polls company job boards directly (Greenhouse, Ashby, Lever, SmartRecruiters, Workday).

- `job_boards`: registry: one row per company board. Seeded Jan 1, 2027 from posting URLs (165)
  and Grok's lists (716 guesses). A 404 parks a board at once; other errors after 5 in a row.
- `board_postings`: every internship posting ever seen (`first_seen`, `last_seen`), with
  `matches_filter` from `title_matches()`. Unscored candidates = `matches_filter and opportunity_id is null`.
- `board_runs`: one row per run: boards checked/ok/failed, postings seen, new, new matches.
- `role_filters`: the title/location filter as data (require / keyword / exclude regex rows).
- `record_board_results()`: all per-board bookkeeping, called by the `check-boards` Edge Function.

Candidates are not sent to the tracker yet: the scoring step decides which become opportunities.

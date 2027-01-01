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

## Registry sources

| origin | boards | notes |
|---|---|---|
| `posting_url` | 165 | From posting URLs already in the tracker (confirmed real) |
| `grok_list` | 716 | From Grok's `sweep.py` / `extra.py` lists (guesses; 404s park themselves) |
| `oss_intern_engine` | 4,553 | From [zshah101/Automated-List-Of-Summer-2027-and-Fall-2026-Tech-Internships](https://github.com/zshah101/Automated-List-Of-Summer-2027-and-Fall-2026-Tech-Internships) (MIT license, © 2026 Shah Zain), `data/companies.json` at commit `09de609`. Imported Jan 1, 2027; skipped boards its health log marked failing 3+ times and Workday boards on custom hosts. |

Schedule: `pg_cron` job `check-boards`, every 5 minutes, 200 most overdue boards per call
(~2.5 hours per full cycle). A 120-board call takes ~15 seconds.

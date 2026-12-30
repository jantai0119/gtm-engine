# Scout scripts and prompts

Scripts are copied from the December 28, 2026 scout run (`scout-morning-1228`). Both prompts are the updated versions from December 30, 2026.

## Files

- `sweep.py` — Searches Greenhouse, Ashby, Lever, and Workday job boards for internship postings, filters them, and marks duplicates.
- `extra.py` — Loads the helper functions from `sweep.py` and searches an additional list of companies on Greenhouse, Ashby, and Lever. Run it from the same directory as `sweep.py`.
- `prompts/weekday-strong-tier-internship-scout.md` — Prompt for the weekday strong-tier internship scout.
- `prompts/fast-internship-watcher.md` — Prompt for the fast internship watcher.
- `setup-snapshot-2026-12-29.md` — Existing snapshot of Scout's setup as of December 29, 2026.

## Running the scripts

Both scripts use only the Python standard library and keep their original local paths. Before running, update the paths to the Notion deduplication input (`notion_all.txt`) and the output file, or create those local paths. Private input data and run outputs are not included.

## Credentials

Keys and credentials are excluded from this folder. Any keys are read from environment variables; for example, the prompts refer to the intake key as `$INTAKE_KEY`. The two scraping scripts use public job-board endpoints and do not require an API key.

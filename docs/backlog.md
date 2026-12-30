# Backlog

Agreed ideas not started yet. Newest at the bottom.

- **Model eval for the apply step** (2026-12-30). Run the same 30–50 real application forms through
  Haiku, Sonnet and others. Measure per model: % of fields correct against Jan's reviewed version,
  % escalated to Jan, and cost per successfully completed application. Test the answer-matching
  step (question → approved answer bank), where models differ. Write the result up as an ADR.
- **Triage flow in the tracker** (2026-12-30). Every new role gets one of three decisions from Jan:
  1. Skip → stage `skipped`
  2. Auto → approved; the application bot fills and submits
  3. Do it properly → approved; the bot fills the easy fields, Jan writes essays and submits;
     after submitting, find the recruiters and team members to contact
  The scout pre-selects a suggestion from the tier rules in `docs/scout-rules.md`; Jan confirms.
  Needs: `submit_mode` (auto | jan) and `suggested_action` columns on `opportunities`.
- **Tracker v1 scope** (2026-12-30): new roles to triage; backlog of unsubmitted roles sorted by
  deadline (636 scouted at migration); role detail with posting link; home stats: submitted
  count, upcoming deadlines, roles waiting on Jan.
- **Company info finder** (2026-12-30). A bot that gathers info on each company (funding, headcount,
  what they sell, recent news, visa sponsorship history, contacts) and shows it on the company page
  in the tracker. This is the enrichment stage. After tracker v1.

# Intake

Scouts add roles through the `add-role` Edge Function, which calls the
`ingest_role(payload, sender, dry_run)` database function. All rules live in SQL:

- validates: company and role required; status only `scouted` or `approved`; fit in strong/good/stretch/skip
- resolves the company with the same `company_key` + `company_key_overrides` rules as the Notion migration
- dedupes on normalised posting URL (tracking params and trailing slash stripped) or company + req id
- reports `open_roles_at_company` so the scout can apply the ~3-per-company cap
- logs every attempt, including rejects and duplicates, in `intake_events`

Applied to Supabase as migration `role_intake_endpoint_logic` (Dec 29, 2026).

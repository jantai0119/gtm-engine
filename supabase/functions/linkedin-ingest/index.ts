// LinkedIn via Apify (pull model). Finds the latest successful run of the Apify
// task, skips it if already ingested, pulls its dataset, saves every item into
// `postings` (source linkedin_apify), then runs the rules-first filter.
// Scoring is a separate step.
//
// Secrets: APIFY_TOKEN. Optional env: APIFY_TASK_ID (defaults below; not secret).
// Triggered by pg_cron; POST /functions/v1/linkedin-ingest (?force=1 re-ingests the last run).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const TASK_ID = Deno.env.get("APIFY_TASK_ID") ?? "TESzykTom1y8xlz3L";
const FIELDS = [
  "id", "title", "companyName", "location", "postedAt", "employmentType", "seniorityLevel",
  "link", "applyUrl", "descriptionText", "salary", "applicantsCount", "industries",
  "companyWebsite", "companyLinkedinUrl", "companyEmployeesCount",
  "jobPosterName", "jobPosterProfileUrl", "inputUrl",
].join(",");
const PAGE = 500;
const BATCH = 200;

const json = (body: unknown, status = 200) => Response.json(body, { status });

Deno.serve(async (req) => {
  const token = Deno.env.get("APIFY_TOKEN");
  if (!token) return json({ error: "APIFY_TOKEN secret is not set" }, 500);
  const force = ["1", "true"].includes(new URL(req.url).searchParams.get("force") ?? "");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // 1. latest successful run of the task
  const runRes = await fetch(
    `https://api.apify.com/v2/actor-tasks/${TASK_ID}/runs/last?status=SUCCEEDED`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!runRes.ok) return json({ error: "apify_run_lookup_failed", status: runRes.status, body: await runRes.text() }, 502);
  const run = (await runRes.json()).data;
  if (!run?.id) return json({ skipped: true, reason: "no successful run yet" });

  // 2. skip runs already ingested
  const { data: seen } = await supabase.from("ingest_runs").select("id").eq("source", "linkedin_apify").eq("external_run", run.id).limit(1);
  if (seen?.length && !force) return json({ skipped: true, reason: "run already ingested", apify_run: run.id });

  const { data: ir, error: irErr } = await supabase.from("ingest_runs")
    .insert({ source: "linkedin_apify", external_run: run.id, cost_usd: run.usageTotalUsd ?? 0 })
    .select("id").single();
  if (irErr) return json({ error: irErr.message }, 500);

  // 3. page through the dataset, saving in batches
  const errors: string[] = [];
  let fetched = 0;
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(
      `https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?clean=true&format=json&fields=${FIELDS}&offset=${offset}&limit=${PAGE}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) { errors.push(`dataset ${res.status} at offset ${offset}`); break; }
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) break;
    fetched += items.length;
    for (let i = 0; i < items.length; i += BATCH) {
      const { error } = await supabase.rpc("record_linkedin_postings", { p_run: ir.id, p_items: items.slice(i, i + BATCH) });
      if (error) errors.push(error.message);
    }
    if (items.length < PAGE) break;
  }

  // 4. rules-first filter over everything not yet filtered
  const { data: counts, error: fErr } = await supabase.rpc("apply_posting_filters");
  if (fErr) errors.push(fErr.message);

  await supabase.from("ingest_runs").update({
    finished_at: new Date().toISOString(),
    passed_filter: (counts?.pass ?? 0) + (counts?.pass_blocked ?? 0),
    filter_counts: counts ?? {},
    errors,
  }).eq("id", ir.id);

  return json({ apify_run: run.id, fetched, filter: counts, errors });
});

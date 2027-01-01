// Board checker: polls company job boards (Greenhouse, Ashby, Lever, SmartRecruiters,
// Workday), records every internship posting it sees, and flags new ones that match
// the role filter. All bookkeeping happens in SQL (record_board_results); this file
// only fetches and normalises.
//
// Each call checks the `limit` boards that are most overdue (default 120), so a
// scheduler calling it every 15 minutes cycles through the whole registry.
//
// POST /functions/v1/check-boards?limit=120
// Auth: Supabase JWT (the scheduler sends the public anon key). Worst case, someone
// with that key triggers an extra check of public job boards.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

type Board = {
  id: string; ats: string; token: string; wd_host: string | null; wd_site: string | null;
};
type Job = { external_id: string; title: string; location: string; url: string; posted_at: string };

const INTERN = /\b(intern|internship|co-?op)\b/i;   // pre-filter: only internships are stored
const CONCURRENCY = 10;
const TIMEOUT_MS = 15_000;
const UA = "gtm-engine-board-checker/1.0 (personal job search)";

class HttpError extends Error {}

async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers ?? {}) },
    });
    if (!res.ok) throw new HttpError(`http_${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

// deno-lint-ignore no-explicit-any
type Any = any;

async function fetchBoard(b: Board): Promise<Job[]> {
  const tok = encodeURIComponent(b.token);
  switch (b.ats) {
    case "greenhouse": {
      const d = (await getJson(`https://boards-api.greenhouse.io/v1/boards/${tok}/jobs`)) as Any;
      return (d.jobs ?? []).map((j: Any) => ({
        external_id: String(j.id), title: j.title, location: j.location?.name ?? "",
        url: j.absolute_url, posted_at: j.updated_at ?? "",
      }));
    }
    case "ashby": {
      const d = (await getJson(`https://api.ashbyhq.com/posting-api/job-board/${tok}`)) as Any;
      return (d.jobs ?? []).map((j: Any) => ({
        external_id: String(j.id), title: j.title, location: j.location ?? "",
        url: j.jobUrl, posted_at: j.publishedAt ?? "",
      }));
    }
    case "lever": {
      const d = (await getJson(`https://api.lever.co/v0/postings/${tok}?mode=json`)) as Any;
      return (Array.isArray(d) ? d : []).map((j: Any) => ({
        external_id: String(j.id), title: j.text, location: j.categories?.location ?? "",
        url: j.hostedUrl, posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : "",
      }));
    }
    case "smartrecruiters": {
      const d = (await getJson(`https://api.smartrecruiters.com/v1/companies/${tok}/postings?limit=100&q=intern`)) as Any;
      return (d.content ?? []).map((j: Any) => ({
        external_id: String(j.id), title: j.name,
        location: [j.location?.city, j.location?.region, j.location?.country].filter(Boolean).join(", "),
        url: `https://jobs.smartrecruiters.com/${b.token}/${j.id}`, posted_at: j.releasedDate ?? "",
      }));
    }
    case "workday": {
      if (!b.wd_host || !b.wd_site) throw new Error("workday board missing host/site");
      const out: Job[] = [];
      for (let offset = 0; offset < 100; offset += 20) {
        const d = (await getJson(`https://${b.wd_host}/wday/cxs/${tok}/${encodeURIComponent(b.wd_site)}/jobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText: "intern" }),
        })) as Any;
        const page = d.jobPostings ?? [];
        for (const j of page) {
          if (!j.title || !j.externalPath) continue;
          out.push({
            external_id: j.externalPath, title: j.title, location: j.locationsText ?? "",
            url: `https://${b.wd_host}/en-US/${b.wd_site}${j.externalPath}`, posted_at: j.postedOn ?? "",
          });
        }
        if (page.length < 20) break;
      }
      return out;
    }
    default:
      throw new Error(`unknown ats ${b.ats}`);
  }
}

Deno.serve(async (req) => {
  const limit = Math.min(Math.max(Number(new URL(req.url).searchParams.get("limit") ?? 120) || 120, 1), 400);
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: boards, error } = await supabase
    .from("job_boards")
    .select("id,ats,token,wd_host,wd_site")
    .eq("active", true)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const { data: run, error: runErr } = await supabase.from("board_runs").insert({}).select("id").single();
  if (runErr) return Response.json({ error: runErr.message }, { status: 500 });

  const queue = [...(boards as Board[])];
  async function worker() {
    for (let b = queue.shift(); b; b = queue.shift()) {
      try {
        const jobs = (await fetchBoard(b)).filter((j) => j.title && INTERN.test(j.title));
        await supabase.rpc("record_board_results", { p_board: b.id, p_run: run.id, p_jobs: jobs, p_error: null });
      } catch (e) {
        const msg = e instanceof HttpError ? e.message : `error: ${(e as Error).name === "AbortError" ? "timeout" : (e as Error).message}`;
        await supabase.rpc("record_board_results", { p_board: b.id, p_run: run.id, p_jobs: [], p_error: msg });
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const { data: summary } = await supabase
    .from("board_runs").update({ finished_at: new Date().toISOString() }).eq("id", run.id)
    .select("boards_checked,boards_ok,boards_failed,postings_seen,new_postings,new_matches").single();
  return Response.json({ run_id: run.id, ...summary });
});

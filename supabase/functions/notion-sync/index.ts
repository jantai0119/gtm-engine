// Extract + Load: copy every page of the Notion "Applications" database into
// public.raw_notion_applications, untouched. Transformation happens in SQL
// (db/transform/), so a bad cleaning rule can be fixed and re-run without
// calling Notion again.
//
// Secrets (set in Supabase dashboard > Edge Functions > Secrets, never in code):
//   NOTION_TOKEN               internal integration token with access to the tracker
//   NOTION_APPLICATIONS_DB_ID  optional; defaults to the Applications database
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const NOTION_VERSION = "2022-06-28";
const DEFAULT_DB_ID = "d759f617cb3347529adc232cb2c7a5f7";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async () => {
  const token = Deno.env.get("NOTION_TOKEN");
  if (!token) return json({ error: "NOTION_TOKEN secret is not set" }, 500);
  const dbId = Deno.env.get("NOTION_APPLICATIONS_DB_ID") ?? DEFAULT_DB_ID;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const started = Date.now();
  let cursor: string | undefined;
  let pages = 0;
  let requests = 0;

  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ page_size: 100, start_cursor: cursor }),
    });
    requests++;

    if (res.status === 429) {
      // Notion rate limit: wait as told, then retry the same page.
      const wait = Number(res.headers.get("Retry-After") ?? "1") * 1000;
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (!res.ok) {
      return json({ error: "notion_request_failed", status: res.status, body: await res.text(), loaded_so_far: pages }, 502);
    }

    const data = await res.json();
    const now = new Date().toISOString();
    const rows = data.results.map((p: { id: string; last_edited_time: string }) => ({
      page_id: p.id,
      payload: p,
      notion_last_edited: p.last_edited_time,
      loaded_at: now,
    }));

    const { error } = await supabase
      .from("raw_notion_applications")
      .upsert(rows, { onConflict: "page_id" });
    if (error) return json({ error: "upsert_failed", detail: error, loaded_so_far: pages }, 500);

    pages += rows.length;
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);

  return json({ loaded: pages, notion_requests: requests, ms: Date.now() - started });
});

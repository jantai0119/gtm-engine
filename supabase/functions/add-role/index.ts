// Intake door for scouts (Grok etc.). Accepts one role or a list, and hands each
// to the ingest_role() database function, which validates, dedupes, resolves the
// company and logs every attempt in intake_events.
//
// Auth: callers send header `x-intake-key`, compared with the INTAKE_KEY secret.
// This key can only add roles. It can't read, change or delete anything else.
//
// POST /functions/v1/add-role            body: {role fields} or [{...}, {...}]
// POST /functions/v1/add-role?dry_run=1  same, but nothing is written
//
// Fields: company*, role*, posting_url, fit (strong|good|stretch|skip),
// why_fit, status (scouted|approved), source, internship_term, resume_version,
// notes, work_auth_notes, location, req_id, deadline (YYYY-MM-DD), owner.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function sameKey(a: string, b: string): boolean {
  // constant-time compare so the key can't be guessed from response timing
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const expected = Deno.env.get("INTAKE_KEY");
  if (!expected) return json({ error: "INTAKE_KEY secret is not set" }, 500);
  if (!sameKey(req.headers.get("x-intake-key") ?? "", expected)) {
    return json({ error: "unauthorised" }, 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "body must be JSON" }, 400);
  }
  const items = Array.isArray(body) ? body : [body];
  if (items.length === 0 || items.length > 50) return json({ error: "send 1 to 50 roles per request" }, 400);

  const url = new URL(req.url);
  const dryRun = ["1", "true"].includes(url.searchParams.get("dry_run") ?? "");
  const sender = req.headers.get("x-sender") ?? "scout";

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const results = [];
  for (const item of items) {
    const { data, error } = await supabase.rpc("ingest_role", { p: item, sender, dry_run: dryRun });
    results.push(error ? { result: "error", detail: error.message } : data);
  }

  const counts = results.reduce((acc: Record<string, number>, r: { result: string }) => {
    acc[r.result] = (acc[r.result] ?? 0) + 1;
    return acc;
  }, {});
  return json({ dry_run: dryRun, counts, results });
});

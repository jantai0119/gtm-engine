import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { setStage } from "@/app/actions";
import { Due, Fit, SubmitButtons, TriageButtons } from "@/app/ui";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const [{ data: r }, { data: stages }] = await Promise.all([
    supabase.from("tracker_roles").select("*").eq("id", id).maybeSingle(),
    supabase.from("track_stages").select("stage,position").eq("track", "posted_role").order("position"),
  ]);
  if (!r) notFound();

  const rows: [string, React.ReactNode][] = [
    ["Stage", `${r.stage}${r.submit_mode ? ` · ${r.submit_mode === "jan" ? "you submit" : "auto-submit"}` : ""}`],
    ["Fit", <Fit key="f" fit={r.fit} />],
    ["Why fit", r.why_fit],
    ["Deadline", <Due key="d" date={r.deadline} />],
    ["Term", r.internship_term],
    ["Location", r.location],
    ["Source", r.source],
    ["Resume version", r.resume_version],
    ["Req ID", r.req_id],
    ["Work auth", r.work_auth_notes],
    ["Date applied", r.date_applied],
    ["Posting", r.posting_url ? <a key="u" href={r.posting_url} target="_blank" rel="noreferrer">{r.posting_url}</a> : null],
    ["Notes", r.notes],
    ["Added", r.created_at?.slice(0, 10)],
  ];

  return (
    <main>
      <p><Link href="/">← Back</Link></p>
      <h1>{r.title}</h1>
      <p className="stage">{r.company}</p>

      <div className="actions">
        {r.stage === "scouted" && <TriageButtons id={r.id} />}
        {["approved", "filled_to_review", "applying"].includes(r.stage) && <SubmitButtons id={r.id} url={r.posting_url} />}
        <form action={setStage.bind(null, r.id)} className="triage">
          <select name="stage" defaultValue={r.stage}>
            {(stages ?? []).map((s) => <option key={s.stage} value={s.stage}>{s.stage}</option>)}
          </select>
          <button>Set stage</button>
        </form>
      </div>

      <dl className="detail">
        {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
          <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </main>
  );
}

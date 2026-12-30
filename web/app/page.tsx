import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { RoleTable, type Role } from "./ui";

const PAGE = 100;
const COLS = "id,title,company,stage,fit,why_fit,deadline,source,internship_term,posting_url,submit_mode,created_at,date_applied";
const SUBMITTED = ["applied", "outreach", "replied", "interviewing"];

type Tab = "new" | "backlog" | "submit" | "submitted" | "all";
const TABS: { key: Tab; label: string; mode: "triage" | "submit" | "view" }[] = [
  { key: "new", label: "New (7 days)", mode: "triage" },
  { key: "backlog", label: "Backlog", mode: "triage" },
  { key: "submit", label: "To submit", mode: "submit" },
  { key: "submitted", label: "Submitted", mode: "view" },
  { key: "all", label: "All", mode: "view" },
];

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? "new") as Tab;
  const fit = sp.fit ?? "";
  const q = (sp.q ?? "").trim();
  const page = Math.max(0, Number(sp.page ?? 0) || 0);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const supabase = await supabaseServer();

  let query = supabase.from("tracker_roles").select(COLS, { count: "exact" });
  if (tab === "new") query = query.eq("stage", "scouted").gte("created_at", weekAgo).order("created_at", { ascending: false });
  if (tab === "backlog") query = query.eq("stage", "scouted").lt("created_at", weekAgo).order("deadline", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
  if (tab === "submit") query = query.in("stage", ["approved", "filled_to_review", "applying"]).or("submit_mode.is.null,submit_mode.eq.jan").order("deadline", { ascending: true, nullsFirst: false });
  if (tab === "submitted") query = query.in("stage", SUBMITTED).order("date_applied", { ascending: false, nullsFirst: false });
  if (tab === "all") query = query.order("updated_at", { ascending: false });
  if (fit) query = query.eq("fit", fit);
  if (q) query = query.or(`company.ilike.%${q.replace(/[,()%]/g, " ")}%,title.ilike.%${q.replace(/[,()%]/g, " ")}%`);
  query = query.range(page * PAGE, page * PAGE + PAGE - 1);

  const [{ data: roles, count, error }, { data: stats }, { data: due }] = await Promise.all([
    query,
    supabase.rpc("tracker_stats"),
    supabase.from("tracker_roles").select(COLS)
      .in("stage", ["scouted", "approved", "applying", "filled_to_review"])
      .gte("deadline", new Date().toISOString().slice(0, 10))
      .lte("deadline", new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10))
      .order("deadline").limit(20),
  ]);

  if (error) {
    return <main><h1>Tracker</h1><p className="error">Couldn't load roles: {error.message}. If this says permission denied, your login email isn't on the allow-list.</p></main>;
  }

  const s = (stats ?? {}) as Record<string, number>;
  const current = TABS.find((t) => t.key === tab)!;
  const link = (p: Record<string, string | number>) =>
    "/?" + new URLSearchParams({ tab, ...(fit && { fit }), ...(q && { q }), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) }).toString();

  return (
    <main>
      <header className="top">
        <h1>Tracker</h1>
        <form action="/auth/signout" method="post"><button>Log out</button></form>
      </header>

      <section className="stats">
        <div className="stat"><b>{s.submitted ?? 0}</b><span>submitted · {s.submitted_7d ?? 0} this week</span></div>
        <div className="stat"><b>{s.replied ?? 0}</b><span>replied / interviewing</span></div>
        <div className="stat"><b>{s.new_7d ?? 0}</b><span>new to triage this week</span></div>
        <div className="stat"><b>{s.to_triage ?? 0}</b><span>total waiting for triage</span></div>
        <div className="stat"><b>{s.to_submit ?? 0}</b><span>for you to submit</span></div>
        <div className="stat"><b>{s.auto_queue ?? 0}</b><span>queued for auto-submit</span></div>
        <div className="stat"><b>{s.deadlines_14d ?? 0}</b><span>deadlines in 14 days</span></div>
        <div className="stat"><b>{s.blocked ?? 0}</b><span>blocked</span></div>
      </section>

      {due && due.length > 0 && (
        <>
          <h2>Deadlines in the next 14 days</h2>
          <RoleTable roles={due as Role[]} mode="view" />
        </>
      )}

      <nav className="tabs">
        {TABS.map((t) => (
          <Link key={t.key} href={`/?tab=${t.key}`} className={t.key === tab ? "on" : ""}>
            {t.label}{t.key === tab && count != null ? <small>{count}</small> : null}
          </Link>
        ))}
      </nav>

      <form className="filters">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" placeholder="Search company or role" defaultValue={q} />
        <select name="fit" defaultValue={fit}>
          <option value="">Any fit</option>
          <option value="strong">strong</option>
          <option value="good">good</option>
          <option value="stretch">stretch</option>
          <option value="skip">skip</option>
        </select>
        <button>Filter</button>
      </form>

      <RoleTable roles={(roles ?? []) as Role[]} mode={current.mode} />

      {count != null && count > PAGE && (
        <div className="pager">
          {page > 0 && <Link href={link({ page: page - 1 })}>← Previous</Link>}
          <span>{page * PAGE + 1}–{Math.min(count, (page + 1) * PAGE)} of {count}</span>
          {(page + 1) * PAGE < count && <Link href={link({ page: page + 1 })}>Next →</Link>}
        </div>
      )}
    </main>
  );
}

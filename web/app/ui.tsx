import Link from "next/link";
import { triage, markApplied } from "./actions";

export type Role = {
  id: string; title: string; company: string; stage: string; fit: string | null;
  why_fit: string | null; deadline: string | null; source: string | null;
  internship_term: string | null; posting_url: string | null; submit_mode: string | null;
  created_at: string; date_applied: string | null;
};

export function Fit({ fit }: { fit: string | null }) {
  return fit ? <span className={`fit ${fit}`}>{fit}</span> : <span className="stage">–</span>;
}

export function Due({ date }: { date: string | null }) {
  if (!date) return <span className="stage">–</span>;
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
  return <span className={`due ${days <= 7 ? "soon" : ""}`}>{date}{days >= 0 && days <= 14 ? ` (${days}d)` : ""}</span>;
}

export function TriageButtons({ id }: { id: string }) {
  return (
    <div className="triage">
      <form action={triage.bind(null, id, "skip")}><button className="skip" title="Not worth it">Skip</button></form>
      <form action={triage.bind(null, id, "auto")}><button title="Bot fills and submits">Auto</button></form>
      <form action={triage.bind(null, id, "careful")}><button className="careful" title="Bot fills, you write and submit">Do properly</button></form>
    </div>
  );
}

export function SubmitButtons({ id, url }: { id: string; url: string | null }) {
  return (
    <div className="triage">
      {url && <a href={url} target="_blank" rel="noreferrer"><button>Open posting</button></a>}
      <form action={markApplied.bind(null, id)}><button className="careful">Mark applied</button></form>
    </div>
  );
}

export function RoleTable({ roles, mode }: { roles: Role[]; mode: "triage" | "submit" | "view" }) {
  if (roles.length === 0) return <div className="empty">Nothing here.</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Company</th><th>Role</th><th>Fit</th><th>Why fit</th>
          <th>Deadline</th><th>{mode === "view" ? "Stage" : ""}</th>
        </tr>
      </thead>
      <tbody>
        {roles.map((r) => (
          <tr key={r.id}>
            <td>{r.company}</td>
            <td><Link href={`/roles/${r.id}`}>{r.title}</Link><div className="stage">{r.internship_term ?? ""}</div></td>
            <td><Fit fit={r.fit} /></td>
            <td className="why">{r.why_fit}</td>
            <td><Due date={r.deadline} /></td>
            <td>
              {mode === "triage" && <TriageButtons id={r.id} />}
              {mode === "submit" && <SubmitButtons id={r.id} url={r.posting_url} />}
              {mode === "view" && <span className="stage">{r.stage}{r.date_applied ? ` · ${r.date_applied}` : ""}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

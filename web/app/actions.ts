"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";

export type Decision = "skip" | "auto" | "careful";

const DECISIONS: Record<Decision, { stage: string; submit_mode: "auto" | "jan" | null }> = {
  skip: { stage: "skipped", submit_mode: null },
  auto: { stage: "approved", submit_mode: "auto" },
  careful: { stage: "approved", submit_mode: "jan" },
};

async function update(id: string, patch: Record<string, unknown>) {
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("opportunities")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath(`/roles/${id}`);
}

// The three triage buttons.
export async function triage(id: string, decision: Decision) {
  const d = DECISIONS[decision];
  await update(id, { stage: d.stage, submit_mode: d.submit_mode, triaged_at: new Date().toISOString() });
}

// After you submit an application yourself.
export async function markApplied(id: string) {
  await update(id, { stage: "applied", date_applied: new Date().toISOString().slice(0, 10) });
}

// Any other stage change, from the role page.
export async function setStage(id: string, form: FormData) {
  const stage = String(form.get("stage") ?? "");
  if (!stage) return;
  await update(id, { stage });
}

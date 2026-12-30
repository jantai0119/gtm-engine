"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else {
      setState("sent");
    }
  }

  return (
    <main className="login">
      <h1>Tracker</h1>
      {state === "sent" ? (
        <p>Check your email for the login link.</p>
      ) : (
        <form onSubmit={send}>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Email me a login link"}
          </button>
          {state === "error" && <p className="error">{error}</p>}
        </form>
      )}
    </main>
  );
}

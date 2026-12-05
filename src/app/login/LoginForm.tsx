"use client";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const origin = window.location.origin;
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else setState("sent");
  }

  if (state === "sent")
    return (
      <div className="card flex gap-3 p-5" role="status">
        <MailCheck className="h-6 w-6 shrink-0 text-status-confirmed" aria-hidden />
        <div>
          <p className="font-semibold">Revisá tu email</p>
          <p className="text-sm text-ink-muted">Enviamos un link de acceso a <strong>{email}</strong>.</p>
        </div>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" required autoComplete="email" className="field" placeholder="vos@tunegocio.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {state === "error" && <p role="alert" className="text-sm text-status-cancelled">{error}</p>}
      <button className="btn-primary h-12" disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Enviarme el link"}</button>
    </form>
  );
}

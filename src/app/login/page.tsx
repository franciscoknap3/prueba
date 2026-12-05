import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-6">
      <Logo />
      <div>
        <h1 className="text-3xl font-bold">Entrá a tu agenda</h1>
        <p className="mt-2 text-ink-muted">Te mandamos un link mágico a tu email. Sin contraseñas.</p>
      </div>
      {sp.error && <p role="alert" className="rounded-xl bg-status-cancelled-bg px-4 py-3 text-sm text-status-cancelled">El link venció o ya fue usado. Pedí uno nuevo.</p>}
      <LoginForm next={sp.next ?? "/dashboard"} />
    </main>
  );
}

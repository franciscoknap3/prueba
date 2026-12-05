import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ExternalLink, LogOut, Settings } from "lucide-react";
import { Logo } from "@/components/Logo";
import { requireOwner } from "./data";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { business } = await requireOwner();
  return (
    <div className="min-h-dvh pb-24 sm:pb-0">
      <header className="sticky top-0 z-10 border-b border-border-subtle bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-5">
          <Logo href="/dashboard" />
          <nav aria-label="Panel" className="hidden items-center gap-1 sm:flex">
            <Link href="/dashboard" className="btn-ghost h-9 text-sm"><CalendarDays className="h-4 w-4" aria-hidden />Agenda</Link>
            <Link href="/dashboard/ajustes" className="btn-ghost h-9 text-sm"><Settings className="h-4 w-4" aria-hidden />Ajustes</Link>
            {business && <a href={`/${business.slug}`} target="_blank" className="btn-ghost h-9 text-sm"><ExternalLink className="h-4 w-4" aria-hidden />Mi página</a>}
            <form action={signOut}><button className="btn-ghost h-9 text-sm" aria-label="Cerrar sesión"><LogOut className="h-4 w-4" aria-hidden /></button></form>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-6">{children}</div>
      <nav aria-label="Panel móvil" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-border-subtle bg-surface-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        <Link href="/dashboard" className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium active:scale-[0.98]"><CalendarDays className="h-5 w-5" aria-hidden />Agenda</Link>
        <Link href="/dashboard/ajustes" className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium active:scale-[0.98]"><Settings className="h-5 w-5" aria-hidden />Ajustes</Link>
        {business ? (
          <a href={`/${business.slug}`} target="_blank" className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium active:scale-[0.98]"><ExternalLink className="h-5 w-5" aria-hidden />Mi página</a>
        ) : (
          <form action={signOut} className="contents"><button className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium"><LogOut className="h-5 w-5" aria-hidden />Salir</button></form>
        )}
      </nav>
    </div>
  );
}

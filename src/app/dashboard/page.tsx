import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight, Link2, MessageCircle } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { addDays, fmtDayKey, fmtMoney, fmtShortWeekday, fmtDayNum, fmtTime, fromLocal, isDateKey, localDateKey, weekdayOf } from "@/lib/time";
import { appUrl } from "@/lib/site";
import { reminderMessage, whatsappLink } from "@/lib/whatsapp";
import type { Booking, BookingStatus } from "@/lib/types";
import { requireOwner } from "./data";
import { setBookingStatus } from "./actions";
import { BusinessForm } from "./ajustes/forms";
import { RealtimeRefresh } from "./RealtimeRefresh";
import { CopyLink } from "./CopyLink";

type Row = Booking & { services: { name: string } | null };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ d?: string; v?: string }> }) {
  const { supabase, business } = await requireOwner();
  if (!business) {
    return (
      <section className="mx-auto max-w-lg">
        <h1 className="text-2xl font-bold">Creá tu negocio</h1>
        <p className="mt-1 text-ink-muted">Elegí tu nombre y tu link. Después cargás servicios y horarios.</p>
        <div className="card mt-6 p-5"><BusinessForm business={null} /></div>
      </section>
    );
  }

  const sp = await searchParams;
  const view = sp.v === "semana" ? "semana" : "dia";
  const today = localDateKey();
  const day = isDateKey(sp.d) ? sp.d : today;
  const from = view === "semana" ? addDays(day, -((weekdayOf(day) + 6) % 7)) : day;
  const span = view === "semana" ? 7 : 1;
  const to = addDays(from, span);

  const { data } = await supabase
    .from("bookings")
    .select("*, services(name)")
    .eq("business_id", business.id)
    .gte("starts_at", fromLocal(from, "00:00").toISOString())
    .lt("starts_at", fromLocal(to, "00:00").toISOString())
    .in("status", ["confirmed", "pending", "expired"])
    .order("starts_at");
  const now = Date.now();
  const rows = ((data ?? []) as Row[]).map((r) => ({
    ...r,
    status: (r.status === "pending" && r.expires_at && Date.parse(r.expires_at) <= now ? "expired" : r.status) as BookingStatus,
  }));

  const confirmed = rows.filter((r) => r.status === "confirmed");
  const deposits = confirmed.reduce((a, r) => a + Number(r.deposit_amount), 0);
  const days = Array.from({ length: span }, (_, i) => addDays(from, i));
  const nav = (d: string) => `/dashboard?d=${d}${view === "semana" ? "&v=semana" : ""}`;

  return (
    <>
      <RealtimeRefresh businessId={business.id} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold capitalize">{view === "dia" ? fmtDayKey(day) : `Semana del ${fmtDayNum(from)} al ${fmtDayNum(addDays(from, 6))}`}</h1>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">{confirmed.length} confirmados · {fmtMoney(deposits)} en señas</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-border-subtle bg-surface-elevated p-1 text-sm" role="tablist" aria-label="Vista">
            <Link role="tab" aria-selected={view === "dia"} href={`/dashboard?d=${day}`} className={`rounded-lg px-3 py-1.5 font-medium transition-colors duration-150 ease-out ${view === "dia" ? "bg-ink text-surface" : "text-ink-muted"}`}>Día</Link>
            <Link role="tab" aria-selected={view === "semana"} href={`/dashboard?d=${day}&v=semana`} className={`rounded-lg px-3 py-1.5 font-medium transition-colors duration-150 ease-out ${view === "semana" ? "bg-ink text-surface" : "text-ink-muted"}`}>Semana</Link>
          </div>
          <Link href={nav(addDays(from, -span))} className="btn-secondary h-10 w-10 px-0" aria-label="Anterior"><ChevronLeft className="h-4 w-4" /></Link>
          <Link href={nav(today)} className="btn-secondary h-10 px-3 text-sm">Hoy</Link>
          <Link href={nav(addDays(from, span))} className="btn-secondary h-10 w-10 px-0" aria-label="Siguiente"><ChevronRight className="h-4 w-4" /></Link>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        {days.map((d) => {
          const list = rows.filter((r) => localDateKey(new Date(r.starts_at)) === d);
          return (
            <section key={d} aria-labelledby={`day-${d}`}>
              {view === "semana" && (
                <h2 id={`day-${d}`} className="mb-2 flex items-baseline gap-2 text-sm font-semibold">
                  <span className="capitalize">{fmtShortWeekday(d)}</span><span className="tabular-nums text-ink-muted">{fmtDayNum(d)}</span>
                  {d === today && <span className="rounded-full bg-accent-primary-soft px-2 py-0.5 text-[11px] text-accent-primary-ink">Hoy</span>}
                </h2>
              )}
              {view === "dia" && <h2 id={`day-${d}`} className="sr-only">Turnos</h2>}
              {list.length === 0 ? (
                view === "dia" ? (
                  <div className="card flex flex-col items-center p-8 text-center">
                    <CalendarPlus className="h-8 w-8 text-ink-faint" aria-hidden />
                    <p className="mt-3 font-semibold">No hay turnos para este día</p>
                    <p className="mt-1 max-w-sm text-sm text-ink-muted">Compartí tu link en Instagram o WhatsApp para que te reserven.</p>
                    <div className="mt-4"><CopyLink url={appUrl(`/${business.slug}`)} /></div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-border-subtle px-4 py-3 text-sm text-ink-faint">Sin turnos</p>
                )
              ) : (
                <ul className="card divide-y divide-border-subtle">
                  {list.map((r) => (
                    <li key={r.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${r.status === "expired" ? "opacity-60" : ""}`}>
                      <div className="w-16 shrink-0 tabular-nums">
                        <p className="text-lg font-bold leading-none">{fmtTime(r.starts_at)}</p>
                        <p className="mt-1 text-xs text-ink-faint">{fmtTime(r.ends_at)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{r.customer_name}</p>
                        <p className="truncate text-sm text-ink-muted">{r.services?.name} · <span className="tabular-nums">{r.customer_phone}</span></p>
                        {r.payment_conflict && <p className="mt-1 text-xs font-semibold text-status-cancelled">Pagó fuera de término: revisá y devolvé la seña si corresponde.</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={r.status} compact />
                        {r.status === "confirmed" && (
                          <a
                            className="btn-secondary h-9 px-3 text-sm"
                            target="_blank"
                            rel="noopener noreferrer"
                            href={whatsappLink(r.customer_phone, reminderMessage({ customerName: r.customer_name, businessName: business.name, serviceName: r.services?.name ?? "tu turno", startsAt: r.starts_at, address: business.address }))}
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden />Recordar
                          </a>
                        )}
                        {r.status === "pending" && (
                          <form action={setBookingStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="confirmed" /><button className="btn-secondary h-9 px-3 text-sm">Confirmar manual</button></form>
                        )}
                        {(r.status === "confirmed" || r.status === "pending") && (
                          <form action={setBookingStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="cancelled" /><button className="btn-ghost h-9 px-3 text-sm text-status-cancelled">Cancelar</button></form>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <p className="mt-8 flex items-center gap-2 text-sm text-ink-muted"><Link2 className="h-4 w-4" aria-hidden />Tu link público: <CopyLink url={appUrl(`/${business.slug}`)} inline /></p>
    </>
  );
}

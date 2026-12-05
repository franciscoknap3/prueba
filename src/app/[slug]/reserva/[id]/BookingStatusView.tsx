"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, MessageCircle, TimerOff, XCircle } from "lucide-react";
import { HoldTimer } from "@/components/HoldTimer";
import { StatusBadge } from "@/components/StatusBadge";
import type { PublicBooking } from "@/lib/types";
import { fmtDay, fmtMoney, fmtTime } from "@/lib/time";
import { whatsappLink } from "@/lib/whatsapp";

interface Biz { name: string; slug: string; address: string | null; city: string | null; whatsapp: string | null }

export function BookingStatusView({ initial, business }: { initial: PublicBooking; business: Biz }) {
  const [b, setB] = useState(initial);

  const refresh = useCallback(async () => {
    const r = await fetch(`/api/bookings/${initial.id}`, { cache: "no-store" });
    if (r.ok) setB(await r.json());
  }, [initial.id]);

  useEffect(() => {
    if (b.status !== "pending") return;
    const t = setInterval(refresh, 4000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [b.status, refresh]);

  const onExpire = useCallback(() => setB((x) => (x.status === "pending" ? { ...x, status: "expired" } : x)), []);

  const msg = `Hola! Reservé ${b.service_name} el ${fmtDay(b.starts_at)} a las ${fmtTime(b.starts_at)} hs.\n\n_Reservado vía Kupear_`;

  return (
    <>
      <p className="text-sm font-medium text-ink-muted">{business.name}</p>
      <div className="mt-2 flex items-center gap-2">
        {b.status === "confirmed" && <CheckCircle2 className="h-7 w-7 text-status-confirmed" aria-hidden />}
        {b.status === "pending" && <CalendarClock className="h-7 w-7 text-accent-primary" aria-hidden />}
        {b.status === "expired" && <TimerOff className="h-7 w-7 text-status-expired" aria-hidden />}
        {b.status === "cancelled" && <XCircle className="h-7 w-7 text-status-cancelled" aria-hidden />}
        <h1 className="text-2xl font-bold">
          {b.status === "confirmed" && `¡Listo, ${b.customer_name}! Turno confirmado`}
          {b.status === "pending" && "Pagá la seña para confirmar"}
          {b.status === "expired" && "El bloqueo venció"}
          {b.status === "cancelled" && "Reserva cancelada"}
        </h1>
      </div>

      <section className="card mt-6 p-5" aria-label="Detalle del turno">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">{b.service_name}</p>
            <p className="text-sm capitalize text-ink-muted">{fmtDay(b.starts_at)}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{fmtTime(b.starts_at)} hs</p>
          </div>
          <StatusBadge status={b.status} compact />
        </div>
        {(business.address || business.city) && <p className="mt-3 text-sm text-ink-muted">{[business.address, business.city].filter(Boolean).join(", ")}</p>}
        <p className="mt-3 flex justify-between border-t border-border-subtle pt-3 text-sm tabular-nums">
          <span className="text-ink-muted">Seña</span><strong>{fmtMoney(Number(b.deposit_amount))}</strong>
        </p>
      </section>

      {b.status === "pending" && b.expires_at && (
        <section className="card mt-4 p-5">
          <HoldTimer expiresAt={b.expires_at} serverNow={b.server_now} onExpire={onExpire} />
          <p className="mt-3 text-sm text-ink-muted">Si ya pagaste, esta pantalla se actualiza sola en segundos.</p>
        </section>
      )}

      {b.status === "expired" && (
        <p className="mt-4 text-ink-muted">No recibimos el pago a tiempo y el horario se liberó. Si pagaste igual, el negocio va a ver tu pago y se contactará con vos.</p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface-elevated/95 px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-3">
          {b.status === "pending" && b.mp_init_point && <a href={b.mp_init_point} className="btn-primary h-12 flex-1">Pagar seña {fmtMoney(Number(b.deposit_amount))}</a>}
          {(b.status === "expired" || b.status === "cancelled") && <Link href={`/${business.slug}`} className="btn-primary h-12 flex-1">Elegir otro horario</Link>}
          {b.status === "confirmed" && business.whatsapp && (
            <a href={whatsappLink(business.whatsapp, msg)} target="_blank" rel="noopener noreferrer" className="btn-secondary h-12 flex-1"><MessageCircle className="h-4 w-4" aria-hidden />Avisar por WhatsApp</a>
          )}
          {b.status === "confirmed" && !business.whatsapp && <Link href={`/${business.slug}`} className="btn-secondary h-12 flex-1">Volver</Link>}
        </div>
      </div>
    </>
  );
}

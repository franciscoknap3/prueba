"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2, Check, ChevronLeft, Clock } from "lucide-react";
import type { Service, Slot } from "@/lib/types";
import { addDays, fmtDay, fmtDayNum, fmtMoney, fmtMonth, fmtShortWeekday, localDateKey, weekdayOf } from "@/lib/time";
import { HOLD_MINUTES } from "@/lib/site";

const DAYS_AHEAD = 21;
type Step = "service" | "time" | "details";

export function BookingFlow({ business, services, openWeekdays }: { business: { id: string; slug: string; name: string }; services: Service[]; openWeekdays: number[] }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState<Service | null>(null);
  const days = useMemo(() => {
    const today = localDateKey();
    return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).filter((d) => openWeekdays.includes(weekdayOf(d)));
  }, [openWeekdays]);
  const [date, setDate] = useState<string>(days[0] ?? localDateKey());
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsError, setSlotsError] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!service || step !== "time") return;
    const ctrl = new AbortController();
    setSlots(null);
    setSlotsError("");
    setSlot(null);
    fetch(`/api/availability?business=${business.id}&service=${service.id}&date=${date}`, { signal: ctrl.signal, cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Error");
        setSlots(j.slots);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setSlotsError("No pudimos cargar los horarios. Reintentá.");
      });
    return () => ctrl.abort();
  }, [service, date, step, business.id]);

  function go(s: Step) {
    setStep(s);
    setError("");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submit() {
    if (!service || !slot) return;
    setSubmitting(true);
    setError("");
    try {
      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId: business.id, serviceId: service.id, startsAt: slot.startsAt, ...form }),
      });
      const j = await r.json();
      if (!r.ok) {
        setError(j.error ?? "No pudimos reservar.");
        if (r.status === 409) {
          setSlot(null);
          go("time");
        }
        setSubmitting(false);
        return;
      }
      router.push(`/${business.slug}/reserva/${j.bookingId}`);
    } catch {
      setError("Sin conexión. Probá de nuevo.");
      setSubmitting(false);
    }
  }

  const formValid = form.name.trim().length >= 2 && form.phone.replace(/\D/g, "").length >= 8;

  return (
    <div ref={topRef} className="mt-8 scroll-mt-4">
      <ol className="mb-6 flex gap-2" aria-label="Pasos de la reserva">
        {(["service", "time", "details"] as Step[]).map((s, i) => {
          const idx = ["service", "time", "details"].indexOf(step);
          return <li key={s} aria-current={s === step ? "step" : undefined} className={`h-1 flex-1 rounded-full transition-colors duration-200 ease-out ${i <= idx ? "bg-accent-primary" : "bg-border-subtle"}`} />;
        })}
      </ol>

      {error && step !== "details" && <p role="alert" className="mb-4 rounded-xl bg-status-cancelled-bg px-4 py-3 text-sm text-status-cancelled">{error}</p>}

      {step === "service" && (
        <section aria-labelledby="h-service">
          <h2 id="h-service" className="text-xl font-semibold">¿Qué te querés hacer?</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {services.map((s) => {
              const sel = service?.id === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setService(s)}
                    aria-pressed={sel}
                    className={`card flex w-full items-start justify-between gap-4 p-4 text-left transition-[transform,border-color,box-shadow] duration-200 ease-out active:scale-[0.98] ${sel ? "border-accent-primary ring-2 ring-accent-primary/20" : "hover:border-border-strong"}`}
                  >
                    <span>
                      <span className="block font-semibold">{s.name}</span>
                      {s.description && <span className="mt-0.5 block text-sm text-ink-muted">{s.description}</span>}
                      <span className="mt-2 inline-flex items-center gap-1 text-sm text-ink-muted tabular-nums"><Clock className="h-3.5 w-3.5" aria-hidden />{s.duration_min} min</span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block font-semibold">{fmtMoney(Number(s.price))}</span>
                      <span className="block text-xs text-ink-muted">Seña {fmtMoney(Number(s.deposit_amount))}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {step === "time" && service && (
        <section aria-labelledby="h-time">
          <button type="button" onClick={() => go("service")} className="btn-ghost -ml-3 h-9 px-3 text-sm"><ChevronLeft className="h-4 w-4" aria-hidden />{service.name}</button>
          <h2 id="h-time" className="mt-2 text-xl font-semibold">Elegí día y horario</h2>
          <div className="-mx-5 mt-4 flex snap-x gap-2 overflow-x-auto px-5 pb-2" role="listbox" aria-label="Días disponibles">
            {days.map((d) => {
              const sel = d === date;
              return (
                <button
                  key={d}
                  role="option"
                  aria-selected={sel}
                  onClick={() => setDate(d)}
                  className={`flex w-16 shrink-0 snap-start flex-col items-center rounded-xl border py-2.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] ${sel ? "border-ink bg-ink text-surface" : "border-border-subtle bg-surface-elevated"}`}
                >
                  <span className={`text-xs capitalize ${sel ? "text-surface/70" : "text-ink-muted"}`}>{fmtShortWeekday(d)}</span>
                  <span className="text-lg font-bold tabular-nums">{fmtDayNum(d)}</span>
                  <span className={`text-[11px] capitalize ${sel ? "text-surface/70" : "text-ink-faint"}`}>{fmtMonth(d)}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5" aria-live="polite" aria-busy={slots === null && !slotsError}>
            {slotsError ? (
              <div className="card p-5 text-center">
                <p className="text-sm text-ink-muted">{slotsError}</p>
                <button className="btn-secondary mt-3" onClick={() => setDate((d) => d)}>Reintentar</button>
              </div>
            ) : slots === null ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 9 }).map((_, i) => <div key={i} className="skeleton h-12" />)}
                <span className="sr-only">Cargando horarios…</span>
              </div>
            ) : slots.length === 0 ? (
              <div className="card flex flex-col items-center p-6 text-center">
                <CalendarX2 className="h-7 w-7 text-ink-faint" aria-hidden />
                <p className="mt-2 font-semibold">No quedan turnos este día</p>
                <p className="text-sm text-ink-muted">Probá con otra fecha.</p>
                {days.indexOf(date) < days.length - 1 && (
                  <button className="btn-secondary mt-4" onClick={() => setDate(days[days.indexOf(date) + 1])}>Ver el próximo día</button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="listbox" aria-label="Horarios libres">
                {slots.map((s) => {
                  const sel = slot?.startsAt === s.startsAt;
                  return (
                    <button
                      key={s.startsAt}
                      role="option"
                      aria-selected={sel}
                      onClick={() => setSlot(s)}
                      className={`h-12 rounded-xl border text-[15px] font-semibold tabular-nums transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] ${sel ? "border-accent-primary bg-accent-primary text-white" : "border-border-subtle bg-surface-elevated hover:border-border-strong"}`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {step === "details" && service && slot && (
        <section aria-labelledby="h-details">
          <button type="button" onClick={() => go("time")} className="btn-ghost -ml-3 h-9 px-3 text-sm"><ChevronLeft className="h-4 w-4" aria-hidden />Cambiar horario</button>
          <h2 id="h-details" className="mt-2 text-xl font-semibold">Tus datos</h2>
          <div className="card mt-4 p-4">
            <p className="font-semibold">{service.name}</p>
            <p className="text-sm capitalize text-ink-muted">{fmtDay(slot.startsAt)} · <span className="tabular-nums">{slot.label} hs</span></p>
            <p className="mt-2 flex justify-between border-t border-border-subtle pt-2 text-sm tabular-nums"><span className="text-ink-muted">Seña a pagar ahora</span><strong>{fmtMoney(Number(service.deposit_amount))}</strong></p>
          </div>
          <form id="details-form" className="mt-5 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (formValid) submit(); }}>
            <div>
              <label htmlFor="name" className="label">Nombre y apellido</label>
              <input id="name" className="field" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="phone" className="label">Celular (WhatsApp)</label>
              <input id="phone" className="field tabular-nums" required type="tel" inputMode="tel" autoComplete="tel" placeholder="261 555 1234" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label htmlFor="email" className="label">Email <span className="font-normal text-ink-faint">(opcional)</span></label>
              <input id="email" className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <p className="text-sm text-ink-muted">Al continuar, el horario queda bloqueado para vos durante {HOLD_MINUTES} minutos mientras pagás la seña.</p>
            {error && <p role="alert" className="rounded-xl bg-status-cancelled-bg px-4 py-3 text-sm text-status-cancelled">{error}</p>}
          </form>
        </section>
      )}

      {/* Sticky bottom bar (thumb zone) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface-elevated/95 px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1 text-sm">
            {service ? (
              <>
                <p className="truncate font-semibold">{service.name}</p>
                <p className="truncate text-ink-muted tabular-nums">{slot ? `${slot.label} hs · ` : ""}Seña {fmtMoney(Number(service.deposit_amount))}</p>
              </>
            ) : (
              <p className="text-ink-muted">Elegí un servicio</p>
            )}
          </div>
          {step === "service" && <button className="btn-primary px-6" disabled={!service} onClick={() => go("time")}>Continuar</button>}
          {step === "time" && <button className="btn-primary px-6" disabled={!slot} onClick={() => go("details")}>Continuar</button>}
          {step === "details" && (
            <button type="submit" form="details-form" className="btn-primary px-6" disabled={!formValid || submitting}>
              {submitting ? "Bloqueando…" : <><Check className="h-4 w-4" aria-hidden />Kupear turno</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

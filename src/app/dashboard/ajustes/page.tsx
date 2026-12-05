import { redirect } from "next/navigation";
import { Clock, Scissors, Store, Trash2 } from "lucide-react";
import type { Schedule, Service } from "@/lib/types";
import { WEEKDAYS } from "@/lib/time";
import { requireOwner } from "../data";
import { deleteSchedule } from "../actions";
import { BusinessForm, ScheduleForm, ServiceForm } from "./forms";
import { ServiceRow } from "./ServiceRow";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ bienvenida?: string }> }) {
  const { supabase, business } = await requireOwner();
  if (!business) redirect("/dashboard");
  const sp = await searchParams;
  const [{ data: services }, { data: schedules }] = await Promise.all([
    supabase.from("services").select("*").eq("business_id", business.id).order("created_at"),
    supabase.from("schedules").select("*").eq("business_id", business.id).order("weekday").order("start_time"),
  ]);
  const svc = (services ?? []) as Service[];
  const sch = ((schedules ?? []) as Schedule[]).sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-bold">Ajustes</h1>
      {sp.bienvenida && (
        <p role="status" className="rounded-xl bg-accent-primary-soft px-4 py-3 text-sm text-accent-primary-ink">¡Negocio creado! Ahora agregá al menos un servicio y tus horarios para empezar a recibir reservas.</p>
      )}

      <section aria-labelledby="h-svc" className="card overflow-hidden">
        <header className="flex items-center gap-2 border-b border-border-subtle p-5"><Scissors className="h-5 w-5" aria-hidden /><h2 id="h-svc" className="font-semibold">Servicios</h2></header>
        {svc.length > 0 ? <ul className="divide-y divide-border-subtle">{svc.map((s) => <ServiceRow key={s.id} service={s} />)}</ul> : <p className="px-5 pt-5 text-sm text-ink-muted">Todavía no cargaste servicios. Agregá el primero abajo.</p>}
        <div className="border-t border-border-subtle bg-surface/50 p-5"><ServiceForm /></div>
      </section>

      <section aria-labelledby="h-sch" className="card overflow-hidden">
        <header className="flex items-center gap-2 border-b border-border-subtle p-5"><Clock className="h-5 w-5" aria-hidden /><h2 id="h-sch" className="font-semibold">Horarios de atención</h2></header>
        {sch.length > 0 ? (
          <ul className="divide-y divide-border-subtle">
            {sch.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                <span className="w-24 font-medium">{WEEKDAYS[s.weekday]}</span>
                <span className="flex-1 text-sm tabular-nums text-ink-muted">
                  {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                  {s.break_start && s.break_end && <> · descanso {s.break_start.slice(0, 5)}–{s.break_end.slice(0, 5)}</>}
                </span>
                <form action={deleteSchedule}><input type="hidden" name="id" value={s.id} /><button className="btn-ghost h-9 w-9 px-0 text-status-cancelled" aria-label={`Eliminar franja del ${WEEKDAYS[s.weekday]}`}><Trash2 className="h-4 w-4" /></button></form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pt-5 text-sm text-ink-muted">Sin horarios, tu página no muestra turnos. Agregá tu primera franja.</p>
        )}
        <div className="border-t border-border-subtle bg-surface/50 p-5"><ScheduleForm /></div>
      </section>

      <section aria-labelledby="h-biz" className="card overflow-hidden">
        <header className="flex items-center gap-2 border-b border-border-subtle p-5"><Store className="h-5 w-5" aria-hidden /><h2 id="h-biz" className="font-semibold">Tu negocio</h2></header>
        <div className="p-5"><BusinessForm business={business} /></div>
      </section>
    </div>
  );
}

"use client";
import { useActionState, useEffect, useRef } from "react";
import { saveBusiness, saveSchedule, saveService, type ActionState } from "../actions";
import type { Business, Service } from "@/lib/types";
import { WEEKDAYS } from "@/lib/time";

function Feedback({ state, ok = "Guardado" }: { state: ActionState; ok?: string }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="text-sm text-status-cancelled">{state.error}</p>;
  return <p role="status" className="text-sm text-status-confirmed">{ok}</p>;
}

export function BusinessForm({ business }: { business: Business | null }) {
  const [state, action, pending] = useActionState(saveBusiness, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label" htmlFor="b-name">Nombre del negocio</label><input id="b-name" name="name" required className="field" defaultValue={business?.name} placeholder="Barbería Central" /></div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="b-slug">Tu link</label>
        <div className="flex items-center rounded-xl border border-border-subtle bg-surface-sunken pl-3.5 focus-within:border-accent-primary">
          <span className="text-sm text-ink-faint">kupear/</span>
          <input id="b-slug" name="slug" className="field border-0 bg-transparent pl-1 focus:ring-0" defaultValue={business?.slug} placeholder="barberia-central" pattern="[a-z0-9\-]{3,48}" />
        </div>
      </div>
      <div className="sm:col-span-2"><label className="label" htmlFor="b-desc">Descripción</label><textarea id="b-desc" name="description" rows={2} maxLength={500} className="field h-auto py-3" defaultValue={business?.description ?? ""} /></div>
      <div><label className="label" htmlFor="b-addr">Dirección</label><input id="b-addr" name="address" className="field" defaultValue={business?.address ?? ""} /></div>
      <div><label className="label" htmlFor="b-city">Ciudad</label><input id="b-city" name="city" className="field" defaultValue={business?.city ?? ""} placeholder="Mendoza" /></div>
      <div><label className="label" htmlFor="b-phone">Teléfono</label><input id="b-phone" name="phone" type="tel" className="field" defaultValue={business?.phone ?? ""} /></div>
      <div><label className="label" htmlFor="b-wa">WhatsApp</label><input id="b-wa" name="whatsapp" type="tel" className="field" defaultValue={business?.whatsapp ?? ""} /></div>
      <div>
        <label className="label" htmlFor="b-step">Intervalo entre turnos</label>
        <select id="b-step" name="slot_step_min" className="field" defaultValue={business?.slot_step_min ?? 30}>
          {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="b-mp">Access Token de Mercado Pago</label>
        <input id="b-mp" name="mp_access_token" type="password" autoComplete="off" className="field" placeholder={business ? "•••••• (dejá vacío para no cambiar)" : "APP_USR-..."} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>{pending ? "Guardando…" : business ? "Guardar cambios" : "Crear negocio"}</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ServiceForm({ service, onDone }: { service?: Service; onDone?: () => void }) {
  const [state, action, pending] = useActionState(saveService, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (!service) ref.current?.reset();
      onDone?.();
    }
  }, [state, service, onDone]);
  return (
    <form ref={ref} action={action} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {service && <input type="hidden" name="id" value={service.id} />}
      <div className="col-span-2"><label className="label">Servicio</label><input name="name" required className="field" defaultValue={service?.name} placeholder="Corte + barba" /></div>
      <div><label className="label">Duración (min)</label><input name="duration_min" type="number" min={5} max={480} step={5} required className="field tabular-nums" defaultValue={service?.duration_min ?? 30} /></div>
      <div><label className="label">Precio</label><input name="price" type="number" min={0} step="1" required className="field tabular-nums" defaultValue={service?.price} /></div>
      <div className="col-span-2"><label className="label">Descripción</label><input name="description" className="field" defaultValue={service?.description ?? ""} /></div>
      <div><label className="label">Seña</label><input name="deposit_amount" type="number" min={1} step="1" required className="field tabular-nums" defaultValue={service?.deposit_amount} /></div>
      <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" name="active" defaultChecked={service?.active ?? true} className="h-4 w-4 accent-[#4B2FE0]" />Visible</label>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-4">
        <button className="btn-primary" disabled={pending}>{pending ? "Guardando…" : service ? "Guardar" : "Agregar servicio"}</button>
        <Feedback state={state} ok={service ? "Guardado" : "Servicio agregado"} />
      </div>
    </form>
  );
}

export function ScheduleForm() {
  const [state, action, pending] = useActionState(saveSchedule, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <fieldset>
        <legend className="label">Días</legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <label key={d} className="cursor-pointer">
              <input type="checkbox" name="weekday" value={d} defaultChecked={d >= 1 && d <= 5} className="peer sr-only" />
              <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-xl border border-border-subtle bg-surface-elevated px-3 text-sm font-medium transition-colors duration-150 ease-out peer-checked:border-ink peer-checked:bg-ink peer-checked:text-surface peer-focus-visible:ring-2 peer-focus-visible:ring-accent-primary">{WEEKDAYS[d].slice(0, 3)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div><label className="label">Abre</label><input name="start_time" type="time" required defaultValue="09:00" className="field tabular-nums" /></div>
        <div><label className="label">Cierra</label><input name="end_time" type="time" required defaultValue="18:00" className="field tabular-nums" /></div>
        <div><label className="label">Descanso desde</label><input name="break_start" type="time" defaultValue="13:00" className="field tabular-nums" /></div>
        <div><label className="label">Descanso hasta</label><input name="break_end" type="time" defaultValue="14:00" className="field tabular-nums" /></div>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Guardando…" : "Agregar franja"}</button>
        <Feedback state={state} ok="Franja agregada" />
      </div>
    </form>
  );
}

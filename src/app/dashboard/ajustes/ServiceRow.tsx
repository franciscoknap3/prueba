"use client";
import { useCallback, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Service } from "@/lib/types";
import { fmtMoney } from "@/lib/time";
import { deleteService } from "../actions";
import { ServiceForm } from "./forms";

export function ServiceRow({ service }: { service: Service }) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);
  if (editing) return <li className="p-4"><ServiceForm service={service} onDone={done} /><button className="btn-ghost mt-2 h-9 text-sm" onClick={done}>Cancelar</button></li>;
  return (
    <li className="flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{service.name} {!service.active && <span className="ml-1 rounded-full bg-status-expired-bg px-2 py-0.5 text-xs font-medium text-status-expired">Oculto</span>}</p>
        <p className="text-sm text-ink-muted tabular-nums">{service.duration_min} min · {fmtMoney(Number(service.price))} · seña {fmtMoney(Number(service.deposit_amount))}</p>
      </div>
      <button className="btn-ghost h-9 w-9 px-0" aria-label={`Editar ${service.name}`} onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></button>
      <form action={deleteService}><input type="hidden" name="id" value={service.id} /><button className="btn-ghost h-9 w-9 px-0 text-status-cancelled" aria-label={`Eliminar ${service.name}`}><Trash2 className="h-4 w-4" /></button></form>
    </li>
  );
}

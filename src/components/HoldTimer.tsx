"use client";
import { useEffect, useState } from "react";
import { HOLD_MINUTES } from "@/lib/site";

/** Reloj regresivo + barra sincronizada. Ámbar en los últimos 3 minutos. */
export function HoldTimer({ expiresAt, serverNow, onExpire }: { expiresAt: string; serverNow?: string; onExpire?: () => void }) {
  const [skew] = useState(() => (serverNow ? Date.parse(serverNow) - Date.now() : 0));
  const [now, setNow] = useState(() => Date.now() + skew);
  const end = Date.parse(expiresAt);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + skew), 250);
    return () => clearInterval(t);
  }, [skew]);

  const remaining = Math.max(0, end - now);
  useEffect(() => {
    if (remaining === 0) onExpire?.();
  }, [remaining, onExpire]);

  const total = HOLD_MINUTES * 60_000;
  const pct = Math.min(100, (remaining / total) * 100);
  const warn = remaining <= 3 * 60_000;
  const mm = String(Math.floor(remaining / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60_000) / 1000)).padStart(2, "0");

  return (
    <div role="timer" aria-live="off" aria-label={`Tiempo restante para pagar la seña: ${mm} minutos ${ss} segundos`}>
      <div className="flex items-baseline justify-between">
        <span className={`text-sm font-medium ${warn ? "text-status-pending" : "text-ink-muted"}`}>
          {warn ? "¡Últimos minutos! Pagá la seña" : "Tu turno está bloqueado"}
        </span>
        <span className={`tabular-nums text-2xl font-bold ${warn ? "text-status-pending" : "text-ink"}`}>{mm}:{ss}</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-200 ease-out ${warn ? "bg-amber-500" : "bg-accent-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

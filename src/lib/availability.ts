import type { Schedule, Slot } from "./types";
import { fromLocal, fmtTime, toLocalIso } from "./time";

interface Range { start: number; end: number }

/**
 * Calcula slots libres para un día local de Buenos Aires.
 * Un slot es válido si entra completo en una franja, no pisa el descanso,
 * no se solapa con reservas activas y empieza al menos `leadMinutes` en el futuro.
 */
export function computeSlots(opts: {
  dateKey: string;
  schedules: Schedule[];
  busy: { starts_at: string; ends_at: string }[];
  durationMin: number;
  stepMin: number;
  now?: Date;
  leadMinutes?: number;
}): Slot[] {
  const { dateKey, schedules, durationMin, stepMin } = opts;
  const now = (opts.now ?? new Date()).getTime();
  const minStart = now + (opts.leadMinutes ?? 10) * 60_000;
  const dur = durationMin * 60_000;
  const step = Math.max(5, stepMin) * 60_000;
  const busy: Range[] = opts.busy.map((b) => ({ start: Date.parse(b.starts_at), end: Date.parse(b.ends_at) }));
  const overlaps = (s: number, e: number, r: Range) => s < r.end && e > r.start;

  const out = new Map<number, Slot>();
  for (const sc of schedules) {
    const open = fromLocal(dateKey, sc.start_time).getTime();
    const close = fromLocal(dateKey, sc.end_time).getTime();
    const brk: Range | null =
      sc.break_start && sc.break_end
        ? { start: fromLocal(dateKey, sc.break_start).getTime(), end: fromLocal(dateKey, sc.break_end).getTime() }
        : null;

    for (let s = open; s + dur <= close; s += step) {
      const e = s + dur;
      if (s < minStart) continue;
      if (brk && overlaps(s, e, brk)) continue;
      if (busy.some((r) => overlaps(s, e, r))) continue;
      const d = new Date(s);
      out.set(s, { startsAt: toLocalIso(d), label: fmtTime(d) });
    }
  }
  return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
}

// Argentina no aplica horario de verano: America/Argentina/Buenos_Aires es UTC-3 fijo.
export const TZ = "America/Argentina/Buenos_Aires";
export const TZ_OFFSET = "-03:00";
const OFFSET_MS = -3 * 60 * 60 * 1000;

/** Fecha local (YYYY-MM-DD) en Buenos Aires para un instante. */
export function localDateKey(d: Date = new Date()): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Instante UTC para una fecha local + "HH:mm[:ss]" de Buenos Aires. */
export function fromLocal(dateKey: string, time: string): Date {
  const t = time.length === 5 ? `${time}:00` : time.slice(0, 8);
  return new Date(`${dateKey}T${t}${TZ_OFFSET}`);
}

/** ISO con offset explícito -03:00 (formato aceptado por Mercado Pago). */
export function toLocalIso(d: Date): string {
  const l = new Date(d.getTime() + OFFSET_MS).toISOString(); // "...Z" con hora local
  return `${l.slice(0, 23)}${TZ_OFFSET}`;
}

export function weekdayOf(dateKey: string): number {
  return new Date(Date.UTC(+dateKey.slice(0, 4), +dateKey.slice(5, 7) - 1, +dateKey.slice(8, 10))).getUTCDay();
}

export function addDays(dateKey: string, n: number): string {
  const d = new Date(Date.UTC(+dateKey.slice(0, 4), +dateKey.slice(5, 7) - 1, +dateKey.slice(8, 10)));
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isDateKey(v: string | null | undefined): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

const timeFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const dayFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const shortDayFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, weekday: "short" });
const dayNumFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, day: "numeric" });
const monthFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, month: "short" });

export const fmtTime = (d: Date | string) => timeFmt.format(new Date(d));
export const fmtDay = (d: Date | string) => dayFmt.format(new Date(d));
export const fmtDayKey = (k: string) => dayFmt.format(fromLocal(k, "12:00"));
export const fmtShortWeekday = (k: string) => shortDayFmt.format(fromLocal(k, "12:00")).replace(".", "");
export const fmtDayNum = (k: string) => dayNumFmt.format(fromLocal(k, "12:00"));
export const fmtMonth = (k: string) => monthFmt.format(fromLocal(k, "12:00")).replace(".", "");

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const fmtMoney = (n: number) => money.format(n);

export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

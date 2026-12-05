export const APP_NAME = "Kupear";
export const APP_TAGLINE = "Turnos online con seña automática.";
export const APP_CTA = "No pidas turno, kupealo.";
export const HOLD_MINUTES = 15;

export function appUrl(path = ""): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${path.startsWith("/") || path === "" ? path : `/${path}`}`;
}

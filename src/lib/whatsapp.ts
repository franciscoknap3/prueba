import { fmtDay, fmtTime } from "./time";

export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("54")) d = `549${d}`;
  return d;
}

export function reminderMessage(p: { customerName: string; businessName: string; serviceName: string; startsAt: string; address?: string | null }): string {
  const first = p.customerName.split(" ")[0];
  const lines = [
    `Hola ${first}! Te recordamos tu turno en *${p.businessName}*.`,
    ``,
    `🗓 ${fmtDay(p.startsAt)}`,
    `🕐 ${fmtTime(p.startsAt)} hs`,
    `✂️ ${p.serviceName}`,
  ];
  if (p.address) lines.push(`📍 ${p.address}`);
  lines.push(``, `Si no podés venir, avisanos con tiempo. ¡Te esperamos!`, ``, `_Reservado vía Kupear_`);
  return lines.join("\n");
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(text)}`;
}

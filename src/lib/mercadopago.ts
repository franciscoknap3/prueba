import "server-only";
import crypto from "node:crypto";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import { appUrl, HOLD_MINUTES } from "./site";
import { toLocalIso } from "./time";

export function mpClient(accessToken?: string | null) {
  const token = accessToken || process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta MP_ACCESS_TOKEN");
  return new MercadoPagoConfig({ accessToken: token, options: { timeout: 8000 } });
}

export async function createDepositPreference(p: {
  accessToken?: string | null;
  bookingId: string;
  slug: string;
  businessName: string;
  serviceName: string;
  amount: number;
  expiresAt: Date;
  payerEmail?: string | null;
}) {
  const pref = new Preference(mpClient(p.accessToken));
  const back = appUrl(`/${p.slug}/reserva/${p.bookingId}`);
  const notification = appUrl(`/api/webhooks/mercadopago?booking=${p.bookingId}`);
  const isPublicUrl = !/localhost|127\.0\.0\.1/.test(notification);
  return pref.create({
    body: {
      items: [
        {
          id: p.bookingId,
          title: `Seña · ${p.serviceName} · ${p.businessName}`.slice(0, 250),
          quantity: 1,
          unit_price: Number(p.amount),
          currency_id: "ARS",
        },
      ],
      payer: p.payerEmail ? { email: p.payerEmail } : undefined,
      external_reference: p.bookingId,
      back_urls: { success: back, pending: back, failure: back },
      auto_return: isPublicUrl ? "approved" : undefined,
      notification_url: isPublicUrl ? notification : undefined,
      expires: true,
      expiration_date_from: toLocalIso(new Date()),
      expiration_date_to: toLocalIso(p.expiresAt),
      date_of_expiration: toLocalIso(p.expiresAt),
      payment_methods: { installments: 1, excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] },
      statement_descriptor: "KUPEAR",
      metadata: { booking_id: p.bookingId, hold_minutes: HOLD_MINUTES },
    },
  });
}

export async function getPayment(id: string, accessToken?: string | null) {
  return new Payment(mpClient(accessToken)).get({ id });
}

/** Valida x-signature de Mercado Pago (si MP_WEBHOOK_SECRET está configurado). */
export function verifyMpSignature(opts: { signature: string | null; requestId: string | null; dataId: string | null }): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true;
  if (!opts.signature) return false;
  const parts = Object.fromEntries(
    opts.signature.split(",").map((kv) => {
      const [k, v] = kv.split("=").map((s) => s.trim());
      return [k, v];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;
  let manifest = "";
  if (opts.dataId) manifest += `id:${opts.dataId.toLowerCase()};`;
  if (opts.requestId) manifest += `request-id:${opts.requestId};`;
  manifest += `ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

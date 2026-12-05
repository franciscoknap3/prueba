import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayment, verifyMpSignature } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

/** Webhook de Mercado Pago (pagos). Siempre responde 200 rápido salvo firma inválida. */
export async function POST(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await req.json();
  } catch {
    /* MP también puede notificar solo por query string */
  }
  const type = body.type ?? sp.get("type") ?? sp.get("topic");
  const dataId = String(body.data?.id ?? sp.get("data.id") ?? sp.get("id") ?? "");

  if (!verifyMpSignature({ signature: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId: sp.get("data.id") ?? dataId })) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  if (type !== "payment" || !dataId) return NextResponse.json({ ok: true, ignored: true });

  const bookingHint = sp.get("booking");
  const admin = createAdminClient();

  let token: string | null = null;
  if (bookingHint && /^[0-9a-f-]{36}$/i.test(bookingHint)) {
    const { data: b } = await admin.from("bookings").select("business_id").eq("id", bookingHint).maybeSingle();
    if (b) {
      const { data: s } = await admin.from("business_secrets").select("mp_access_token").eq("business_id", b.business_id).maybeSingle();
      token = s?.mp_access_token ?? null;
    }
  }

  try {
    const payment = await getPayment(dataId, token);
    const bookingId = payment.external_reference;
    if (!bookingId) return NextResponse.json({ ok: true, ignored: "no reference" });
    if (payment.status !== "approved") return NextResponse.json({ ok: true, status: payment.status });

    const { data: result, error } = await admin.rpc("confirm_booking_payment", { p_booking_id: bookingId, p_payment_id: String(payment.id) });
    if (error) throw error;
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    console.error("[mp-webhook]", err);
    // 500 → Mercado Pago reintenta la notificación.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}

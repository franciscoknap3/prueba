import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createDepositPreference } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;

const ERRORS: Record<string, { status: number; message: string }> = {
  SLOT_TAKEN: { status: 409, message: "Ese horario se acaba de ocupar. Elegí otro." },
  SLOT_IN_PAST: { status: 409, message: "Ese horario ya pasó. Elegí otro." },
  OUTSIDE_SCHEDULE: { status: 409, message: "Ese horario está fuera de la agenda." },
  SERVICE_NOT_FOUND: { status: 404, message: "El servicio no existe o no está activo." },
};

/** POST /api/bookings → bloquea el slot 15 min y devuelve el link de pago de la seña. */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const businessId = String(body.businessId ?? "");
  const serviceId = String(body.serviceId ?? "");
  const startsAt = String(body.startsAt ?? "");
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim() || null;

  if (!UUID.test(businessId) || !UUID.test(serviceId) || Number.isNaN(Date.parse(startsAt))) {
    return NextResponse.json({ error: "Datos de turno inválidos" }, { status: 400 });
  }
  if (name.length < 2 || name.length > 80) return NextResponse.json({ error: "Ingresá tu nombre" }, { status: 422 });
  if (phone.replace(/\D/g, "").length < 8) return NextResponse.json({ error: "Ingresá un celular válido" }, { status: 422 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Email inválido" }, { status: 422 });

  const supabase = createPublicClient();
  const { data: booking, error } = await supabase.rpc("create_atomic_booking", {
    p_business_id: businessId,
    p_service_id: serviceId,
    p_starts_at: new Date(startsAt).toISOString(),
    p_customer_name: name,
    p_customer_phone: phone,
    p_customer_email: email,
  });
  if (error || !booking) {
    const known = error && Object.keys(ERRORS).find((k) => error.message.includes(k));
    const e = known ? ERRORS[known] : { status: 500, message: "No pudimos reservar el turno. Probá de nuevo." };
    return NextResponse.json({ error: e.message, code: known ?? "UNKNOWN" }, { status: e.status });
  }

  const admin = createAdminClient();
  const [{ data: biz }, { data: svc }, { data: secret }] = await Promise.all([
    admin.from("businesses").select("slug, name").eq("id", businessId).single(),
    admin.from("services").select("name").eq("id", serviceId).single(),
    admin.from("business_secrets").select("mp_access_token").eq("business_id", businessId).maybeSingle(),
  ]);

  try {
    const pref = await createDepositPreference({
      accessToken: secret?.mp_access_token,
      bookingId: booking.id,
      slug: biz!.slug,
      businessName: biz!.name,
      serviceName: svc!.name,
      amount: Number(booking.deposit_amount),
      expiresAt: new Date(booking.expires_at),
      payerEmail: email,
    });
    await admin.from("bookings").update({ mp_preference_id: pref.id, mp_init_point: pref.init_point }).eq("id", booking.id);
    return NextResponse.json({ bookingId: booking.id, expiresAt: booking.expires_at, initPoint: pref.init_point, slug: biz!.slug }, { status: 201 });
  } catch (err) {
    console.error("[bookings] Mercado Pago", err);
    // Sin preferencia no hay forma de pagar: liberamos el slot de inmediato.
    await admin.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);
    return NextResponse.json({ error: "No pudimos generar el pago de la seña. Probá de nuevo." }, { status: 502 });
  }
}

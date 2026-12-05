import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { computeSlots } from "@/lib/availability";
import { addDays, fromLocal, isDateKey, localDateKey, weekdayOf } from "@/lib/time";
import type { Schedule } from "@/lib/types";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;
const MAX_DAYS_AHEAD = 60;

/** GET /api/availability?business=<uuid>&service=<uuid>&date=YYYY-MM-DD (fecha local Buenos Aires) */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const businessId = sp.get("business");
  const serviceId = sp.get("service");
  const date = sp.get("date");
  if (!businessId || !UUID.test(businessId) || !serviceId || !UUID.test(serviceId) || !isDateKey(date)) {
    return NextResponse.json({ error: "Parámetros inválidos" }, { status: 400 });
  }
  const today = localDateKey();
  if (date < today || date > addDays(today, MAX_DAYS_AHEAD)) {
    return NextResponse.json({ date, slots: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const supabase = createPublicClient();
  const [biz, svc, sch, busy] = await Promise.all([
    supabase.from("businesses").select("slot_step_min").eq("id", businessId).maybeSingle(),
    supabase.from("services").select("duration_min, business_id").eq("id", serviceId).eq("active", true).maybeSingle(),
    supabase.from("schedules").select("*").eq("business_id", businessId).eq("weekday", weekdayOf(date)),
    supabase.rpc("get_busy_ranges", {
      p_business_id: businessId,
      p_from: fromLocal(date, "00:00").toISOString(),
      p_to: fromLocal(addDays(date, 1), "00:00").toISOString(),
    }),
  ]);

  if (biz.error || svc.error || sch.error || busy.error) {
    return NextResponse.json({ error: "No pudimos consultar la disponibilidad" }, { status: 500 });
  }
  if (!biz.data || !svc.data || svc.data.business_id !== businessId) {
    return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 });
  }

  const slots = computeSlots({
    dateKey: date,
    schedules: (sch.data ?? []) as Schedule[],
    busy: (busy.data ?? []) as { starts_at: string; ends_at: string }[],
    durationMin: svc.data.duration_min,
    stepMin: biz.data.slot_step_min,
  });

  return NextResponse.json({ date, timezone: "America/Argentina/Buenos_Aires", slots }, { headers: { "Cache-Control": "no-store" } });
}

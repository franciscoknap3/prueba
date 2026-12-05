"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "./data";

export type ActionState = { ok?: boolean; error?: string } | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;

const RESERVED = new Set(["dashboard", "login", "api", "auth", "reserva", "robots-txt", "sitemap-xml", "admin", "kupear"]);

function slugify(v: string) {
  return v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}

export async function saveBusiness(_: ActionState, f: FormData): Promise<ActionState> {
  const { supabase, user, business } = await requireOwner();
  const payload = {
    name: str(f, "name"),
    slug: slugify(str(f, "slug") || str(f, "name")),
    description: opt(f, "description"),
    address: opt(f, "address"),
    city: opt(f, "city"),
    phone: opt(f, "phone"),
    whatsapp: opt(f, "whatsapp"),
    slot_step_min: Number(str(f, "slot_step_min") || 30),
  };
  if (payload.name.length < 2) return { error: "El nombre es obligatorio." };
  if (payload.slug.length < 3) return { error: "El link debe tener al menos 3 caracteres." };
  if (RESERVED.has(payload.slug)) return { error: "Ese link está reservado. Probá otro." };

  const { error } = business
    ? await supabase.from("businesses").update(payload).eq("id", business.id)
    : await supabase.from("businesses").insert({ ...payload, owner_id: user.id });
  if (error) return { error: error.code === "23505" ? "Ese link ya está en uso. Probá otro." : error.message };

  const token = str(f, "mp_access_token");
  if (token) {
    const { data: b } = await supabase.from("businesses").select("id").eq("owner_id", user.id).single();
    const { error: e2 } = await supabase.from("business_secrets").upsert({ business_id: b!.id, mp_access_token: token, updated_at: new Date().toISOString() });
    if (e2) return { error: e2.message };
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/${payload.slug}`);
  if (!business) redirect("/dashboard/ajustes?bienvenida=1");
  return { ok: true };
}

export async function saveService(_: ActionState, f: FormData): Promise<ActionState> {
  const { supabase, business } = await requireOwner();
  if (!business) return { error: "Primero creá tu negocio." };
  const id = opt(f, "id");
  const payload = {
    business_id: business.id,
    name: str(f, "name"),
    description: opt(f, "description"),
    duration_min: Number(str(f, "duration_min")),
    price: Number(str(f, "price")),
    deposit_amount: Number(str(f, "deposit_amount")),
    active: f.get("active") !== null,
  };
  if (payload.name.length < 2) return { error: "Poné un nombre al servicio." };
  if (!(payload.duration_min >= 5)) return { error: "Duración inválida." };
  if (!(payload.deposit_amount > 0)) return { error: "La seña debe ser mayor a 0." };
  if (payload.price > 0 && payload.deposit_amount > payload.price) return { error: "La seña no puede superar el precio." };
  const { error } = id ? await supabase.from("services").update(payload).eq("id", id) : await supabase.from("services").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/ajustes");
  revalidatePath(`/${business.slug}`);
  return { ok: true };
}

export async function deleteService(f: FormData) {
  const { supabase, business } = await requireOwner();
  if (!business) return;
  const id = str(f, "id");
  const { error } = await supabase.from("services").delete().eq("id", id);
  // Con reservas asociadas no se puede borrar: lo desactivamos.
  if (error) await supabase.from("services").update({ active: false }).eq("id", id);
  revalidatePath("/dashboard/ajustes");
  revalidatePath(`/${business.slug}`);
}

export async function saveSchedule(_: ActionState, f: FormData): Promise<ActionState> {
  const { supabase, business } = await requireOwner();
  if (!business) return { error: "Primero creá tu negocio." };
  const days = f.getAll("weekday").map(Number).filter((n) => n >= 0 && n <= 6);
  if (days.length === 0) return { error: "Elegí al menos un día." };
  const start = str(f, "start_time");
  const end = str(f, "end_time");
  const bs = opt(f, "break_start");
  const be = opt(f, "break_end");
  if (!start || !end || end <= start) return { error: "El horario de cierre debe ser posterior a la apertura." };
  if ((bs && !be) || (!bs && be)) return { error: "Completá inicio y fin del descanso." };
  if (bs && be && (bs < start || be > end || be <= bs)) return { error: "El descanso debe estar dentro del horario." };
  const { error } = await supabase.from("schedules").insert(
    days.map((weekday) => ({ business_id: business.id, weekday, start_time: start, end_time: end, break_start: bs, break_end: be })),
  );
  if (error) return { error: error.message };
  revalidatePath("/dashboard/ajustes");
  revalidatePath(`/${business.slug}`);
  return { ok: true };
}

export async function deleteSchedule(f: FormData) {
  const { supabase, business } = await requireOwner();
  if (!business) return;
  await supabase.from("schedules").delete().eq("id", str(f, "id"));
  revalidatePath("/dashboard/ajustes");
  revalidatePath(`/${business.slug}`);
}

export async function setBookingStatus(f: FormData) {
  const { supabase, business } = await requireOwner();
  if (!business) return;
  const status = str(f, "status");
  if (!["confirmed", "cancelled"].includes(status)) return;
  await supabase.from("bookings").update({ status, expires_at: status === "confirmed" ? null : undefined }).eq("id", str(f, "id"));
  revalidatePath("/dashboard");
}

export async function signOut() {
  const { supabase } = await requireOwner();
  await supabase.auth.signOut();
  redirect("/login");
}

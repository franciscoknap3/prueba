import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/server";
import type { PublicBooking } from "@/lib/types";
import { BookingStatusView } from "./BookingStatusView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu reserva", robots: { index: false, follow: false } };

export default async function ReservaPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = createPublicClient();
  const [{ data: booking }, { data: business }] = await Promise.all([
    supabase.rpc("get_booking_public", { p_booking_id: id }).maybeSingle<PublicBooking>(),
    supabase.from("businesses").select("id, name, slug, address, city, whatsapp").eq("slug", slug).maybeSingle(),
  ]);
  if (!booking || !business || booking.business_id !== business.id) notFound();
  return (
    <main className="mx-auto max-w-md px-5 pb-36 pt-8">
      <BookingStatusView initial={booking} business={business} />
    </main>
  );
}

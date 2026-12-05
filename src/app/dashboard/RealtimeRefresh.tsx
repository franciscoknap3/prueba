"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Refresca la agenda ante cualquier cambio en reservas y al vencer bloqueos. */
export function RealtimeRefresh({ businessId }: { businessId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`bookings-${businessId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `business_id=eq.${businessId}` }, () => router.refresh())
      .subscribe();
    const tick = setInterval(() => router.refresh(), 60_000);
    return () => { clearInterval(tick); supabase.removeChannel(channel); };
  }, [businessId, router]);
  return null;
}

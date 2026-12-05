export type BookingStatus = "pending" | "confirmed" | "expired" | "cancelled";

export interface Business {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  whatsapp: string | null;
  slot_step_min: number;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  duration_min: number;
  price: number;
  deposit_amount: number;
  active: boolean;
}

export interface Schedule {
  id: string;
  business_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  break_start: string | null;
  break_end: string | null;
}

export interface Booking {
  id: string;
  business_id: string;
  service_id: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  status: BookingStatus;
  expires_at: string | null;
  deposit_amount: number;
  mp_payment_id: string | null;
  payment_conflict: boolean;
}

export interface PublicBooking {
  id: string;
  business_id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  expires_at: string | null;
  deposit_amount: number;
  mp_init_point: string | null;
  customer_name: string;
  server_now: string;
}

export interface Slot {
  startsAt: string; // ISO con offset -03:00
  label: string; // HH:mm
}

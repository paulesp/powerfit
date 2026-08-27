/**
 * Tipos de dominio de PowerFit, compartidos entre web y móvil.
 * El esquema real vive en supabase/migrations. Cuando el proyecto Supabase
 * exista, generaremos `database.types.ts` con `supabase gen types typescript`.
 */

export type Role = "admin" | "employee" | "client";

export interface Profile {
  id: string; // = auth.users.id
  role: Role;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  national_id: string | null; // cédula, opcional
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  price_usd: number;
  duration_days: number;
  benefits: string[];
  is_active: boolean;
}

export type MembershipStatus = "active" | "expired" | "paused" | "pending";

export interface Membership {
  id: string;
  profile_id: string;
  plan_id: string;
  status: MembershipStatus;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

export type PaymentMethod = "card" | "de_una" | "paypal" | "cash";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentConcept = "membership" | "class" | "class_pack";

export interface Payment {
  id: string;
  profile_id: string;
  concept: PaymentConcept;
  reference_id: string | null; // membership_id o booking_id
  amount_usd: number;
  method: PaymentMethod | null;
  status: PaymentStatus;
  provider: "payphone" | "paypal" | "manual";
  provider_tx_id: string | null;
  created_at: string;
}

export type ClassKind = "ciclismo" | "baloterapia";

export interface ClassType {
  id: string;
  kind: ClassKind;
  name: string;
  description: string | null;
  color: string;
  duration_min: number;
}

export type SessionStatus = "scheduled" | "cancelled" | "completed";

export interface ClassSession {
  id: string;
  class_type_id: string;
  instructor_id: string | null;
  room: string | null;
  starts_at: string;
  capacity: number;
  booked_count: number; // derivado
  status: SessionStatus;
}

export type BookingStatus =
  | "booked"
  | "attended"
  | "no_show"
  | "cancelled"
  | "waitlist";

export interface Booking {
  id: string;
  session_id: string;
  profile_id: string;
  status: BookingStatus;
  created_at: string;
}

import { createClient } from "./supabase/server";
import type { Role } from "@powerfit/shared";

export type MembershipRow = {
  id: string;
  plan_id: string;
  status: "pending" | "active" | "expired" | "cancelled";
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  plans: {
    id: string;
    name: string;
    price_usd: number;
    duration_days: number;
    benefits: string[];
  } | null;
};

export type SessionRow = {
  id: string;
  class_type_id: string;
  class_name: string;
  class_color: string;
  starts_at: string;
  capacity: number;
  booked_count: number;
  spots_left: number;
  room: string | null;
  status: "scheduled" | "cancelled" | "completed";
};

export type BookingRow = {
  id: string;
  status: "booked" | "attended" | "no_show" | "cancelled";
  created_at: string;
  class_sessions: {
    id: string;
    starts_at: string;
    room: string | null;
    class_types: { name: string; color: string } | null;
  } | null;
};

/**
 * Membresía del usuario: la activa y vigente si existe; si no, la más reciente
 * (que puede ser `pending` de un checkout sin terminar, o `expired`).
 */
export async function getMyMembership(): Promise<MembershipRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select(
      "id, plan_id, status, starts_at, ends_at, created_at, plans(id, name, price_usd, duration_days, benefits)",
    )
    .order("created_at", { ascending: false })
    .limit(10);

  const list = (data as unknown as MembershipRow[]) ?? [];
  const now = Date.now();
  const activeOne = list.find(
    (m) =>
      m.status === "active" &&
      (!m.ends_at || new Date(m.ends_at).getTime() > now),
  );
  return activeOne ?? list[0] ?? null;
}

/** Próximas sesiones de clase (con cupos en vivo). */
export async function getUpcomingSessions(limitDays = 14): Promise<SessionRow[]> {
  const supabase = await createClient();
  const until = new Date();
  until.setDate(until.getDate() + limitDays);

  const { data } = await supabase
    .from("class_sessions_with_counts")
    .select(
      "id, class_type_id, class_name, class_color, starts_at, capacity, booked_count, spots_left, room, status",
    )
    .eq("status", "scheduled")
    .gt("starts_at", new Date().toISOString())
    .lt("starts_at", until.toISOString())
    .order("starts_at", { ascending: true });

  return (data as unknown as SessionRow[]) ?? [];
}

/** Reservas activas y futuras del usuario. */
export async function getMyBookings(): Promise<BookingRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select(
      "id, status, created_at, class_sessions(id, starts_at, room, class_types(name, color))",
    )
    .eq("status", "booked")
    .order("created_at", { ascending: false });

  return (data as unknown as BookingRow[]) ?? [];
}

export type PaymentRow = {
  id: string;
  concept: string;
  amount_usd: number;
  method: string | null;
  provider: string;
  status: "pending" | "paid" | "failed" | "refunded";
  created_at: string;
  paid_at: string | null;
};

export async function getMyPayments(): Promise<PaymentRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select("id, concept, amount_usd, method, provider, status, created_at, paid_at")
    .order("created_at", { ascending: false });
  return (data as unknown as PaymentRow[]) ?? [];
}

export type AdminMember = {
  id: string;
  full_name: string | null;
  role: Role;
  phone: string | null;
  created_at: string;
};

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
  seat_number: number | null;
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

/** Reservas activas y futuras del usuario (las clases ya pasadas no se incluyen). */
export async function getMyBookings(): Promise<BookingRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select(
      "id, status, seat_number, created_at, class_sessions(id, starts_at, room, class_types(name, color))",
    )
    .eq("status", "booked")
    .order("created_at", { ascending: false });

  // Solo reservas de clases que aún no han empezado.
  const now = Date.now();
  return ((data as unknown as BookingRow[]) ?? []).filter(
    (b) => b.class_sessions && new Date(b.class_sessions.starts_at).getTime() > now,
  );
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


/* ---------------------------------------------------------------
 * Clases por día, puestos y panel del personal
 * ------------------------------------------------------------- */

export type DaySession = SessionRow & { class_type_id: string };

export type Seat = { seat_number: number; taken: boolean; mine: boolean };

export type RosterRow = {
  booking_id: string;
  seat_number: number | null;
  status: "booked" | "attended" | "no_show" | "cancelled";
  profile_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  plan_name: string | null;
  membership_state: "active" | "expired" | "none";
  membership_ends_at: string | null;
  booked_at: string;
};

export type MemberRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  created_at: string;
  plan_id: string | null;
  plan_name: string | null;
  membership_state: "active" | "expired" | "none";
  membership_ends_at: string | null;
};

const SESSION_COLS =
  "id, class_type_id, class_name, class_color, starts_at, capacity, booked_count, spots_left, room, status";

/** Sesiones (no canceladas) entre dos instantes, con cupos en vivo. */
export async function getSessionsBetween(
  fromIso: string,
  toIso: string,
  includeCancelled = false,
): Promise<DaySession[]> {
  const supabase = await createClient();
  let q = supabase
    .from("class_sessions_with_counts")
    .select(SESSION_COLS)
    .gte("starts_at", fromIso)
    .lt("starts_at", toIso)
    .order("starts_at", { ascending: true });
  if (!includeCancelled) q = q.eq("status", "scheduled");
  const { data } = await q;
  return (data as unknown as DaySession[]) ?? [];
}

/** Mapa de puestos de una sesión (libres / ocupados / mío). */
export async function getSeats(sessionId: string): Promise<Seat[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("session_seats", {
    p_session_id: sessionId,
  });
  return (data as Seat[]) ?? [];
}

export async function getSessionById(id: string): Promise<DaySession | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("class_sessions_with_counts")
    .select(SESSION_COLS)
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as DaySession | null) ?? null;
}

/** Reservas de una clase con nombre y estado de membresía (solo personal). */
export async function getRoster(sessionId: string): Promise<RosterRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("session_roster", {
    p_session_id: sessionId,
  });
  return (data as RosterRow[]) ?? [];
}

/** Socios con su plan (solo personal). */
export async function getMembers(search?: string): Promise<MemberRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("staff_members", {
    p_search: search?.trim() || null,
  });
  return (data as MemberRow[]) ?? [];
}


export type ClassTypeRow = { id: "ciclismo" | "baloterapia"; name: string; default_capacity: number };

/** Tipos de clase con el cupo (puestos) predeterminado de cada uno. */
export async function getClassTypes(): Promise<ClassTypeRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("class_types")
    .select("id, name, default_capacity")
    .order("id");
  return (data as ClassTypeRow[]) ?? [];
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type StaffResult = { ok?: true; error?: string };

const ALLOWED = ["booked", "attended", "no_show"] as const;

/** El personal marca asistencia de una reserva (la política RLS exige rol de personal). */
export async function setAttendanceAction(formData: FormData) {
  const bookingId = String(formData.get("booking_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const sessionId = String(formData.get("session_id") ?? "");
  if (!bookingId || !(ALLOWED as readonly string[]).includes(status)) return;

  const supabase = await createClient();
  await supabase.from("bookings").update({ status }).eq("id", bookingId);

  if (sessionId) revalidatePath(`/staff/clases/${sessionId}`);
  revalidatePath("/staff");
  revalidatePath("/staff/verificar");
}

/** El personal libera el puesto de una reserva. */
export async function staffCancelBookingAction(formData: FormData) {
  const bookingId = String(formData.get("booking_id") ?? "");
  const sessionId = String(formData.get("session_id") ?? "");
  if (!bookingId) return;

  const supabase = await createClient();
  await supabase.rpc("cancel_booking", { p_booking_id: bookingId });

  if (sessionId) revalidatePath(`/staff/clases/${sessionId}`);
  revalidatePath("/staff");
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SeatActionResult = { ok?: true; error?: string };

/** Reserva un puesto concreto (la base valida membresía, cupo y puesto libre). */
export async function bookSeatAction(
  sessionId: string,
  seat: number,
): Promise<SeatActionResult> {
  if (!sessionId || !Number.isInteger(seat)) {
    return { error: "Elige un puesto." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("book_class", {
    p_session_id: sessionId,
    p_seat: seat,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/clases");
  revalidatePath("/app");
  return { ok: true };
}

export async function cancelSeatAction(
  bookingId: string,
): Promise<SeatActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/clases");
  revalidatePath("/app");
  return { ok: true };
}

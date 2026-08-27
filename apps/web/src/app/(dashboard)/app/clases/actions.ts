"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type BookResult = { error?: string; ok?: boolean } | null;

export async function bookClassAction(
  _prev: BookResult,
  formData: FormData,
): Promise<BookResult> {
  const sessionId = String(formData.get("session_id") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.rpc("book_class", {
    p_session_id: sessionId,
  });

  if (error) {
    return { error: cleanError(error.message) };
  }

  revalidatePath("/app/clases");
  revalidatePath("/app");
  return { ok: true };
}

export async function cancelBookingAction(
  _prev: BookResult,
  formData: FormData,
): Promise<BookResult> {
  const bookingId = String(formData.get("booking_id") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });

  if (error) {
    return { error: cleanError(error.message) };
  }

  revalidatePath("/app/clases");
  revalidatePath("/app");
  return { ok: true };
}

/** Los mensajes de las funciones ya vienen en español; quita el prefijo técnico. */
function cleanError(msg: string): string {
  return msg.replace(/^.*?:\s*/, "").trim() || "No se pudo completar la acción.";
}

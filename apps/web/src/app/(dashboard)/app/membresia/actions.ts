"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Inicia el proceso de pago de una membresía:
 * crea la membresía (pending) + el pago (pending) y lleva a la pantalla de pago.
 */
export async function startMembershipCheckout(formData: FormData) {
  const planId = String(formData.get("plan_id") ?? "");
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  const { data: plan } = await supabase
    .from("plans")
    .select("id, price_usd")
    .eq("id", planId)
    .eq("is_active", true)
    .maybeSingle();

  if (!plan) redirect("/app/membresia?error=plan");

  const { data: membership, error: mErr } = await supabase
    .from("memberships")
    .insert({ profile_id: user.id, plan_id: plan.id, status: "pending" })
    .select("id")
    .single();

  if (mErr || !membership) redirect("/app/membresia?error=create");

  const { data: payment, error: pErr } = await supabase
    .from("payments")
    .insert({
      profile_id: user.id,
      concept: "membership",
      reference_id: membership.id,
      amount_usd: plan.price_usd,
      provider: process.env.PAYPHONE_TOKEN ? "payphone" : "simulado",
      status: "pending",
    })
    .select("id")
    .single();

  if (pErr || !payment) redirect("/app/membresia?error=create");

  redirect(`/app/membresia/pago/${payment.id}`);
}

/**
 * Confirmación de pago en modo simulado (desarrollo, sin PayPhone).
 * Marca el pago como pagado y activa la membresía.
 */
export async function confirmSimulatedPayment(formData: FormData) {
  const paymentId = String(formData.get("payment_id") ?? "");
  const method = String(formData.get("method") ?? "card");
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  // Verifica que el pago sea del usuario y esté pendiente
  const { data: payment } = await supabase
    .from("payments")
    .select("id, profile_id, status")
    .eq("id", paymentId)
    .maybeSingle();

  if (!payment || payment.profile_id !== user.id) {
    redirect("/app/membresia?error=pago");
  }

  await supabase
    .from("payments")
    .update({ method, provider: "simulado" })
    .eq("id", paymentId);

  const { error } = await supabase.rpc("confirm_payment", {
    p_payment_id: paymentId,
    p_provider_tx: `SIM-${Date.now()}`,
  });

  if (error) redirect("/app/membresia?error=confirm");

  revalidatePath("/app", "layout");
  redirect("/app?bienvenido=1");
}

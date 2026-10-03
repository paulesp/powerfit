"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { whopPlanFor } from "@/lib/whop";

/**
 * Inicia el proceso de pago de una membresía: crea la membresía (pending) +
 * el pago (pending) vía RPC y lleva a la pantalla de pago.
 */
export async function startMembershipCheckout(formData: FormData) {
  const planId = String(formData.get("plan_id") ?? "");
  const provider = whopPlanFor(planId) ? "whop" : process.env.PAYPHONE_TOKEN ? "payphone" : "simulado";
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  const { data: paymentId, error } = await supabase.rpc(
    "create_membership_checkout",
    { p_plan_id: planId, p_provider: provider },
  );

  if (error || !paymentId) {
    redirect("/app/membresia?error=create");
  }

  redirect(`/app/membresia/pago/${paymentId}`);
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

  const { error } = await supabase.rpc("confirm_payment", {
    p_payment_id: paymentId,
    p_provider_tx: `SIM-${Date.now()}`,
    p_method: ["card", "de_una", "paypal"].includes(method) ? method : "card",
  });

  if (error) redirect("/app/membresia?error=confirm");

  revalidatePath("/app", "layout");
  redirect("/app?bienvenido=1");
}

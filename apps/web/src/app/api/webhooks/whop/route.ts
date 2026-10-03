import type { NextRequest } from "next/server";
import { unwrapWebhook } from "@whop/sdk/helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { powerfitPlanFor } from "@/lib/whop";

export const dynamic = "force-dynamic";

type WhopPayment = {
  id: string;
  plan_id: string | null;
  metadata: Record<string, unknown> | null;
  payment_method_type?: string | null;
};
type WhopEvent = { type: string; data: WhopPayment };

const METHOD: Record<string, string> = { paypal: "paypal" };

/**
 * Whop avisa aquí cuando un pago se cobró. Es lo único que activa la membresía:
 * el navegador nunca confirma pagos. La firma se verifica con WHOP_WEBHOOK_SECRET.
 * Whop reintenta si respondemos con error, y confirm_payment es idempotente.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const key = process.env.WHOP_WEBHOOK_SECRET;
  if (!key) return new Response("webhook no configurado", { status: 503 });

  const payload = await request.text();
  let event: WhopEvent;
  try {
    event = unwrapWebhook<WhopEvent>(payload, { headers: Object.fromEntries(request.headers), key });
  } catch {
    return new Response("firma inválida", { status: 401 });
  }

  if (event.type !== "payment.succeeded") return new Response("ignorado", { status: 200 });

  const payment = event.data;
  const paymentId = typeof payment.metadata?.payment_id === "string" ? payment.metadata.payment_id : null;
  if (!paymentId) return new Response("sin payment_id", { status: 200 });

  const admin = createAdminClient();

  // El plan cobrado en Whop debe ser el mismo que el socio eligió.
  const { data: row } = await admin
    .from("payments")
    .select("id, status, reference_id, provider")
    .eq("id", paymentId)
    .maybeSingle();
  if (!row || row.provider !== "whop") return new Response("pago desconocido", { status: 200 });
  if (row.status === "paid") return new Response("ya confirmado", { status: 200 });

  const { data: membership } = await admin.from("memberships").select("plan_id").eq("id", row.reference_id).maybeSingle();
  if (!membership || powerfitPlanFor(payment.plan_id) !== membership.plan_id) {
    console.error("whop: el plan cobrado no coincide", { paymentId, whopPlan: payment.plan_id });
    return new Response("plan no coincide", { status: 200 });
  }

  const method = METHOD[payment.payment_method_type ?? ""] ?? "card";
  const { error } = await admin.rpc("confirm_payment", {
    p_payment_id: paymentId,
    p_provider_tx: payment.id,
    p_method: method,
  });
  if (error) {
    console.error("whop: confirm_payment falló", error.message);
    return new Response("error", { status: 500 }); // que Whop reintente
  }
  return new Response("OK", { status: 200 });
}

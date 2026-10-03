import type { NextRequest } from "next/server";
import { unwrapWebhook } from "@whop/sdk/helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { powerfitPlanFor } from "@/lib/whop";

export const dynamic = "force-dynamic";

type WhopPayment = {
  id: string;
  plan_id?: string | null;
  plan?: { id?: string | null } | null;
  membership_id?: string | null;
  membership?: { id?: string | null } | null;
  customer_email?: string | null;
  user?: { email?: string | null } | null;
  metadata?: Record<string, unknown> | null;
  payment_method_type?: string | null;
};
type WhopEvent = { type: string; data: WhopPayment };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const METHOD: Record<string, string> = { paypal: "paypal" };

/**
 * Whop avisa aquí cada vez que cobra: el primer pago y cada renovación mensual.
 * Es lo único que activa o extiende una membresía (el navegador nunca confirma
 * pagos). La firma se verifica con WHOP_WEBHOOK_SECRET. Si respondemos con error
 * Whop reintenta, y todo lo de abajo es idempotente (un cobro = una vez).
 */
export async function POST(request: NextRequest): Promise<Response> {
  const key = process.env.WHOP_WEBHOOK_SECRET;
  if (!key) return new Response("webhook no configurado", { status: 503 });

  const payload = await request.text();
  let event: WhopEvent;
  try {
    event = unwrapWebhook<WhopEvent>(payload, {
      headers: Object.fromEntries(request.headers),
      key,
    });
  } catch {
    return new Response("firma inválida", { status: 401 });
  }
  if (event.type !== "payment.succeeded")
    return new Response("ignorado", { status: 200 });

  const payment = event.data;
  const whopPlanId = payment.plan_id ?? payment.plan?.id ?? null;
  console.log("whop: payment.succeeded", {
    pay: payment.id,
    plan: whopPlanId,
    keys: Object.keys(payment).slice(0, 40),
  });
  const plan = powerfitPlanFor(whopPlanId);
  if (!plan) {
    console.error("whop: plan de Whop desconocido", { whopPlan: whopPlanId });
    return new Response("plan desconocido", { status: 200 });
  }
  const method = METHOD[payment.payment_method_type ?? ""] ?? "card";
  const whopMembership =
    payment.membership_id ?? payment.membership?.id ?? null;
  const metaPayment =
    typeof payment.metadata?.payment_id === "string"
      ? payment.metadata.payment_id
      : null;
  const metaProfile =
    typeof payment.metadata?.profile_id === "string" &&
    UUID.test(payment.metadata.profile_id)
      ? payment.metadata.profile_id
      : null;

  const admin = createAdminClient();

  // 1) Primer pago: viene del checkout de PowerFit (metadata.payment_id) y sigue pendiente.
  if (metaPayment && UUID.test(metaPayment)) {
    const { data: row } = await admin
      .from("payments")
      .select("id, status, reference_id, provider")
      .eq("id", metaPayment)
      .maybeSingle();
    if (row && row.provider === "whop" && row.status === "pending") {
      const { data: membership } = await admin
        .from("memberships")
        .select("plan_id")
        .eq("id", row.reference_id)
        .maybeSingle();
      if (!membership || membership.plan_id !== plan) {
        console.error("whop: el plan cobrado no coincide con el elegido", {
          metaPayment,
          plan,
        });
        return new Response("plan no coincide", { status: 200 });
      }
      const { error } = await admin.rpc("confirm_payment", {
        p_payment_id: metaPayment,
        p_provider_tx: payment.id,
        p_method: method,
      });
      console.log("whop: confirm_payment", {
        metaPayment,
        error: error?.message ?? null,
      });
      if (error) {
        console.error("whop: confirm_payment falló", error.message);
        return new Response("error", { status: 500 });
      }
      if (whopMembership) {
        // Para reconocer las renovaciones de esta suscripción.
        await admin
          .from("memberships")
          .update({ whop_membership_id: whopMembership })
          .eq("id", row.reference_id);
      }
      return new Response("OK", { status: 200 });
    }
  }

  // 2) Renovación (o primer cobro ya registrado): idempotente por id de pago de Whop.
  const { error } = await admin.rpc("whop_activate", {
    p_profile: metaProfile,
    p_email: payment.customer_email ?? payment.user?.email ?? null,
    p_whop_membership: whopMembership,
    p_plan: plan,
    p_tx: payment.id,
    p_method: method,
  });
  if (error) {
    console.error("whop: whop_activate falló", error.message);
    // Socio no identificable: reintentar no ayuda, se revisa a mano en el panel de Whop.
    return new Response("error", {
      status: /No se encontró/.test(error.message) ? 200 : 500,
    });
  }
  return new Response("OK", { status: 200 });
}

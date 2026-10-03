import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { formatUSD } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { whopPlanFor, siteUrl } from "@/lib/whop";
import { confirmSimulatedPayment } from "../../actions";
import { WaitForPayment, WhopCheckout } from "./whop-checkout";

export const metadata: Metadata = { title: "Pago" };

export default async function PagoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; promo?: string }>;
}) {
  const profile = await requireRole();
  const { id } = await params;
  const { status: returned, promo } = await searchParams;
  // Código de descuento de Whop (p. ej. para pruebas): /app/membresia/pago/<id>?promo=CODIGO
  const promoCode =
    promo && /^[A-Za-z0-9_-]{3,40}$/.test(promo) ? promo : undefined;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: payment } = await supabase
    .from("payments")
    .select("id, profile_id, amount_usd, status, provider, reference_id")
    .eq("id", id)
    .maybeSingle();

  if (!payment || payment.profile_id !== profile.id) notFound();

  const { data: membership } = await supabase
    .from("memberships")
    .select("plan_id, plans(name)")
    .eq("id", payment.reference_id)
    .maybeSingle();

  const planName =
    (membership?.plans as unknown as { name: string } | null)?.name ??
    "Membresía";

  // Acabas de pagar y ya está confirmado: a tu cuenta, con el aviso de bienvenida.
  if (payment.status === "paid" && returned === "succeeded")
    redirect("/app?bienvenido=1");

  if (payment.status === "paid") {
    return (
      <div className="max-w-md">
        <h1 className="display text-3xl">Pago confirmado</h1>
        <p className="mt-3 text-muted">Tu plan {planName} ya está activo.</p>
        <Link
          href="/app"
          className="pressable mt-6 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          Ir a mi cuenta
        </Link>
      </div>
    );
  }

  const usesPayphone = payment.provider === "payphone";
  const whopPlan =
    payment.provider === "whop" && membership?.plan_id
      ? whopPlanFor(membership.plan_id)
      : null;

  return (
    <div className="max-w-md">
      <h1 className="display text-3xl">Pagar membresía</h1>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <span className="text-muted">Plan {planName}</span>
          <span className="display text-2xl">
            {formatUSD(payment.amount_usd)}
          </span>
        </div>
        <p className="mt-2 text-xs text-muted">
          Acceso por 30 días · se renueva cada mes
        </p>
      </div>

      {whopPlan ? (
        returned === "succeeded" ? (
          <WaitForPayment />
        ) : (
          <>
            {returned === "failed" || returned === "canceled" ? (
              <p className="mt-6 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
                El pago no se completó. Puedes intentarlo de nuevo.
              </p>
            ) : null}
            <WhopCheckout
              whopPlan={whopPlan}
              paymentId={payment.id}
              profileId={profile.id}
              email={user?.email ?? null}
              promoCode={promoCode}
              returnUrl={`${siteUrl()}/app/membresia/pago/${payment.id}`}
            />
          </>
        )
      ) : usesPayphone ? (
        <div className="mt-6 rounded-xl border border-border bg-surface-2 p-4 text-sm text-muted">
          Integración con PayPhone pendiente de las credenciales del comercio
          (RUC del gimnasio). En cuanto estén, aquí aparece el botón de PayPhone
          con pago por tarjeta y De Una.
        </div>
      ) : (
        <form action={confirmSimulatedPayment} className="mt-6">
          <input type="hidden" name="payment_id" value={payment.id} />
          <p className="mb-3 text-sm font-medium">Método de pago</p>
          <div className="grid gap-2">
            {[
              { v: "card", l: "Tarjeta de crédito / débito" },
              { v: "de_una", l: "De Una" },
              { v: "paypal", l: "PayPal" },
            ].map((m, i) => (
              <label
                key={m.v}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm has-[:checked]:border-brand"
              >
                <input
                  type="radio"
                  name="method"
                  value={m.v}
                  defaultChecked={i === 0}
                  className="accent-brand"
                />
                {m.l}
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="pressable mt-5 w-full rounded-full bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
          >
            Pagar {formatUSD(payment.amount_usd)}
          </button>

          <p className="mt-3 text-xs text-muted">
            Modo de prueba: el pago se confirma al instante sin cobro real.
            Cuando conectemos PayPhone, este paso será el cobro de verdad.
          </p>
        </form>
      )}

      <Link
        href="/app/membresia"
        className="mt-6 inline-flex text-sm text-muted hover:text-foreground"
      >
        ← Volver
      </Link>
    </div>
  );
}

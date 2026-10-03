"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { WhopElements, Checkout, CheckoutElement } from "@whop/elements-react";
import { loadWhop } from "@whop/elements";

/**
 * Cobro con Whop (tarjeta, Apple Pay, Google Pay, PayPal). La membresía se activa
 * con el webhook; aquí solo mostramos el cobro y esperamos la confirmación.
 * El correo va fijo: es la pista para reconocer al socio en las renovaciones.
 */
export function WhopCheckout({
  whopPlan,
  paymentId,
  profileId,
  email,
  returnUrl,
  promoCode,
}: {
  whopPlan: string;
  paymentId: string;
  profileId: string;
  email: string | null;
  returnUrl: string;
  promoCode?: string;
}) {
  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface p-1.5 sm:p-4">
      <WhopElements
        elements={loadWhop()}
        locale="es"
        appearance={{ theme: { appearance: "dark", accentColor: "orange", grayColor: "sand" } }}
      >
        <Checkout key={promoCode ?? "sin-codigo"} plan={whopPlan} returnUrl={returnUrl} promoCode={promoCode} metadata={{ payment_id: paymentId, profile_id: profileId }}>
          <CheckoutElement buyerEmail={email ?? undefined} lockBuyerEmail={Boolean(email)} />
        </Checkout>
      </WhopElements>
    </div>
  );
}

/** Tras volver de Whop, el webhook puede tardar unos segundos: refresca hasta ver el pago. */
export function WaitForPayment() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(t);
  }, [router]);
  return (
    <div className="mt-6 rounded-xl border border-border bg-surface-2 p-4 text-sm text-muted">
      Confirmando tu pago… esto toma unos segundos.
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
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
    <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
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

/**
 * Campo de código promocional propio (el de Whop depende de un ajuste del plan).
 * El código se aplica al abrir el cobro, así que recarga la página con ?promo=CODIGO.
 */
export function PromoField({ current }: { current?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [code, setCode] = useState("");
  const valid = /^[A-Za-z0-9_-]{3,40}$/.test(code.trim());

  if (current) {
    return (
      <div className="mt-6 flex items-center justify-between rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm">
        <span>
          Código <span className="mono font-semibold">{current}</span> aplicado
        </span>
        <button type="button" onClick={() => router.push(pathname)} className="text-muted underline hover:text-foreground">
          Quitar
        </button>
      </div>
    );
  }
  return (
    <form
      className="mt-6 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) router.push(`${pathname}?promo=${encodeURIComponent(code.trim())}`);
      }}
    >
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="¿Tienes un código promocional?"
        autoCapitalize="characters"
        autoComplete="off"
        className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand"
      />
      <button
        type="submit"
        disabled={!valid}
        className="pressable rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-surface-2 disabled:opacity-40"
      >
        Aplicar
      </button>
    </form>
  );
}

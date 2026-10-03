"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { WhopElements, Checkout, CheckoutElement } from "@whop/elements-react";
import { loadWhop } from "@whop/elements";

/**
 * Cobro con Whop (tarjeta, Apple Pay, Google Pay, PayPal). La membresía se activa
 * con el webhook; aquí solo mostramos el cobro y esperamos la confirmación.
 * En pantallas angostas la cabecera del cobro de Whop (nombre del negocio + enlace del
 * código promocional) no cabe y el nombre se parte letra por letra; su estilo interno no
 * se puede cambiar, así que se le da el ancho de diseño que necesita (MIN_LAYOUT) y se
 * reduce con `zoom` para que quepa en la pantalla.
 * El correo va fijo: es la pista para reconocer al socio en las renovaciones.
 */
/** Ancho (px) que necesita la cabecera del cobro de Whop para no partirse. */
const MIN_LAYOUT = 400;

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
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () =>
      setZoom(Math.max(0.62, Math.min(1, el.offsetWidth / MIN_LAYOUT)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={box}
      className="mt-6 rounded-2xl border border-border bg-surface p-1.5 sm:p-4"
    >
      <div style={{ zoom }}>
        <WhopElements
          elements={loadWhop()}
          locale="es"
          appearance={{
            theme: {
              appearance: "dark",
              accentColor: "orange",
              grayColor: "sand",
            },
          }}
        >
          <Checkout
            key={promoCode ?? "sin-codigo"}
            plan={whopPlan}
            returnUrl={returnUrl}
            promoCode={promoCode}
            metadata={{ payment_id: paymentId, profile_id: profileId }}
          >
            <CheckoutElement
              buyerEmail={email ?? undefined}
              lockBuyerEmail={Boolean(email)}
            />
          </Checkout>
        </WhopElements>
      </div>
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

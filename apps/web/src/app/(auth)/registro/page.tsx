import Link from "next/link";
import type { Metadata } from "next";
import { findPlan, formatUSD } from "@powerfit/shared";
import { EmailAuthForm } from "@/app/(auth)/_components/email-auth-form";
import { OAuthButtons } from "@/app/(auth)/_components/oauth-buttons";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: planSlug } = await searchParams;
  const plan = planSlug ? findPlan(planSlug) : undefined;
  const next = plan ? `/app?plan=${plan.slug}` : "/app";

  return (
    <div>
      <h1 className="display text-3xl">Crea tu cuenta</h1>
      <p className="mt-2 text-sm text-muted">
        {plan
          ? `Vas a activar el plan ${plan.name} (${formatUSD(plan.price_usd)}/mes).`
          : "Regístrate para entrenar y reservar tus clases."}
      </p>

      <div className="mt-7">
        <OAuthButtons next={next} />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />o con tu correo
        <span className="h-px flex-1 bg-border" />
      </div>

      <EmailAuthForm mode="signup" next={next} plan={plan?.slug} />

      <p className="mt-6 text-sm text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/ingresar" className="font-medium text-brand hover:underline">
          Ingresa
        </Link>
      </p>
    </div>
  );
}

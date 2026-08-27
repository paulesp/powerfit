import Link from "next/link";
import type { Metadata } from "next";
import { EmailAuthForm } from "@/app/(auth)/_components/email-auth-form";
import { OAuthButtons } from "@/app/(auth)/_components/oauth-buttons";

export const metadata: Metadata = { title: "Ingresar" };

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next = "/app", error } = await searchParams;

  return (
    <div>
      <h1 className="display text-3xl">Ingresa a tu cuenta</h1>
      <p className="mt-2 text-sm text-muted">
        Tu membresía, tus clases y tu ticket de socio.
      </p>

      {error === "oauth" && (
        <p className="mt-4 text-sm text-danger">
          No se pudo completar el inicio de sesión. Intenta de nuevo.
        </p>
      )}

      <div className="mt-7">
        <OAuthButtons next={next} />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />o con tu correo
        <span className="h-px flex-1 bg-border" />
      </div>

      <EmailAuthForm mode="signin" next={next} />

      <p className="mt-6 text-sm text-muted">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="font-medium text-brand hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  );
}

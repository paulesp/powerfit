import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Intercambia el `code` de OAuth (Google/Apple) o de confirmación de correo
 * por una sesión, y redirige al destino.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";
  const redirectPath = next.startsWith("/") ? next : "/app";

  // En producción (Netlify) el origin de request.url puede ser interno;
  // preferimos la URL pública configurada.
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? origin;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${base}${redirectPath}`);
    }
  }

  return NextResponse.redirect(`${base}/ingresar?error=oauth`);
}

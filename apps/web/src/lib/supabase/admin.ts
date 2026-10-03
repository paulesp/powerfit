import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con la llave secreta (service_role). SOLO para código de servidor que
 * no corre como un usuario: webhooks de pagos. Nunca lo importes desde un
 * componente cliente.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Falta SUPABASE_SECRET_KEY");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

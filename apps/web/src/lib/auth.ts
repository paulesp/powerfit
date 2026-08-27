import { redirect } from "next/navigation";
import type { Role } from "@powerfit/shared";
import { ROLE_HOME } from "@powerfit/shared";
import { createClient } from "./supabase/server";

export type SessionProfile = {
  id: string;
  email: string | null;
  role: Role;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
};

/** Devuelve el usuario + su perfil, o null si no hay sesión. */
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, avatar_url, phone")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    role: (profile?.role as Role) ?? "client",
    full_name: profile?.full_name ?? (user.user_metadata?.full_name as string) ?? null,
    avatar_url: profile?.avatar_url ?? null,
    phone: profile?.phone ?? null,
  };
}

/**
 * Exige sesión y (opcionalmente) uno de los roles indicados.
 * Redirige a /ingresar si no hay sesión, o al home del rol si no tiene permiso.
 */
export async function requireRole(allowed?: Role[]): Promise<SessionProfile> {
  const profile = await getSessionProfile();
  if (!profile) redirect("/ingresar");
  if (allowed && !allowed.includes(profile.role)) {
    redirect(ROLE_HOME[profile.role]);
  }
  return profile;
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SCHEDULE } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, dayOfWeek, ecToIso, isDayKey, todayKey } from "@/lib/dates";

/** Vuelve a la página de origen con un mensaje (la base valida los permisos por RLS). */
function back(formData: FormData, kind: "msg" | "err", text: string): never {
  const raw = String(formData.get("back") ?? "/admin");
  const path = raw.startsWith("/admin") ? raw : "/admin";
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(text)}`);
}

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").trim());

export async function createSessionAction(formData: FormData) {
  await requireRole(["admin"]);
  const type = String(formData.get("class_type_id") ?? "");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const rawCap = String(formData.get("capacity") ?? "").trim();
  const room = String(formData.get("room") ?? "").trim() || null;

  if (!["ciclismo", "baloterapia"].includes(type)) back(formData, "err", "Elige el tipo de clase.");
  if (!isDayKey(date) || !/^\d{2}:\d{2}$/.test(time)) back(formData, "err", "Fecha u hora no válidas.");

  const supabase = await createClient();

  // Sin cupo escrito, se usa el predeterminado del tipo de clase.
  let capacity = Number(rawCap);
  if (!rawCap) {
    const { data: t } = await supabase
      .from("class_types")
      .select("default_capacity")
      .eq("id", type)
      .maybeSingle();
    capacity = t?.default_capacity ?? 16;
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)
    back(formData, "err", "El cupo debe estar entre 1 y 500.");

  const { error } = await supabase.from("class_sessions").insert({
    class_type_id: type,
    starts_at: ecToIso(date, time),
    capacity,
    room,
  });
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/clases");
  revalidatePath("/app/clases");
  back(formData, "msg", `Clase creada con ${capacity} puestos.`);
}

export async function updateSessionAction(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id") ?? "");
  const capacity = num(formData.get("capacity"));
  const room = String(formData.get("room") ?? "").trim() || null;
  if (!id) back(formData, "err", "Clase no válida.");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)
    back(formData, "err", "El cupo debe estar entre 1 y 500.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_sessions")
    .update({ capacity, room })
    .eq("id", id);
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/clases");
  revalidatePath("/staff");
  revalidatePath("/app/clases");
  back(formData, "msg", `Guardado: ${capacity} puestos.`);
}

export async function cancelSessionAction(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("id") ?? "");
  if (!id) back(formData, "err", "Clase no válida.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_sessions")
    .update({ status: "cancelled" })
    .eq("id", id);
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/clases");
  revalidatePath("/staff");
  revalidatePath("/app/clases");
  back(formData, "msg", "Clase cancelada. Se liberaron las reservas.");
}

/**
 * Define los puestos de cada tipo de clase. Se guarda como valor predeterminado
 * (lo usan las clases nuevas) y, si se marca, se aplica a las clases futuras.
 */
export async function saveCapacitiesAction(formData: FormData) {
  await requireRole(["admin"]);
  const caps: Record<string, number> = {
    ciclismo: num(formData.get("cap_ciclismo")),
    baloterapia: num(formData.get("cap_baloterapia")),
  };
  const applyFuture = formData.get("apply_future") === "on";
  for (const c of Object.values(caps))
    if (!Number.isInteger(c) || c < 1 || c > 500) back(formData, "err", "Los puestos deben estar entre 1 y 500.");

  const supabase = await createClient();
  const names: Record<string, string> = { ciclismo: "Ciclismo", baloterapia: "Baloterapia" };
  const parts: string[] = [];

  for (const [type, capacity] of Object.entries(caps)) {
    const { error: e1 } = await supabase
      .from("class_types")
      .update({ default_capacity: capacity })
      .eq("id", type);
    if (e1) back(formData, "err", e1.message);

    if (applyFuture) {
      const { data, error } = await supabase
        .from("class_sessions")
        .update({ capacity })
        .eq("class_type_id", type)
        .eq("status", "scheduled")
        .gt("starts_at", new Date().toISOString())
        .select("id");
      if (error)
        back(
          formData,
          "err",
          `${names[type]}: ${error.message}. El valor predeterminado sí se guardó; ajusta esa clase a mano.`,
        );
      parts.push(`${names[type]} ${capacity} (${data?.length ?? 0} clases)`);
    } else {
      parts.push(`${names[type]} ${capacity}`);
    }
  }

  revalidatePath("/admin/clases");
  revalidatePath("/staff");
  revalidatePath("/app/clases");
  back(formData, "msg", `Puestos guardados: ${parts.join(" · ")}.`);
}

/** Genera las clases de los próximos días según el horario base (lun–sáb). */
export async function generateSessionsAction(formData: FormData) {
  await requireRole(["admin"]);
  const days = num(formData.get("days"));
  if (![7, 14, 28, 42].includes(days)) back(formData, "err", "Elige cuántos días generar.");

  const supabase = await createClient();
  // Los puestos salen del valor predeterminado de cada tipo de clase.
  const { data: types } = await supabase.from("class_types").select("id, default_capacity");
  const caps: Record<string, number> = { ciclismo: 16, baloterapia: 12 };
  for (const t of types ?? []) caps[t.id] = t.default_capacity;
  const now = Date.now();
  const rows: { class_type_id: string; starts_at: string; capacity: number; room: string }[] = [];
  let k = todayKey();
  for (let i = 0; i < days; i++, k = addDays(k, 1)) {
    if (dayOfWeek(k) === 0) continue; // sin domingos
    for (const c of SCHEDULE.classes) {
      for (const t of c.times) {
        const iso = ecToIso(k, t);
        if (new Date(iso).getTime() <= now) continue;
        rows.push({
          class_type_id: c.kind,
          starts_at: iso,
          capacity: caps[c.kind],
          room: c.kind === "ciclismo" ? "Sala de spinning" : "Sala funcional",
        });
      }
    }
  }

  const { data: existing } = await supabase
    .from("class_sessions")
    .select("class_type_id, starts_at")
    .gte("starts_at", new Date().toISOString());
  const have = new Set((existing ?? []).map((e) => `${e.class_type_id}|${new Date(e.starts_at).toISOString()}`));
  const fresh = rows.filter((r) => !have.has(`${r.class_type_id}|${r.starts_at}`));

  if (fresh.length) {
    const { error } = await supabase.from("class_sessions").insert(fresh);
    if (error) back(formData, "err", error.message);
  }

  revalidatePath("/admin/clases");
  revalidatePath("/app/clases");
  back(formData, "msg", fresh.length ? `Se crearon ${fresh.length} clases nuevas.` : "Ya existían todas esas clases.");
}

export async function setRoleAction(formData: FormData) {
  const me = await requireRole(["admin"]);
  const id = String(formData.get("profile_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!["client", "employee", "admin"].includes(role)) back(formData, "err", "Rol no válido.");
  if (id === me.id) back(formData, "err", "No puedes cambiar tu propio rol.");

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/socios");
  back(formData, "msg", "Rol actualizado.");
}

export async function activateMembershipAction(formData: FormData) {
  await requireRole(["admin"]);
  const id = String(formData.get("profile_id") ?? "");
  const plan = String(formData.get("plan_id") ?? "");
  const method = String(formData.get("method") ?? "cash");

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_activate_membership", {
    p_profile: id,
    p_plan: plan,
    p_method: method,
  });
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/socios");
  revalidatePath("/admin");
  back(formData, "msg", "Membresía activada por 30 días.");
}

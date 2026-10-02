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
  const capacity = num(formData.get("capacity"));
  const room = String(formData.get("room") ?? "").trim() || null;

  if (!["ciclismo", "baloterapia"].includes(type)) back(formData, "err", "Elige el tipo de clase.");
  if (!isDayKey(date) || !/^\d{2}:\d{2}$/.test(time)) back(formData, "err", "Fecha u hora no válidas.");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)
    back(formData, "err", "El cupo debe estar entre 1 y 500.");

  const supabase = await createClient();
  const { error } = await supabase.from("class_sessions").insert({
    class_type_id: type,
    starts_at: ecToIso(date, time),
    capacity,
    room,
  });
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/clases");
  back(formData, "msg", "Clase creada.");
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

/** Cambia el cupo de TODAS las clases futuras de un tipo (p. ej. ciclismo a 70). */
export async function bulkCapacityAction(formData: FormData) {
  await requireRole(["admin"]);
  const type = String(formData.get("class_type_id") ?? "");
  const capacity = num(formData.get("capacity"));
  if (!["ciclismo", "baloterapia"].includes(type)) back(formData, "err", "Elige el tipo de clase.");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)
    back(formData, "err", "El cupo debe estar entre 1 y 500.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_sessions")
    .update({ capacity })
    .eq("class_type_id", type)
    .eq("status", "scheduled")
    .gt("starts_at", new Date().toISOString())
    .select("id");
  if (error) back(formData, "err", error.message);

  revalidatePath("/admin/clases");
  revalidatePath("/staff");
  revalidatePath("/app/clases");
  back(formData, "msg", `Cupo actualizado a ${capacity} en ${data?.length ?? 0} clases futuras.`);
}

/** Genera las clases de los próximos días según el horario base (lun–sáb). */
export async function generateSessionsAction(formData: FormData) {
  await requireRole(["admin"]);
  const days = num(formData.get("days"));
  const capCic = num(formData.get("cap_ciclismo"));
  const capBal = num(formData.get("cap_baloterapia"));
  if (![7, 14, 28, 42].includes(days)) back(formData, "err", "Elige cuántos días generar.");
  for (const c of [capCic, capBal])
    if (!Number.isInteger(c) || c < 1 || c > 500) back(formData, "err", "Cupos no válidos.");

  const caps: Record<string, number> = { ciclismo: capCic, baloterapia: capBal };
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

  const supabase = await createClient();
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

import type { Metadata } from "next";
import { formatUSD } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyMembership } from "@/lib/data";
import { cn } from "@/lib/cn";
import { startMembershipCheckout } from "./actions";

export const metadata: Metadata = { title: "Membresía" };

type PlanRow = {
  id: string;
  name: string;
  description: string | null;
  price_usd: number;
  benefits: string[];
  sort_order: number;
};

export default async function MembresiaPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; error?: string }>;
}) {
  await requireRole();
  const { plan: preselect, error } = await searchParams;

  const supabase = await createClient();
  const [{ data: plans }, membership] = await Promise.all([
    supabase
      .from("plans")
      .select("id, name, description, price_usd, benefits, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    getMyMembership(),
  ]);

  const active = membership?.status === "active";

  return (
    <div>
      <h1 className="display text-3xl">Membresía</h1>

      {error && (
        <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          No se pudo iniciar el proceso. Intenta de nuevo.
        </p>
      )}

      {active && membership?.plans && (
        <div className="mt-6 rounded-2xl border border-success/40 bg-success/10 p-6">
          <p className="text-sm text-success">Membresía activa</p>
          <p className="mt-1 text-lg font-semibold">
            Plan {membership.plans.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            Vence el{" "}
            {membership.ends_at
              ? new Date(membership.ends_at).toLocaleDateString("es-EC", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "—"}
          </p>
        </div>
      )}

      <p className="mt-6 text-muted">
        {active
          ? "Puedes renovar o cambiar de plan cuando quieras."
          : "Elige un plan para activar tu acceso al gimnasio y a las clases."}
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {(plans as PlanRow[] | null)?.map((plan) => (
          <form
            key={plan.id}
            action={startMembershipCheckout}
            className={cn(
              "flex flex-col rounded-2xl border p-6",
              preselect === plan.id
                ? "border-brand bg-brand/10"
                : "border-border bg-surface",
            )}
          >
            <h2 className="text-lg font-bold">{plan.name}</h2>
            <p className="mt-1 text-sm text-muted">{plan.description}</p>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="display text-3xl">
                {formatUSD(plan.price_usd)}
              </span>
              <span className="text-sm text-muted">/ mes</span>
            </div>
            <ul className="mt-4 flex-1 space-y-2 text-sm text-foreground/90">
              {plan.benefits.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-brand">·</span>
                  {b}
                </li>
              ))}
            </ul>
            <input type="hidden" name="plan_id" value={plan.id} />
            <button
              type="submit"
              className="pressable mt-6 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
            >
              {active ? `Cambiar a ${plan.name}` : `Elegir ${plan.name}`}
            </button>
          </form>
        ))}
      </div>

      {!plans && (
        <p className="mt-6 text-sm text-muted">
          (Aún no aparecen los planes: falta correr <code>supabase/setup.sql</code>{" "}
          en Supabase.)
        </p>
      )}
    </div>
  );
}

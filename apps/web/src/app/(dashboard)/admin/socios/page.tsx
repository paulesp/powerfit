import Link from "next/link";
import type { Metadata } from "next";
import { PLANS, formatDateEC, formatUSD } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { getMembers } from "@/lib/data";
import { cn } from "@/lib/cn";
import { Flash } from "../../_components/flash";
import { MembershipBadge, PageHead } from "../../_components/ui";
import { activateMembershipAction, setRoleAction } from "../actions";

export const metadata: Metadata = { title: "Socios y roles" };

const FILTERS = [
  { v: "", l: "Todos" },
  { v: "active", l: "Con membresía" },
  { v: "expired", l: "Vencidos" },
  { v: "none", l: "Sin plan" },
];
const ROLES = [
  { v: "client", l: "Socio" },
  { v: "employee", l: "Empleado" },
  { v: "admin", l: "Administrador" },
];

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; msg?: string; err?: string }>;
}) {
  const me = await requireRole(["admin"]);
  const { q = "", estado = "", msg, err } = await searchParams;

  const all = await getMembers(q);
  const members = estado ? all.filter((m) => m.membership_state === estado) : all;
  const back = `/admin/socios${q || estado ? `?${new URLSearchParams({ ...(q && { q }), ...(estado && { estado }) })}` : ""}`;

  return (
    <div>
      <PageHead
        title="Socios y roles"
        sub="Activa planes en recepción (efectivo o transferencia) y define quién es empleado o administrador."
      />
      <Flash msg={msg} err={err} />

      <form className="mt-6 flex flex-wrap gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Nombre o correo…"
          className="w-full max-w-xs rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted focus:border-brand"
        />
        {estado && <input type="hidden" name="estado" value={estado} />}
        <button className="btn-primary !px-5 !py-2.5 text-sm" type="submit">
          Buscar
        </button>
      </form>

      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <Link
            key={f.v}
            href={`/admin/socios?${new URLSearchParams({ ...(q && { q }), ...(f.v && { estado: f.v }) })}`}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              estado === f.v
                ? "border-brand bg-brand text-[#0a0a0a]"
                : "border-border text-muted [@media(hover:hover)]:hover:text-foreground",
            )}
          >
            {f.l}
          </Link>
        ))}
      </nav>

      <p className="mono mt-4 text-[11px] text-muted">{members.length} personas</p>

      <ul className="mt-3 grid gap-3 xl:grid-cols-2">
        {members.map((m) => (
          <li key={m.id} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{m.full_name ?? "Sin nombre"}</p>
                <p className="truncate text-xs text-muted">{m.email}</p>
                <p className="text-xs text-muted">{m.phone ?? "Sin teléfono"}</p>
              </div>
              <MembershipBadge state={m.membership_state} plan={m.plan_name} />
            </div>
            {m.membership_ends_at && (
              <p className="mono mt-2 text-[11px] text-muted">
                {m.membership_state === "active" ? "vence" : "venció"} el {formatDateEC(m.membership_ends_at)}
              </p>
            )}

            <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
              <form action={activateMembershipAction} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="profile_id" value={m.id} />
                <input type="hidden" name="back" value={back} />
                <select
                  name="plan_id"
                  aria-label="Plan"
                  className="rounded-lg border border-border bg-[#0d0d0d] px-2.5 py-1.5 text-xs"
                  defaultValue="basica"
                >
                  {PLANS.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name} · {formatUSD(p.price_usd)}
                    </option>
                  ))}
                </select>
                <select
                  name="method"
                  aria-label="Método de pago"
                  className="rounded-lg border border-border bg-[#0d0d0d] px-2.5 py-1.5 text-xs"
                >
                  <option value="cash">Efectivo</option>
                  <option value="transfer">Transferencia</option>
                </select>
                <button className="btn-primary !px-3.5 !py-1.5 text-xs" type="submit">
                  Activar plan
                </button>
              </form>

              <form action={setRoleAction} className="flex flex-wrap items-center gap-2 sm:justify-end">
                <input type="hidden" name="profile_id" value={m.id} />
                <input type="hidden" name="back" value={back} />
                <select
                  name="role"
                  aria-label="Rol"
                  defaultValue={m.role}
                  disabled={m.id === me.id}
                  className="rounded-lg border border-border bg-[#0d0d0d] px-2.5 py-1.5 text-xs disabled:opacity-50"
                >
                  {ROLES.map((r) => (
                    <option key={r.v} value={r.v}>
                      {r.l}
                    </option>
                  ))}
                </select>
                <button
                  className="btn-ghost !px-3.5 !py-1.5 text-xs disabled:opacity-40"
                  type="submit"
                  disabled={m.id === me.id}
                >
                  {m.id === me.id ? "Tú" : "Guardar rol"}
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

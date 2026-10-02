import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getMembers } from "@/lib/data";
import { formatDateEC } from "@powerfit/shared";
import { MembershipBadge, PageHead } from "../../_components/ui";

export const metadata: Metadata = { title: "Socios" };

export default async function StaffMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole(["employee", "admin"]);
  const { q } = await searchParams;
  const members = await getMembers(q);

  return (
    <div>
      <PageHead
        title="Socios"
        sub="Busca por nombre o correo para ver si tienen la membresía activa."
      />

      <form className="mt-6 flex gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Nombre o correo…"
          className="w-full max-w-sm rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted focus:border-brand"
        />
        <button className="btn-primary !px-5 !py-2.5 text-sm" type="submit">
          Buscar
        </button>
      </form>

      <p className="mono mt-4 text-[11px] text-muted">{members.length} resultados</p>
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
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
              <p className="mono mt-3 text-[11px] text-muted">
                {m.membership_state === "active" ? "vence" : "venció"} el{" "}
                {formatDateEC(m.membership_ends_at)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

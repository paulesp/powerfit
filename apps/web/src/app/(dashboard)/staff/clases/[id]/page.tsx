import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getRoster, getSessionById } from "@/lib/data";
import { ecDateKey, fmtTime, longDay } from "@/lib/dates";
import { Badge, OccupancyBar, Stat } from "../../../_components/ui";
import { RosterBoard } from "./_components/roster-board";

export const metadata: Metadata = { title: "Clase" };

export default async function StaffClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["employee", "admin"]);
  const { id } = await params;

  const session = await getSessionById(id);
  if (!session) notFound();
  const roster = await getRoster(id);

  const taken = roster.length;
  const free = Math.max(0, session.capacity - taken);
  const attended = roster.filter((r) => r.status === "attended").length;
  const noShow = roster.filter((r) => r.status === "no_show").length;
  const withoutPlan = roster.filter((r) => r.membership_state !== "active").length;
  const dayKey = ecDateKey(session.starts_at);

  return (
    <div>
      <Link
        href={`/staff?fecha=${dayKey}`}
        className="text-sm text-muted transition-colors hover:text-foreground"
      >
        ← Agenda del día
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mono text-[11px] text-muted first-letter:uppercase">{longDay(dayKey)}</p>
          <h1 className="display mt-1 text-3xl">
            {session.class_name} · <span className="mono">{fmtTime(session.starts_at)}</span>
          </h1>
          {session.room && <p className="mt-1 text-sm text-muted">{session.room}</p>}
        </div>
        {session.status === "cancelled" && <Badge tone="danger">Clase cancelada</Badge>}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="puestos" value={session.capacity} />
        <Stat label="ocupados" value={taken} tone="brand" />
        <Stat label="libres" value={free} tone="success" />
        <Stat label="asistieron" value={attended} />
        <Stat label="no vinieron" value={noShow} tone={noShow ? "danger" : "default"} />
      </div>
      <OccupancyBar taken={taken} capacity={session.capacity} className="mt-4" />

      {withoutPlan > 0 && (
        <p className="mt-4 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          {withoutPlan} {withoutPlan === 1 ? "persona tiene" : "personas tienen"} la membresía
          vencida o sin plan vigente. Revísalo antes de dejarles entrar.
        </p>
      )}

      <RosterBoard sessionId={id} capacity={session.capacity} roster={roster} />
    </div>
  );
}

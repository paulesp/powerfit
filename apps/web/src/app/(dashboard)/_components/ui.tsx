import { cn } from "@/lib/cn";

/** Encabezado de página del área privada. */
export function PageHead({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-3xl">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({
  label,
  value,
  note,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  tone?: "default" | "brand" | "success" | "danger";
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="mono text-[11px] text-muted">{label}</p>
      <p
        className={cn(
          "display mt-2 text-3xl tabular-nums",
          tone === "brand" && "text-brand",
          tone === "success" && "text-success",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

const BADGE = {
  success: "bg-success/15 text-success",
  danger: "bg-danger/15 text-danger",
  warning: "bg-warning/15 text-warning",
  brand: "bg-brand/15 text-brand",
  muted: "bg-white/[0.07] text-muted",
} as const;

export function Badge({
  tone = "muted",
  children,
}: {
  tone?: keyof typeof BADGE;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        BADGE[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Barra de ocupación: ocupados vs. libres. */
export function OccupancyBar({
  taken,
  capacity,
  className,
}: {
  taken: number;
  capacity: number;
  className?: string;
}) {
  const pct = capacity ? Math.min(100, Math.round((taken / capacity) * 100)) : 0;
  const free = Math.max(0, capacity - taken);
  const tone =
    free === 0 ? "from-danger to-danger" : pct >= 80 ? "from-warning to-warning" : "from-brand to-[#ffb27a]";
  return (
    <div className={className}>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={cn("h-full rounded-full bg-gradient-to-r transition-[width] duration-500", tone)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Texto de disponibilidad con color según cuántos puestos quedan. */
export function availabilityTone(free: number, capacity: number) {
  if (free === 0) return { label: "Agotada", tone: "danger" as const };
  if (free / capacity <= 0.2) return { label: `Últimos ${free}`, tone: "warning" as const };
  return { label: `${free} libres`, tone: "success" as const };
}

/** Estado de la membresía de un socio. */
export function MembershipBadge({
  state,
  plan,
}: {
  state: "active" | "expired" | "none";
  plan?: string | null;
}) {
  if (state === "active")
    return <Badge tone="success">Membresía activa{plan ? ` · ${plan}` : ""}</Badge>;
  if (state === "expired")
    return <Badge tone="danger">Membresía vencida{plan ? ` · ${plan}` : ""}</Badge>;
  return <Badge tone="muted">Sin membresía</Badge>;
}

export function initials(name: string | null | undefined, fallback = "?") {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return fallback;
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
}

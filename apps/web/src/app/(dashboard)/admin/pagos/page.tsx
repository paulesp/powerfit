import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatUSD } from "@powerfit/shared";
import { cn } from "@/lib/cn";
import { Badge, PageHead, Stat } from "../../_components/ui";

export const metadata: Metadata = { title: "Pagos" };

const METHOD: Record<string, string> = {
  card: "Tarjeta",
  de_una: "De Una",
  paypal: "PayPal",
  cash: "Efectivo",
  transfer: "Transferencia",
  simulado: "Prueba",
};
const FILTERS = [
  { v: "", l: "Todos" },
  { v: "paid", l: "Pagados" },
  { v: "pending", l: "Pendientes" },
  { v: "failed", l: "Fallidos" },
];

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  await requireRole(["admin"]);
  const { estado = "" } = await searchParams;
  const supabase = await createClient();

  let q = supabase
    .from("payments")
    .select("id, amount_usd, method, provider, status, created_at, paid_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (["paid", "pending", "failed", "refunded"].includes(estado)) q = q.eq("status", estado);
  const { data } = await q;

  const rows = (data ?? []) as unknown as {
    id: string;
    amount_usd: number;
    method: string | null;
    provider: string;
    status: string;
    created_at: string;
    paid_at: string | null;
    profiles: { full_name: string | null } | null;
  }[];
  const total = rows.filter((r) => r.status === "paid").reduce((n, r) => n + Number(r.amount_usd), 0);

  return (
    <div>
      <PageHead title="Pagos" sub="Todos los cobros de membresías: en línea y en recepción." />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="movimientos" value={rows.length} />
        <Stat label="cobrado (lista actual)" value={formatUSD(total)} tone="success" />
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <Link
            key={f.v}
            href={f.v ? `/admin/pagos?estado=${f.v}` : "/admin/pagos"}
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

      <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {rows.length === 0 && <li className="p-6 text-sm text-muted">No hay pagos con ese filtro.</li>}
        {rows.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{p.profiles?.full_name ?? "Sin nombre"}</p>
              <p className="mono text-[11px] text-muted">
                {new Date(p.created_at).toLocaleString("es-EC", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "America/Guayaquil",
                })}{" "}
                · {p.method ? (METHOD[p.method] ?? p.method) : "sin método"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold">{formatUSD(Number(p.amount_usd))}</span>
              <Badge tone={p.status === "paid" ? "success" : p.status === "pending" ? "warning" : "danger"}>
                {p.status === "paid" ? "Pagado" : p.status === "pending" ? "Pendiente" : p.status === "failed" ? "Fallido" : "Reembolsado"}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

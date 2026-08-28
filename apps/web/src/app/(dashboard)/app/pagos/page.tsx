import type { Metadata } from "next";
import { formatUSD } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { getMyPayments } from "@/lib/data";

export const metadata: Metadata = { title: "Pagos" };

const STATUS: Record<string, { label: string; cls: string }> = {
  paid: { label: "Pagado", cls: "bg-success/15 text-success" },
  pending: { label: "Pendiente", cls: "bg-warning/15 text-warning" },
  failed: { label: "Fallido", cls: "bg-danger/15 text-danger" },
  refunded: { label: "Reembolsado", cls: "bg-surface-2 text-muted" },
};

const METHOD: Record<string, string> = {
  card: "Tarjeta",
  de_una: "De Una",
  paypal: "PayPal",
  cash: "Efectivo",
  simulado: "Prueba",
};

export default async function PagosPage() {
  await requireRole();
  const payments = await getMyPayments();

  return (
    <div>
      <h1 className="display text-3xl">Pagos</h1>
      <p className="mt-2 text-muted">Historial de tus membresías y clases.</p>

      {payments.length === 0 ? (
        <p className="mt-8 text-sm text-muted">Todavía no tienes pagos.</p>
      ) : (
        <ul className="mt-8 divide-y divide-border overflow-hidden rounded-xl border border-border">
          {payments.map((p) => {
            const st = STATUS[p.status] ?? STATUS.pending;
            return (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 bg-surface px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">
                    {p.concept === "membership" ? "Membresía" : "Clases"}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(p.created_at).toLocaleDateString("es-EC", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "America/Guayaquil",
                    })}
                    {p.method ? ` · ${METHOD[p.method] ?? p.method}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">
                    {formatUSD(p.amount_usd)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

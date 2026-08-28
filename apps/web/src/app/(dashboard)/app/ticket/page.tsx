import Link from "next/link";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { BUSINESS } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { getMyMembership } from "@/lib/data";

export const metadata: Metadata = { title: "Mi ticket de socio" };

export default async function TicketPage() {
  const profile = await requireRole();
  const membership = await getMyMembership();
  const active = membership?.status === "active";

  const memberNo = profile.id.replace(/-/g, "").slice(0, 8).toUpperCase();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.URL ??
    "http://localhost:3000";
  const qrPayload = active
    ? `${siteUrl}/staff/verificar?m=${membership!.id}`
    : `${siteUrl}/app`;

  const qrSvg = await QRCode.toString(qrPayload, {
    type: "svg",
    margin: 1,
    color: { dark: "#0a0a0a", light: "#ffffff" },
  });

  return (
    <div className="max-w-sm">
      <h1 className="display text-3xl">Mi ticket de socio</h1>
      <p className="mt-2 text-sm text-muted">
        Muéstralo en recepción para ingresar y en tus clases.
      </p>

      <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-surface-2 to-surface">
        <div className="flex items-center justify-between bg-brand px-6 py-4 text-brand-foreground">
          <span className="font-extrabold tracking-tight">
            POWER<span className="text-background">FIT</span>
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide">
            {active ? "Socio activo" : "Sin membresía"}
          </span>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs uppercase tracking-wide text-muted">Socio</p>
          <p className="text-lg font-semibold">
            {profile.full_name ?? profile.email}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">N.º</p>
              <p className="font-mono">{memberNo}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">Plan</p>
              <p>{active ? membership!.plans?.name : "—"}</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs uppercase tracking-wide text-muted">
                Vigencia
              </p>
              <p>
                {active && membership!.ends_at
                  ? `Hasta ${new Date(membership!.ends_at).toLocaleDateString(
                      "es-EC",
                      { day: "numeric", month: "long", year: "numeric" },
                    )}`
                  : "Sin membresía activa"}
              </p>
            </div>
          </div>
        </div>

        {/* Perforación */}
        <div className="relative border-t border-dashed border-border">
          <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-background" />
          <div className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-background" />
        </div>

        <div className="flex flex-col items-center gap-3 px-6 py-6">
          <div
            className="h-44 w-44 rounded-xl bg-white p-2 [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="text-center text-xs text-muted">
            {active
              ? "Código de verificación · válido solo con membresía vigente"
              : "Activa tu membresía para generar tu código"}
          </p>
        </div>
      </div>

      {!active && (
        <Link
          href="/app/membresia"
          className="pressable mt-6 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          Activar membresía
        </Link>
      )}

      <p className="mt-6 text-xs text-muted">{BUSINESS.address}</p>
    </div>
  );
}

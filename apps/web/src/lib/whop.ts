/**
 * Whop: cada plan de PowerFit se vende con un plan de Whop ("plan_xxx").
 * Los ids se guardan en variables de entorno, una por plan:
 *   WHOP_PLAN_ESTUDIANTES, WHOP_PLAN_BASICA, WHOP_PLAN_PREMIUM
 */
export function whopPlanFor(planId: string): string | null {
  const v = process.env[`WHOP_PLAN_${planId.toUpperCase()}`];
  return v && v.startsWith("plan_") ? v : null;
}

/** ¿Cuál plan de PowerFit corresponde a este plan de Whop? */
export function powerfitPlanFor(whopPlanId: string | null | undefined): string | null {
  if (!whopPlanId) return null;
  for (const id of ["estudiantes", "basica", "premium"]) {
    if (whopPlanFor(id) === whopPlanId) return id;
  }
  return null;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? "http://localhost:3000").replace(/\/$/, "");
}

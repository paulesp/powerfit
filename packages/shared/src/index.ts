export * from "./types";
import type { Plan, Role, ClassKind } from "./types";

/** Datos fijos del negocio. */
export const BUSINESS = {
  name: "PowerFit",
  tagline: "Elite Performance Club",
  address: "Cristóbal Colón y 15 de Octubre, Santa Rosa, El Oro, Ecuador",
  city: "Santa Rosa",
  country: "Ecuador",
  currency: "USD",
  instagram: "https://www.instagram.com/powerfitstarosa/",
  instagramHandle: "@powerfitstarosa",
  // Coordenadas aproximadas de Santa Rosa; ajustar al pin exacto del local.
  coordinates: { lat: -3.4525, lng: -79.9617 },
} as const;

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  employee: "/staff",
  client: "/app",
};

export const CLASS_KINDS: readonly ClassKind[] = ["ciclismo", "baloterapia"];

/**
 * Planes de membresía. Al pagar cualquiera, el socio obtiene acceso al
 * gimnasio y puede reservar clases de ciclismo y baloterapia (lun–sáb).
 * Estos valores son la fuente de verdad hasta que se administren desde Supabase.
 */
export const PLANS: readonly (Plan & { slug: string; highlight?: boolean })[] = [
  {
    id: "plan-estudiantes",
    slug: "estudiantes",
    name: "Estudiantes",
    description: "Para estudiantes con carné vigente.",
    price_usd: 18.0,
    duration_days: 30,
    benefits: [
      "Acceso completo al gimnasio",
      "Clases de ciclismo y baloterapia incluidas",
      "Reserva en línea de clases (lun–sáb)",
      "Requiere carné estudiantil vigente",
    ],
    is_active: true,
  },
  {
    id: "plan-basica",
    slug: "basica",
    name: "Básica",
    description: "El plan mensual para entrenar sin límites.",
    price_usd: 29.99,
    duration_days: 30,
    benefits: [
      "Acceso completo al gimnasio",
      "Clases de ciclismo y baloterapia incluidas",
      "Reserva en línea de clases (lun–sáb)",
      "Ticket virtual de socio",
    ],
    is_active: true,
  },
  {
    id: "plan-premium",
    slug: "premium",
    name: "Premium",
    description: "Todo lo de Básica, con prioridad y extras.",
    price_usd: 35.99,
    duration_days: 30,
    highlight: true,
    benefits: [
      "Acceso completo al gimnasio",
      "Clases de ciclismo y baloterapia incluidas",
      "Reserva prioritaria de clases (cupos preferentes)",
      "Ticket virtual de socio",
      "Invitado 1 vez al mes",
      "Evaluación física mensual",
    ],
    is_active: true,
  },
];

/**
 * Horario semanal base de clases (lun–sáb). Misma pauta que el seed de
 * supabase/migrations/0002; sirve para mostrarlo en la portada.
 */
export const SCHEDULE = {
  days: "lun–sáb",
  classes: [
    {
      kind: "ciclismo" as const,
      name: "Ciclismo indoor",
      times: ["06:00", "18:00", "19:00"],
      capacity: 16,
      minutes: 45,
      desc: "Sesión sobre bicicleta estática, con música y ritmo guiado. Alta quema, bajo impacto.",
    },
    {
      kind: "baloterapia" as const,
      name: "Baloterapia",
      times: ["07:00", "17:00"],
      capacity: 12,
      minutes: 45,
      desc: "Entrenamiento funcional con balón medicinal: core, fuerza y coordinación en circuito.",
    },
  ],
} as const;

export function findPlan(slug: string) {
  return PLANS.find((p) => p.slug === slug);
}

export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

/** Zona horaria del negocio (Ecuador, sin horario de verano). */
export const TIMEZONE = "America/Guayaquil";

/** Fecha larga en español de Ecuador, p. ej. "26 de septiembre de 2026". */
export function formatDateEC(value: string | Date): string {
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

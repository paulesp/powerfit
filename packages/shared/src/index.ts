export * from "./types.js";

/** Datos fijos del negocio. */
export const BUSINESS = {
  name: "PowerFit",
  tagline: "Elite Performance Club",
  address: "Cristóbal Colón y 15 de Octubre, Santa Rosa, El Oro, Ecuador",
  city: "Santa Rosa",
  country: "Ecuador",
  currency: "USD",
  // Coordenadas aproximadas de Santa Rosa; ajustar al pin exacto del local.
  coordinates: { lat: -3.4525, lng: -79.9617 },
} as const;

export const ROLE_HOME: Record<import("./types.js").Role, string> = {
  admin: "/admin",
  employee: "/staff",
  client: "/app",
};

export const CLASS_KINDS = ["ciclismo", "baloterapia"] as const;

import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { RolePreview } from "./_components/role-preview";

export const metadata: Metadata = { title: "Vistas de usuario" };

export default async function VistasPage() {
  await requireRole(["admin"]);

  return (
    <div>
      <h1 className="display text-3xl">Vistas de usuario</h1>
      <p className="mt-2 max-w-xl text-muted">
        Así se ve la aplicación para cada tipo de cuenta. Es una vista previa con
        datos de ejemplo; no modifica nada.
      </p>

      <div className="mt-8">
        <RolePreview />
      </div>

      <p className="mt-8 text-xs text-muted">
        Para entrar de verdad como empleado, usa “Vista empleado” en el menú. Para
        ver la cuenta real de un socio concreto, más adelante añadiremos la
        búsqueda de socios en “Socios y roles”.
      </p>
    </div>
  );
}

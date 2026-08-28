import Link from "next/link";
import { BUSINESS } from "@powerfit/shared";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:grid-cols-3 sm:px-8">
        <div>
          <span className="text-lg font-extrabold tracking-tight">
            POWER<span className="text-brand">FIT</span>
          </span>
          <p className="mt-3 max-w-xs text-sm text-muted">{BUSINESS.tagline}</p>
          <p className="mt-2 text-sm text-muted">{BUSINESS.address}</p>
        </div>

        <div className="text-sm">
          <p className="font-semibold">Navegación</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/#clases" className="hover:text-foreground">Clases</Link></li>
            <li><Link href="/#membresias" className="hover:text-foreground">Membresías</Link></li>
            <li><Link href="/#ubicacion" className="hover:text-foreground">Ubicación</Link></li>
          </ul>
        </div>

        <div className="text-sm">
          <p className="font-semibold">Cuenta</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/ingresar" className="hover:text-foreground">Ingresar</Link></li>
            <li><Link href="/registro" className="hover:text-foreground">Crear cuenta</Link></li>
            <li>
              <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                {BUSINESS.instagramHandle}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 border-t border-border/60 py-6 text-center text-xs text-muted sm:flex-row sm:justify-center sm:gap-4">
        <span>© {new Date().getFullYear()} PowerFit · Santa Rosa, El Oro, Ecuador</span>
        <span className="hidden sm:inline">·</span>
        <Link href="/privacidad" className="hover:text-foreground">
          Política de privacidad
        </Link>
        <Link href="/terminos" className="hover:text-foreground">
          Términos y condiciones
        </Link>
      </div>
    </footer>
  );
}

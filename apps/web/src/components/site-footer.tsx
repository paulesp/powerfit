import Link from "next/link";
import { BUSINESS } from "@powerfit/shared";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/[0.07] bg-[#070707]/70 backdrop-blur-xl">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-3 sm:px-8">
        <div>
          <div className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-[11px] font-black italic tracking-[-0.08em] text-[#0a0a0a]">
              PF
            </span>
            <span>
              POWER<span className="text-brand">FIT</span>
            </span>
          </div>
          <p className="mono mt-4 text-[11.5px] text-muted">{BUSINESS.tagline}</p>
          <p className="mt-2 max-w-xs text-sm text-muted">{BUSINESS.address}</p>
        </div>

        <div className="text-sm">
          <p className="mono text-[11.5px] text-muted/70">navegación</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li><Link href="/#como" className="hover:text-foreground">Cómo funciona</Link></li>
            <li><Link href="/#clases" className="hover:text-foreground">Clases</Link></li>
            <li><Link href="/#membresias" className="hover:text-foreground">Membresías</Link></li>
            <li><Link href="/#ubicacion" className="hover:text-foreground">Ubicación</Link></li>
          </ul>
        </div>

        <div className="text-sm">
          <p className="mono text-[11.5px] text-muted/70">cuenta</p>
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

      <div className="mono flex flex-col items-center gap-2 border-t border-white/[0.07] py-6 text-center text-[11px] text-muted sm:flex-row sm:justify-center sm:gap-5">
        <span>© {new Date().getFullYear()} PowerFit · Santa Rosa, El Oro, Ecuador</span>
        <Link href="/privacidad" className="hover:text-foreground">Política de privacidad</Link>
        <Link href="/terminos" className="hover:text-foreground">Términos y condiciones</Link>
      </div>
    </footer>
  );
}

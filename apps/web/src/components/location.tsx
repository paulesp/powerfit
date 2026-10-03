import { BUSINESS } from "@powerfit/shared";
import { Reveal } from "./reveal";
import { LocationVisual } from "./location-visual";
import { SectionHead } from "./section-head";

export function Location() {
  return (
    <section id="ubicacion" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8">
      <SectionHead
        pill="ubicación"
        title="Encuéntranos en *Santa Rosa*."
        aside="Cristóbal Colón y 15 de Octubre, El Oro. Gira nuestro edificio en 3D sobre la foto aérea de Santa Rosa, o mira la foto original."
      />

      <Reveal className="mt-12">
        <div className="glass grid overflow-hidden rounded-3xl md:grid-cols-[0.75fr_1.25fr]">
          <div className="flex flex-col justify-between gap-10 p-7 sm:p-10">
            <div>
              <p className="mono text-[11.5px] text-muted">dirección</p>
              <p className="mt-3 text-2xl font-semibold leading-snug tracking-tight">
                Cristóbal Colón y 15 de Octubre
              </p>
              <p className="mt-1 text-muted">Santa Rosa, El Oro, Ecuador</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Cristobal+Colon+y+15+de+Octubre+Santa+Rosa+El+Oro"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !px-5 !py-3 text-sm"
              >
                Cómo llegar
              </a>
              <a
                href={BUSINESS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost !px-5 !py-3 text-sm"
              >
                {BUSINESS.instagramHandle}
              </a>
            </div>
          </div>

          <div className="relative border-t border-white/[0.07] md:border-l md:border-t-0">
            <LocationVisual />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

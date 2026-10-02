import Link from "next/link";
import { Headline, Reveal } from "./reveal";

export function FinalCta({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section className="relative z-10 mx-auto max-w-4xl px-5 pb-36 pt-28 text-center sm:px-8">
      <Reveal>
        <span className="pill">
          <span className="pill-dot" />
          tu turno
        </span>
      </Reveal>
      <Headline
        text="Tu mejor versión *empieza hoy*."
        className="display mt-6 text-[clamp(2.6rem,8vw,6rem)] leading-[0.98] text-balance"
      />
      <Reveal delay={0.2}>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href={loggedIn ? "/app" : "/registro"} className="btn-primary !px-8 !py-4 text-base">
            {loggedIn ? "Ir a mi portal" : "Únete a PowerFit"}
          </Link>
          <Link href="/#membresias" className="btn-ghost !px-8 !py-4 text-base">
            Ver membresías
          </Link>
        </div>
        <p className="mono mt-6 text-[11.5px] text-muted/80">
          desde $18 al mes / sin renovación automática / reserva en línea
        </p>
      </Reveal>
    </section>
  );
}

import { Dumbbell, WeightPlate, Kettlebell } from "@/components/gym-objects";

/**
 * Fondo decorativo del área privada. Muy tenue y con deriva lenta —
 * da vida sin competir con el contenido (que se usa a diario).
 * Se detiene con prefers-reduced-motion (ver globals.css).
 */
export function DashboardAmbient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Resplandor de marca */}
      <div className="absolute -right-[8vw] -top-[8vw] h-[48vw] w-[48vw] rounded-full bg-[radial-gradient(circle,var(--brand-glow),transparent_70%)] opacity-70 blur-[90px]" />
      <div className="absolute -bottom-[15vw] -left-[10vw] h-[42vw] w-[42vw] rounded-full bg-[radial-gradient(circle,rgba(242,104,31,0.16),transparent_70%)] blur-[90px]" />

      {/* Objetos flotando con deriva lenta */}
      <div className="float-slow absolute right-[5vw] top-[16vh] w-[11vw] min-w-[120px] opacity-[0.13] blur-[0.5px]">
        <Dumbbell />
      </div>
      <div className="float-slower absolute left-[3vw] top-[60vh] w-[10vw] min-w-[100px] opacity-[0.10] blur-[1px]">
        <WeightPlate />
      </div>
      <div className="float-slow absolute right-[13vw] bottom-[8vh] hidden w-[7vw] min-w-[80px] opacity-[0.14] md:block">
        <Kettlebell />
      </div>
    </div>
  );
}

import {
  Dumbbell,
  WeightPlate,
  Kettlebell,
  ProteinTub,
  Barbell,
} from "@/components/gym-objects";

/**
 * Fondo dinámico del área privada — mismo lenguaje visual que la portada:
 * objetos de gimnasio flotando en los bordes. Como aquí casi no hay scroll,
 * el movimiento es una deriva continua (CSS, fuera del hilo principal).
 * Se detiene con prefers-reduced-motion (ver globals.css).
 */
export function DashboardAmbient() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Resplandor de marca */}
      <div className="absolute -right-[6vw] -top-[6vw] h-[46vw] w-[46vw] rounded-full bg-[radial-gradient(circle,var(--brand-glow),transparent_70%)] opacity-70 blur-[90px]" />
      <div className="absolute -bottom-[12vw] -left-[8vw] h-[42vw] w-[42vw] rounded-full bg-[radial-gradient(circle,rgba(242,104,31,0.16),transparent_70%)] blur-[90px]" />

      {/* Mancuerna — esquina superior izquierda */}
      <div className="float-slow absolute left-[-9vw] top-[2vh] w-[26vw] max-w-[150px] opacity-40 blur-[1px] sm:left-[-3vw] sm:opacity-70">
        <Dumbbell />
      </div>

      {/* Disco grande — borde derecho */}
      <div className="spin-drift absolute right-[-10vw] top-[16vh] w-[34vw] max-w-[210px] opacity-25 blur-[2px] sm:right-[3vw]">
        <WeightPlate />
      </div>

      {/* Kettlebell — derecha media (solo desktop) */}
      <div className="float-bob absolute right-[9vw] top-[50vh] hidden w-[7vw] min-w-[74px] opacity-80 md:block">
        <Kettlebell />
      </div>

      {/* Proteína — abajo izquierda */}
      <div className="float-sway absolute left-[-5vw] top-[72vh] w-[18vw] max-w-[92px] opacity-35 blur-[1px] sm:left-[-2vw] sm:opacity-50">
        <ProteinTub />
      </div>

      {/* Barra — abajo, ancha y tenue */}
      <div className="float-slower absolute bottom-[6vh] left-[-12vw] w-[46vw] max-w-[260px] opacity-15 blur-[3px] sm:left-[-3vw]">
        <Barbell />
      </div>

      {/* Disco pequeño — abajo derecha (solo desktop) */}
      <div className="spin-drift absolute bottom-[8vh] right-[4vw] hidden w-[8vw] min-w-[80px] opacity-70 md:block">
        <WeightPlate />
      </div>
    </div>
  );
}

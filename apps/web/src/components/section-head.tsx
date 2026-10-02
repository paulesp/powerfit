import { Headline, Reveal } from "./reveal";

/**
 * Cabecera de sección: píldora mono + titular (con acento serif) y, a la
 * derecha en escritorio, un párrafo corto.
 */
export function SectionHead({
  pill,
  title,
  aside,
  id,
}: {
  pill: string;
  title: string;
  aside?: React.ReactNode;
  id?: string;
}) {
  return (
    <div
      id={id}
      className="grid gap-6 border-b border-white/[0.07] pb-10 md:grid-cols-[1.4fr_1fr] md:items-end md:gap-12"
    >
      <div>
        <Reveal>
          <span className="pill">
            <span className="pill-dot" />
            {pill}
          </span>
        </Reveal>
        <Headline
          text={title}
          className="display mt-5 text-[clamp(2.1rem,5.4vw,3.9rem)] leading-[1.02] text-balance"
        />
      </div>
      {aside && (
        <Reveal delay={0.15} className="text-sm leading-relaxed text-muted md:max-w-sm">
          {aside}
        </Reveal>
      )}
    </div>
  );
}

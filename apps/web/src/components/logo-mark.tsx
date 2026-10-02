/**
 * Marca "PF" del club. Provisional: se reemplaza por el logo oficial
 * (SVG/PNG) cuando esté en /public.
 */
export function LogoMark({
  className,
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <span
      aria-hidden
      className={
        "inline-block select-none font-black italic leading-none tracking-[-0.08em] " +
        (tone === "dark" ? "text-[#0a0a0a]" : "text-brand") +
        " " +
        (className ?? "")
      }
      style={{ transform: "skewX(-6deg)" }}
    >
      PF
    </span>
  );
}

import Link from "next/link";

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100svh]">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-5">
          <Link href="/" className="font-extrabold tracking-tight">
            POWER<span className="text-brand">FIT</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14">
        <article className="prose-legal">{children}</article>
        <p className="mt-12 text-sm text-muted">
          <Link href="/" className="text-brand hover:underline">
            ← Volver al inicio
          </Link>
        </p>
      </main>
    </div>
  );
}

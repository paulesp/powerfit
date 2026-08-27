import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-[100svh] flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[60vmin] w-[60vmin] -translate-x-1/2 rounded-full opacity-40 blur-[120px]"
      >
        <div className="h-full w-full rounded-full bg-[radial-gradient(circle,var(--brand-glow),transparent_70%)]" />
      </div>

      <header className="relative z-10 p-6">
        <Link href="/" className="font-extrabold tracking-tight">
          POWER<span className="text-brand">FIT</span>
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}

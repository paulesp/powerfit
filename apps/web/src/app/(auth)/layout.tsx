import Link from "next/link";
import { LightField } from "@/components/light-field";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-[100svh] flex-col">
      <LightField intensity={0.5} hero={false} />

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

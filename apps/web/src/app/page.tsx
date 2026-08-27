import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingObjects } from "@/components/floating-objects";
import { Hero } from "@/components/hero";
import { Membership } from "@/components/membership";
import { Stats, Clases, Ubicacion, FinalCta } from "@/components/sections";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <FloatingObjects />
      <main className="relative flex-1">
        <Hero />
        <Stats />
        <Clases />
        <Membership />
        <Ubicacion />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

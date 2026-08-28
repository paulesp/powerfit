import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingObjects } from "@/components/floating-objects";
import { Hero } from "@/components/hero";
import { Membership } from "@/components/membership";
import { Stats, Clases, Ubicacion, FinalCta } from "@/components/sections";
import { getSessionProfile } from "@/lib/auth";

export default async function Home() {
  const profile = await getSessionProfile();
  const headerUser = profile
    ? {
        name: profile.full_name ?? profile.email ?? "Mi cuenta",
        email: profile.email ?? "",
        avatarUrl: profile.avatar_url,
      }
    : null;

  const loggedIn = profile !== null;

  return (
    <>
      <SiteHeader user={headerUser} />
      <FloatingObjects />
      <main className="relative flex-1">
        <Hero loggedIn={loggedIn} />
        <Stats />
        <Clases loggedIn={loggedIn} />
        <Membership loggedIn={loggedIn} />
        <Ubicacion />
        <FinalCta loggedIn={loggedIn} />
      </main>
      <SiteFooter />
    </>
  );
}

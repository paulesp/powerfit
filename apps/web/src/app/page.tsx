import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LightField } from "@/components/light-field";
import { Intro } from "@/components/intro";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works";
import { Schedule } from "@/components/schedule";
import { Plate } from "@/components/plate";
import { Stats } from "@/components/stats";
import { PlanMeter } from "@/components/plan-meter";
import { Location } from "@/components/location";
import { FinalCta } from "@/components/final-cta";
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
    <div className="grain">
      <Intro />
      <LightField intensity={0.6} />
      <SiteHeader user={headerUser} />
      <main className="relative flex-1">
        <Hero loggedIn={loggedIn} />
        <HowItWorks />
        <Schedule loggedIn={loggedIn} />
        <Plate />
        <Stats />
        <PlanMeter loggedIn={loggedIn} />
        <Location />
        <FinalCta loggedIn={loggedIn} />
      </main>
      <SiteFooter />
    </div>
  );
}

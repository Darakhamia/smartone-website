import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import { Breadth } from "@/components/home/breadth";
import { WhySwitch } from "@/components/home/why-switch";
import { StartingFrom } from "@/components/home/starting-from";
import { DeviceQuiz } from "@/components/home/device-quiz";
import { Gap } from "@/components/home/gap";
import { LocalPartner } from "@/components/home/local-partner";
import { HowItWorks } from "@/components/home/how-it-works";
import { FirstYear } from "@/components/home/first-year";
import { Industries } from "@/components/home/industries";
import { GotDoubts } from "@/components/home/got-doubts";
import { Proof, SHOW_PROOF } from "@/components/home/proof";
import { FinalCta } from "@/components/home/final-cta";
import { getActiveCountry } from "@/lib/country-server";
import { pageMetadata } from "@/lib/page-meta-server";
import { BlogGuides, GUIDES } from "@/components/blog/blog-guides";

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await pageMetadata("home")), ...pageSeo("/") };
}

/* Section order follows the homepage task (13.10.2026). The four sections
   written for Malta – where you're starting from, our partner in Malta, the
   first-year costs and the FAQ – speak about Malta's fiscal approval, partner
   and prices, so every other market goes without them. */
export default async function Home() {
  const malta = (await getActiveCountry()).code === "mt";
  return (
    <>
      <Hero />
      <Breadth />
      <WhySwitch />
      {malta && <StartingFrom />}
      <Gap />
      <DeviceQuiz />
      {malta && <LocalPartner />}
      <HowItWorks />
      {malta && <FirstYear />}
      <Industries />
      {malta && <GotDoubts />}
      {SHOW_PROOF && <Proof />}
      <BlogGuides slugs={GUIDES.home} className="py-16" />
      <FinalCta />
    </>
  );
}

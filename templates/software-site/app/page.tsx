import type { Metadata } from "next";
import { CtaCentered } from "@/components/cta-centered/cta-centered";
import { FeaturesRows } from "@/components/features-rows/features-rows";
import { FeaturesTabs } from "@/components/features-tabs/features-tabs";
import { HeroScreenBelow } from "@/components/hero-screen-below/hero-screen-below";
import { LogosRow } from "@/components/logos-row/logos-row";
import { StartForm } from "@/components/start-form";
import { TestimonialsGrid } from "@/components/testimonials-grid/testimonials-grid";
import { WithoutScripts } from "@/components/without-scripts";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: `${site.name}: ${pages.home.title}` },
};

export default function Home() {
  return (
    <>
      <HeroScreenBelow look="rising" />
      <LogosRow />
      <FeaturesTabs />
      <FeaturesRows id="how-it-works" look="connected" />
      <TestimonialsGrid />
      <CtaCentered id="start" note={null}>
        <WithoutScripts instead="and we begin your plan with you">
          <StartForm />
        </WithoutScripts>
      </CtaCentered>
    </>
  );
}

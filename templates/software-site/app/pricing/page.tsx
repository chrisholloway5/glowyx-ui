import { BillingPeriodProvider } from "glowyx-ui";
import { CtaBar } from "@/components/cta-bar/cta-bar";
import { PricingCards } from "@/components/pricing-cards/pricing-cards";
import { PricingTable } from "@/components/pricing-table/pricing-table";
import { QuestionsAccordion } from "@/components/questions-accordion/questions-accordion";
import { eventsAYear, freeEvents, prices } from "@/content/prices";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.pricing);

export default function Pricing() {
  return (
    // One choice of monthly or yearly for cards and table. All sections are inside, so their distance stays.
    <BillingPeriodProvider>
      <PricingCards headingLevel={1} />
      <PricingTable />
      <QuestionsAccordion />
      <CtaBar
        look="band"
        title="Not sure yet?"
        description={`${prices.room.name} is free for ${eventsAYear(freeEvents)}. Change when it gets too small.`}
        action={{ label: "Start for nothing", href: prices.room.href }}
        secondAction={null}
      />
    </BillingPeriodProvider>
  );
}

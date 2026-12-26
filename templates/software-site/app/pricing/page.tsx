import { CtaBar } from "@/components/cta-bar/cta-bar";
import { PricingCards } from "@/components/pricing-cards/pricing-cards";
import { PricingTable } from "@/components/pricing-table/pricing-table";
import { QuestionsAccordion } from "@/components/questions-accordion/questions-accordion";
import { pages, startWith } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.pricing);

export default function Pricing() {
  return (
    <>
      <PricingCards headingLevel={1} />
      <PricingTable />
      <QuestionsAccordion />
      <CtaBar
        look="band"
        title="Not sure yet?"
        description="Room is free for two events a year. Change when it gets too small."
        action={{ label: "Start for nothing", href: startWith("room") }}
        secondAction={null}
      />
    </>
  );
}

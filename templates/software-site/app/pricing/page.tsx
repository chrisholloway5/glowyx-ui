import { PricingCards } from "@/components/pricing-cards/pricing-cards";
import { PricingTable } from "@/components/pricing-table/pricing-table";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.pricing);

export default function Pricing() {
  return (
    <>
      <PricingCards headingLevel={1} />
      <PricingTable />
    </>
  );
}

import { Flight } from "@/components/flight";
import { LegalPage } from "@/components/legal-page/legal-page";
import { imprint } from "@/content/imprint";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.imprint);

export default function Imprint() {
  return (
    <>
      <LegalPage {...imprint} width="lg" />
      <Flight from="paper" to="ink" steps={5} />
    </>
  );
}

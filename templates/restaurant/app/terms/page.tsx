import { LegalPage } from "@/components/legal-page/legal-page";
import { LampAbove } from "@/components/page-head";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.terms);

export default function Terms() {
  return (
    <>
      <LampAbove />
      <LegalPage spacing="sm" />
    </>
  );
}

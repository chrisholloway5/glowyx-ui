import { LegalPage } from "@/components/legal-page/legal-page";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.terms);

export default function Terms() {
  return <LegalPage />;
}

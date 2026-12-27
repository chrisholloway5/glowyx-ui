import { LegalPage } from "@/components/legal-page/legal-page";
import { terms } from "@/content/legal";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.terms);

export default function Terms() {
  return <LegalPage {...terms} />;
}

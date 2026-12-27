import { LegalPage } from "@/components/legal-page/legal-page";
import { privacy } from "@/content/legal";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function Privacy() {
  return <LegalPage {...privacy} />;
}

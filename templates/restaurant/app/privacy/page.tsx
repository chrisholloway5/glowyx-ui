import { LegalPage } from "@/components/legal-page/legal-page";
import { LampAbove } from "@/components/page-head";
import { privacy } from "@/content/privacy";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function Privacy() {
  return (
    <>
      <LampAbove />
      <LegalPage {...privacy} spacing="sm" />
    </>
  );
}

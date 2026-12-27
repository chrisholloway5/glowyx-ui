import { Flight } from "@/components/flight";
import { LegalPage } from "@/components/legal-page/legal-page";
import { privacy } from "@/content/privacy";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function Privacy() {
  return (
    <>
      <LegalPage {...privacy} width="lg" />
      <Flight from="paper" to="ink" steps={5} />
    </>
  );
}

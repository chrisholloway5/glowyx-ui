import { Frame } from "@/components/frame";
import { LegalPage } from "@/components/legal-page/legal-page";
import { paper } from "@/content/paper";
import { privacy } from "@/content/privacy";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function Privacy() {
  return (
    <Frame path={pages.privacy.href}>
      <LegalPage className="afloat" {...privacy} locale={paper.locale} />
    </Frame>
  );
}

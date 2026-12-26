import { Section } from "glowyx-ui";
import { EveningList } from "@/components/evening-list";
import { PageHead } from "@/components/page-head";
import { pages } from "@/content/site";
import { evenings } from "@/content/words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.evenings);

export default function Evenings() {
  return (
    <>
      <PageHead title={pages.evenings.title} text={evenings.text} />
      <Section spacing="sm" width="sm">
        <EveningList now={new Date().toISOString()} most={10} />
      </Section>
    </>
  );
}

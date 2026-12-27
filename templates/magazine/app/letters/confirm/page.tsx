import { Container } from "glowyx-ui";
import { Frame } from "@/components/frame";
import { LettersConfirm } from "@/components/letters-confirm";
import { PageHead } from "@/components/page-head";
import { WithoutScripts } from "@/components/without-scripts";
import { newsletters } from "@/content/newsletters";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

/** Nobody should find it: it is the end of a link in a mail. */
export const metadata = { ...metadataOf(pages.confirm), robots: { index: false } };

export default function ConfirmLetters() {
  return (
    <Frame path={pages.confirm.href} hasLetter={false}>
      <PageHead title={pages.confirm.title} />
      <Container className="pt-12 pb-20 noscript:hidden">
        <LettersConfirm
          names={Object.fromEntries(newsletters().map(({ id, name }) => [id, name]))}
          choose={pages.letters.href}
          change={pages.yours.href}
        />
      </Container>
      <WithoutScripts />
    </Frame>
  );
}

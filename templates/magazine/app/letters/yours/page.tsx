import { Frame } from "@/components/frame";
import { LettersYours } from "@/components/letters-yours";
import { PageHead } from "@/components/page-head";
import { WithoutScripts } from "@/components/without-scripts";
import { newsletters } from "@/content/newsletters";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

/** Nobody should find it: it is the end of a link in a mail. */
export const metadata = { ...metadataOf(pages.yours), robots: { index: false } };

export default function YourLetters() {
  return (
    <Frame path={pages.yours.href} hasLetter={false}>
      <PageHead title={pages.yours.title} />
      <div className="noscript:hidden">
        <LettersYours
          letters={newsletters()}
          choose={pages.letters.href}
          privacyHref={pages.privacy.href}
        />
      </div>
      <WithoutScripts />
    </Frame>
  );
}

import { ChangelogPage } from "@/components/changelog-page/changelog-page";
import { NewsletterInline } from "@/components/newsletter-inline/newsletter-inline";
import { WithoutScripts } from "@/components/without-scripts";
import { pages } from "@/content/site";
import { newsHead } from "@/lib/news";

export const metadata = newsHead(pages.news);

export default function News() {
  return (
    <>
      <ChangelogPage />
      <div id="by-mail" className="scroll-mt-(--glowyx-sticky-top,0px)">
        <WithoutScripts instead="and the next news comes to you" className="px-4 pb-16 text-center">
          <NewsletterInline look="panel" />
        </WithoutScripts>
      </div>
    </>
  );
}

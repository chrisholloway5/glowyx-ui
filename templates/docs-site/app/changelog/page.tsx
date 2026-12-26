import type { Metadata } from "next";
import { ChangelogPage } from "@/components/changelog-page/changelog-page";
import { newsFeed } from "@/content/product";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

const head = metadataOf(pages.news);

export const metadata: Metadata = {
  ...head,
  // A feed reader that is given the page's address finds the feed by this.
  alternates: {
    ...head.alternates,
    types: { "application/atom+xml": [{ url: newsFeed, title: pages.news.title }] },
  },
};

export default function News() {
  return (
    <main id="main" className="flex-1">
      <ChangelogPage width="xl" />
    </main>
  );
}

"use client";

import { Pager } from "glowyx-ui";
import { labels as ourLabels } from "./blog-topic-data";

export interface BlogTopicPagesProps {
  page: number;
  pages: number;
  /** The address of the first page. */
  home: string;
  /** That of the others, with `{page}` in place of the number. */
  pageHref: string;
  locale: string;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The links to the other pages. A server can't hand on a function, so it hands on the address's pattern. */
export function BlogTopicPages({
  page,
  pages,
  home,
  pageHref,
  locale,
  labels: ownLabels,
}: BlogTopicPagesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <Pager
      page={page}
      pageCount={pages}
      hrefFor={(to) => (to === 1 ? home : pageHref.replace("{page}", String(to)))}
      label={labels.pages}
      labels={{
        previous: labels.previous,
        next: labels.next,
        page: labels.number,
        position: labels.position,
        announcement: labels.page,
        more: labels.between,
      }}
      locale={locale}
      className="mt-8"
    />
  );
}

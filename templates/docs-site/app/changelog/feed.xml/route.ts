import {
  type ChangeKind,
  labels,
  locale,
  type Release,
  releases,
} from "@/components/changelog-page/changelog-page-data";
import { newsFeed } from "@/content/product";
import { pages, site } from "@/content/site";
import { toAtom } from "@/lib/feed-xml";

export const dynamic = "force-static";

const kinds = Object.keys(labels.kinds) as ChangeKind[];

const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** A release as a feed reader shows it, without its picture. */
function contentOf({ description, notice, changes = {} }: Release): string {
  const parts = [
    description && `<p>${html(description)}</p>`,
    notice && `<p><strong>${html(labels.notice)}</strong> ${html(notice)}</p>`,
    ...kinds.map((kind) => {
      const lines = changes[kind]?.map((line) => `<li>${html(line)}</li>`).join("");
      return lines && `<h3>${html(labels.kinds[kind])}</h3><ul>${lines}</ul>`;
    }),
  ];
  return parts.filter(Boolean).join("");
}

/** The newest twenty releases, for feed readers. */
export function GET(): Response {
  const url = new URL(pages.news.href, site.url).href;
  const feed = toAtom({
    title: `${site.name}: ${pages.news.title}`,
    url,
    feedUrl: new URL(newsFeed, site.url).href,
    author: site.name,
    lang: locale,
    entries: releases.slice(0, 20).map((release) => ({
      id: release.id,
      url: `${url}#${release.id}`,
      title: release.title,
      updated: release.date,
      published: release.date,
      summary: release.description,
      html: contentOf(release),
      categories: kinds
        .filter((kind) => release.changes?.[kind]?.length)
        .map((kind) => labels.kinds[kind]),
    })),
  });
  return new Response(feed, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}

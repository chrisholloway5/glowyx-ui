import {
  labels,
  locale,
  type Release,
  releases,
} from "@/components/changelog-page/changelog-page-data";
import { newsFeed, pages, site, storyPages } from "@/content/site";
import type { Story } from "@/content/stories";
import { toAtom } from "@/lib/feed-xml";
import { kindsOf } from "@/lib/news";

export const dynamic = "force-static";

const html = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** The page of a release, if it has one, or else its place among the others. */
const addressOf = ({ id }: Release) =>
  storyPages[id as Story["id"]]?.href ?? `${pages.news.href}#${id}`;

/** A release as a feed reader shows it, without its picture. */
function contentOf(release: Release): string {
  const { description, notice, changes = {}, link } = release;
  const parts = [
    description && `<p>${html(description)}</p>`,
    notice && `<p><strong>${html(labels.notice)}</strong> ${html(notice)}</p>`,
    ...kindsOf(release).map((kind) => {
      const lines = changes[kind]?.map((line) => `<li>${html(line)}</li>`).join("");
      return `<h3>${html(labels.kinds[kind])}</h3><ul>${lines}</ul>`;
    }),
    link && `<p><a href="${html(link.href)}">${html(link.label)}</a></p>`,
  ];
  return parts.filter(Boolean).join("");
}

/** The newest twenty releases, for feed readers. */
export function GET(): Response {
  const whole = (href: string) => new URL(href, site.url).href;
  const feed = toAtom({
    title: `${site.name}: ${pages.news.title}`,
    url: whole(pages.news.href),
    feedUrl: whole(newsFeed),
    author: site.name,
    lang: locale,
    entries: releases.slice(0, 20).map((release) => ({
      id: release.id,
      url: whole(addressOf(release)),
      title: release.title,
      updated: release.date,
      published: release.date,
      summary: release.description,
      html: contentOf(release),
      categories: kindsOf(release).map((kind) => labels.kinds[kind]),
    })),
  });
  return new Response(feed, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}

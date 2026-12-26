import type { Metadata } from "next";
import { addressOf, paper } from "@/content/paper";
import { pageAt, pages } from "@/content/site";
import type { Writer } from "@/content/writers";
import type { Piece } from "./articles";
import { metadataOf, pictureOf } from "./metadata";
import { momentOf } from "./moments";
import { articleSchema, breadcrumbSchema } from "./structured-data";

const whole = (href: string) => new URL(href, paper.url).href;

/** What a search engine is told of the paper itself. */
export const publisher = () => ({
  "@type": "NewsMediaOrganization",
  name: paper.name,
  slogan: paper.motto,
  description: paper.description,
  url: whole(pages.home.href),
  email: paper.email,
  foundingDate: String(paper.since),
  masthead: whole(pages.about.href),
  correctionsPolicy: whole(`${pages.about.href}#corrections`),
});

/** And of an article: who wrote it, when, on what, and the way to it. */
export function dataOf(piece: Piece) {
  const [topic] = piece.topics;
  const trail = breadcrumbSchema(
    [
      { label: paper.name, href: pages.home.href },
      ...(topic ? [{ label: topic.name, href: topic.href }] : []),
      { label: piece.title },
    ],
    { site: paper.url },
  );
  const article = articleSchema(
    // Search engines take no drawing as SVG, so they get the picture of a shared link.
    { ...piece, picture: addressOf(`/share/${pictureOf(pageAt(piece.href))}`) },
    {
      type: "NewsArticle",
      publisher: { name: paper.name, href: pages.home.href },
      timeZone: paper.timeZone,
      site: paper.url,
    },
  );
  return trail ? [article, trail] : [article];
}

/** Somebody who writes, for a search engine: the same person as at each of their pieces. */
export const profileOf = ({ name, role, href, until }: Writer) => ({
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name,
    url: whole(href),
    jobTitle: role,
    [until ? "alumniOf" : "worksFor"]: { "@type": "NewsMediaOrganization", name: paper.name },
  },
});

/** The head of an article's page, with its days and its writers. */
export function metadataOfArticle({ href, authors, published, updated, topics }: Piece): Metadata {
  const { openGraph, ...rest } = metadataOf(pageAt(href));
  const [topic] = topics;
  return {
    ...rest,
    authors: authors.map(({ name, href }) => ({ name, ...(href && { url: href }) })),
    openGraph: {
      ...openGraph,
      type: "article",
      publishedTime: momentOf(published),
      ...(updated && { modifiedTime: momentOf(updated) }),
      authors: authors.map(({ name }) => name),
      ...(topic && { section: topic.name }),
    },
  };
}

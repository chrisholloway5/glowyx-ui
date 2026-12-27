import type { Metadata } from "next";
import {
  type ChangeKind,
  labels,
  type Release,
} from "@/components/changelog-page/changelog-page-data";
import { newsFeed, type Page, pages } from "@/content/site";
import { metadataOf } from "./metadata";

/** The kinds of changes that a release has, in the order in which every page and the feed name them. */
export const kindsOf = ({ changes }: Release) =>
  (Object.keys(labels.kinds) as ChangeKind[]).filter((kind) => changes?.[kind]?.length);

/** The head of a page with news. A feed reader that is given the page's address finds the feed by it. */
export function newsHead(page: Page): Metadata {
  const head = metadataOf(page);
  const types = { "application/atom+xml": [{ url: newsFeed, title: pages.news.title }] };
  return { ...head, alternates: { ...head.alternates, types } };
}

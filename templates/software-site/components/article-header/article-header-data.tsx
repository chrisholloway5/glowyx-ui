import type { Article } from "glowyx-ui";
import type { ReactNode } from "react";
import { pages } from "@/content/site";

export const labels = {
  /** Before the day of the last change, which shows if that was more than a day after the first. */
  updated: "Updated",
  minutes: (minutes: number) => (minutes === 1 ? "1 minute to read" : `${minutes} minutes to read`),
  /** In place of the names from the third on, where there are four authors or more. */
  others: (count: number) => `${count} others`,
  /** The name of a list of several topics, for a screen reader. */
  topics: "Topics",
};

/** The language of the dates. */
export const locale = "en-US";

/** The page with all of them, or `null`. */
export const back: { label: string; href: string } | null = {
  label: pages.news.title,
  href: pages.news.href,
};

/**
 * No page shows this one: app/changelog/[story]/page.tsx makes one from each story in content/stories.ts and its
 * release. It stands where you put an `ArticleHeader` without an `article`.
 */
export const article: Article = {
  id: "news",
  href: pages.news.href,
  title: pages.news.title,
  summary: pages.news.description,
  topics: [],
  authors: [],
  published: "2026-12-08",
};

/** An `Avatar` for each author, or `null`. */
export const portraits: ReactNode = null;

/** A large picture for all that have none of their own, or `null`: those of the stories stand in their text. */
export const picture: ReactNode = null;
export const caption: ReactNode = null;
export const credit: ReactNode = null;

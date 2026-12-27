import type { Article, Topic } from "glowyx-ui";
import type { ReactNode } from "react";

export const text = { title: "Today" };

/** When this page was put together. Yours is `new Date().toISOString()`, on the server that does it. */
export const now = "";

/** An article as the other pages have it. */
export interface MagazinePiece extends Article {
  /** Your picture, in place of the one that `picture` names. `null` for a piece that has none. */
  media?: ReactNode;
  /** What has changed in a story that goes on, in any order. The lead shows the last three. */
  updates?: readonly { time: string; text: string }[];
}

/** News of one line. A moment without a zone is on your own clock. */
export interface Brief {
  id: string;
  href: string;
  title: string;
  published: string;
}

/** The subjects that get a band, in the order of your header. One with fewer than two pieces left has none. */
export const topics: readonly Topic[] = [];

/** Everything that may stand on the page, in any order. Each piece finds one place and never a second. */
export const pieces: readonly MagazinePiece[] = [];

/** The id of the piece on top. Without one, or once it is gone, the newest stands there. */
export const lead: string | null = null;

/** Ids of those below it that belong to the same story. */
export const beside: readonly string[] = [];

/** Ids of those that say what somebody thinks. */
export const opinions: readonly string[] = [];

/** The faces beside them, by the id of the author. */
export const portraits: Readonly<Record<string, ReactNode>> = {};

/** In any order. Those of today have their time, and the others their day. */
export const briefs: readonly Brief[] = [];

/** The page with all of them, or `null`. The newest eight stand here then, and three on a phone. */
export const briefsHref: string | null = null;

/** How many pieces have come out since `now`, if your server knows it already. The page asks again by itself. */
export const fresh = 0;

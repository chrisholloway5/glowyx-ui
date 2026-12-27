import type { Article } from "glowyx-ui";
import type { ReactNode } from "react";
import { paper } from "@/content/paper";

/** What people read. */
export const text = { title: "Read next" };

export const labels = {
  /** Why a piece stands here, in the words of what it was chosen by. */
  part: (part: number, series: string) => `Part ${part} of ${series}`,
  also: (topic: string) => `Also in ${topic}`,
  /** For one that the editor has put here, and that shares neither subject nor series. */
  chosen: "Our editor’s choice",
  /** The way to everything on the subject. */
  all: (topic: string) => `All of ${topic}`,
  /** When no other piece fits. */
  none: (topic: string) => `Nothing else follows on from this one. The rest of ${topic} is here:`,
  minutes: (minutes: number) => `${minutes} min read`,
};

/** The language of the dates. */
export const locale: string = paper.locale;

/** The piece that people have just read, or as much of it as the choice needs. */
export type ReadPiece = Pick<Article, "id" | "topics" | "published" | "series">;
export const article: ReadPiece = { id: "", topics: [], published: "" };

/** An article as the other pages have it. */
export interface NextPiece extends Article {
  /** Your picture, in place of the one that `picture` names. */
  media?: ReactNode;
}

/** All your pieces, or the last hundred. What fits is chosen from them. */
export const pieces: readonly NextPiece[] = [];

/** Ids of those that you put first by hand. The rest is found by subject, series and time. */
export const picks: readonly string[] = [];

/** Ids of those that stand on the page already, such as the one before this in Article: Ending. */
export const exclude: readonly string[] = [];

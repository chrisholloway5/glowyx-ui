import { findText } from "glowyx-ui";
import type { DocFile, Passage } from "./ai-documents-types";

/**
 * What isn't right with the place that an answer names: its words don't stand on the page as it gives them, they stand
 * on another one, there is no page with that number, or it gives no words at all.
 */
export type Doubt = "changed" | "elsewhere" | "no-page" | "page-only";

/** The way from an answer into a file. */
export interface Way {
  passage: Passage;
  /** As long as it is there. */
  file: DocFile | undefined;
  /** The page to open, from 1. */
  page: number;
  /** Whether that is more than a guess. */
  isKnown: boolean;
  doubt?: Doubt | undefined;
}

/** Where the words stand in the text of a page, also over the end of a paragraph. "20 euros" is no part of "120 euros". */
export function wordsOn(text = "", words = "") {
  return findText(text, words, { terms: "phrase", limit: 100 }).find(({ start, end }) => {
    const isCut =
      (/\p{N}[.,]?$/u.test(text.slice(Math.max(0, start - 3), start)) &&
        /^\p{N}/u.test(text.slice(start, start + 2))) ||
      (/^[.,]?\p{N}/u.test(text.slice(end, end + 3)) &&
        /\p{N}$/u.test(text.slice(Math.max(0, end - 2), end)));
    return !isCut;
  });
}

/** Looks for the words of a passage before anybody relies on them: on its page, and then on the others. */
export function wayTo(passage: Passage, files: readonly DocFile[]): Way {
  const file = files.find(({ id }) => id === passage.file);
  const { page: named, quote = "" } = passage;
  const pages = file?.pages ?? [];
  const isPage =
    named !== undefined &&
    Number.isInteger(named) &&
    named > 0 &&
    (pages.length === 0 || named <= pages.length);
  const page = isPage ? named : 1;
  const way = { passage, file, page, isKnown: isPage };
  if (named !== undefined && !isPage && !quote.trim()) return { ...way, doubt: "no-page" };

  const text = pages[page - 1]?.trim();
  if (!quote.trim()) return { ...way, doubt: text && isPage ? "page-only" : undefined };
  if (isPage && wordsOn(text, quote)) return way;
  const at = pages.findIndex((one) => wordsOn(one, quote));
  if (at >= 0) {
    const doubt = named === undefined ? undefined : "elsewhere";
    return { ...way, page: at + 1, isKnown: true, doubt };
  }
  if (named !== undefined && !isPage) return { ...way, doubt: "no-page" };
  // Of a page without text, such as a picture, nobody can tell.
  return { ...way, doubt: text ? "changed" : undefined };
}

/** The paragraphs of a page, and where each begins in its text. */
export function paragraphsOf(page: string): { start: number; text: string }[] {
  let start = 0;
  return page.split(/(\n\s*\n)/).flatMap((text) => {
    const from = start;
    start += text.length;
    return text.trim() ? [{ start: from, text }] : [];
  });
}

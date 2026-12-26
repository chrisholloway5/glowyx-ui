import type { Answer } from "./types";

/** What an answer has in it that somebody may look for again. */
export interface Marks {
  tables: number;
  /** Lines of code. */
  code: number;
  sources: number;
}

const FENCE = /^ {0,3}(`{3,}(?!`)|~{3,}(?!~))[^\n]*\n([\s\S]*?)(?:^ {0,3}\1[^\n]*$|(?![\s\S]))/gm;
const TABLE = /^[ \t]*(?:\|[ \t]*)?:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)+(?:\|[ \t]*)?$/gm;

export function marksOf({ text, sources }: Pick<Answer, "text" | "sources">): Marks {
  let code = 0;
  const prose = text.replace(FENCE, (_, __, inside: string) => {
    code += inside.split("\n").filter(Boolean).length;
    return "";
  });
  return { tables: prose.match(TABLE)?.length ?? 0, code, sources: sources?.length ?? 0 };
}

/** Markdown as plain words, for a line in a list and for a search. */
export const plainOf = (markdown: string): string =>
  markdown
    .replace(FENCE, "$2")
    .replace(TABLE, " ")
    .replace(/\[\^\d+\]/g, "")
    .replace(/!?\[([^[\]]*)\]\([^)[]*\)/g, "$1")
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d{1,9}[.)]\s+)/gm, "")
    .replace(/[*_~`]+/g, "")
    .replace(/[\s|]+/g, " ")
    .trim();

/** How an answer begins: its first sentence, or as much of it as a line holds. */
export function gistOf(markdown: string): string {
  // Only its beginning is read, as an answer can be as long as a book.
  const head = markdown.slice(0, 1200).replace(FENCE, "");
  const block = head.split(/\n\s*\n/).find((each) => each.trim() && !/^\s*(?:#|\||```)/.test(each));
  const plain = plainOf(block ?? head);
  const [sentence = plain] = /^.{12,}?[.!?](?=\s|$)/.exec(plain) ?? [];
  return sentence.length > 180
    ? `${sentence.slice(0, sentence.lastIndexOf(" ", 178))} …`
    : sentence;
}

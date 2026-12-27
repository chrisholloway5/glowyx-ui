/**
 * Questions with their answers as data, and the words in them.
 * Kept free of "use client" so a server can use it too.
 */
import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { findText, type TextRange } from "./find-text.js";
import { unwrapElement } from "./unwrap-element.js";

/** A question with its answer. */
export interface Question {
  /** Its place in the address: a link to `#refunds` opens it. Nothing else on the page may have this id. */
  id: string;
  question: string;
  /** Text, or elements: paragraphs, lists and links. In a text an empty line begins a new paragraph. */
  answer: ReactNode;
  /** The answer in plain words, to search in. Needed only where a component of yours writes some of them. */
  text?: string | undefined;
  /** Other words that people look for and that stand in neither of the two: "fine, charge". */
  keywords?: string | undefined;
  /** The topic it belongs to, for a page that sorts them. The list doesn't show it. */
  group?: string | undefined;
  /** When the answer was last changed: "2026-03-14". It stands below the answer. */
  updated?: string | undefined;
}

/** Tags that stand among words. Any other begins something new. */
const amongWords =
  /^(a|abbr|b|bdi|bdo|cite|code|data|del|dfn|em|i|ins|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr)$/;

/** Stands between two blocks until it is known what comes after it. */
const BREAK = "\0";

function wordsIn(node: ReactNode): string {
  const words: string[] = [];
  Children.forEach(node, (child) => {
    const inner = unwrapElement(child);
    if (typeof inner === "string" || typeof inner === "number") words.push(String(inner));
    if (!isValidElement<{ children?: ReactNode }>(inner)) return;
    const { type } = inner;
    const flows = type === Fragment || (typeof type === "string" && amongWords.test(type));
    const own = wordsIn(inner.props.children);
    words.push(flows ? own : `${BREAK}${own}${BREAK}`);
  });
  return words.join("");
}

/**
 * The answer in plain words: `text` where there is one, else what its elements hold. Words that a component
 * writes itself can't be seen from outside, so an answer with such a component needs a `text`.
 */
export function questionText({ answer, text }: Question): string {
  return (
    text ??
    wordsIn(answer)
      // A link of a router is a component too, and belongs to the signs around it.
      .replace(/\s*\0[\s\0]*(?=[.,;:!?)\]])/g, "")
      .replace(/([([])[\s\0]*\0\s*/g, "$1")
      .replace(/[\s\0]+/g, " ")
      .trim()
  );
}

/** A question that a search has found. */
export interface QuestionHit {
  question: Question;
  /** Where the words are in the question, for the `ranges` of a SearchHighlight. */
  inQuestion: TextRange[];
  /** Where they are in the answer, as `questionText` gives it. */
  inAnswer: TextRange[];
}

/** What people type around a word and don't look for: "refunds?". */
const signsBefore = /^["'“”„‘’«»(¿¡]+/;
const signsBehind = /(?<!["'“”‘’«»).,;:!?…])["'“”‘’«»).,;:!?…]+$/;

/**
 * The questions that have every word of the query, in any case and with or without accents. Those with the
 * most of them in the question itself come first. Without a query it gives all of them, in their order.
 */
export function matchQuestions(
  questions: readonly Question[],
  query: string,
  locale?: string,
): QuestionHit[] {
  const words = query
    .split(/\s+/)
    .map((word) => word.replace(signsBefore, "").replace(signsBehind, ""))
    .filter(Boolean);
  const has = (text: string, word: string) =>
    findText(text, [word], { locale, limit: 1 }).length > 0;
  return questions
    .flatMap((question) => {
      const answer = questionText(question);
      const others = words.filter((word) => !has(question.question, word));
      const rest = `${answer} ${question.keywords ?? ""}`;
      if (!others.every((word) => has(rest, word))) return [];
      const hit: QuestionHit = {
        question,
        inQuestion: findText(question.question, words, { locale }),
        inAnswer: findText(answer, words, { locale }),
      };
      return [{ hit, missing: others.length }];
    })
    .sort((a, b) => a.missing - b.missing)
    .map(({ hit }) => hit);
}

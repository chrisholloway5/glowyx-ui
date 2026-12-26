import { plainOf } from "./gist";
import { turnsOf } from "./tree";
import type { Chat, Entry } from "./types";

/** A question that has the words in it, or in its answer. */
export interface Place {
  question: string;
  /** What was asked. */
  asked: string;
  /** The text with the words in it. */
  text: string;
  /** Whether that is the answer, and not the question itself. */
  inAnswer: boolean;
}

export interface Hit {
  chat: Chat;
  /** Whether its title has all the words. */
  inTitle: boolean;
  places: Place[];
}

/** As it is compared: "Crème" is found by "creme". */
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** The words of an entry, which are made once. An answer that grows is another object at each step. */
const texts = new WeakMap<Entry, { plain: string; folded: string }>();

function textOf(entry: Entry) {
  let text = texts.get(entry);
  if (!text) {
    const plain = entry.from === "assistant" ? plainOf(entry.text) : entry.text;
    text = { plain, folded: fold(plain) };
    texts.set(entry, text);
  }
  return text;
}

/** The conversations that have all the words of `query` in one question and its answer, or in their title. */
export function findIn(chats: readonly Chat[], query: string): Hit[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const has = (text: string) => words.every((word) => text.includes(word));
  const hits: Hit[] = [];
  for (const chat of chats) {
    const places: Place[] = [];
    for (const { question, answer } of turnsOf(chat)) {
      const asked = textOf(question);
      const answered = answer && textOf(answer);
      if (!has(`${asked.folded} ${answered?.folded ?? ""}`)) continue;
      // Shown is the one that has the words, and the question before its answer.
      const inAnswer = !has(asked.folded) && words.some((word) => answered?.folded.includes(word));
      places.push({
        question: question.id,
        asked: question.text,
        text: (inAnswer && answered?.plain) || asked.plain,
        inAnswer,
      });
    }
    const inTitle = has(fold(chat.title));
    if (inTitle || places.length > 0) hits.push({ chat, inTitle, places });
  }
  return hits;
}

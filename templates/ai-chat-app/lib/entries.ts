import { gistOf, type Marks, marksOf } from "./gist";
import type { Answer, Turn } from "./types";

/** What the tabs and the register say of a question. */
export interface RegisterEntry {
  /** The question's id. */
  id: string;
  /** From 1. */
  number: number;
  question: string;
  /** How its answer begins, or what is to be said of one that isn't there. */
  gist: string;
  marks: Marks;
}

const empty: Marks = { tables: 0, code: 0, sources: 0 };
/** An answer that is done is read once. */
const read = new WeakMap<Answer, Pick<RegisterEntry, "gist" | "marks">>();

function readAnswer(answer: Answer) {
  let known = read.get(answer);
  if (!known) {
    known = { gist: gistOf(answer.text), marks: marksOf(answer) };
    read.set(answer, known);
  }
  return known;
}

export function entryOf({ question, answer }: Turn, place: number): RegisterEntry {
  const base = { id: question.id, number: place + 1, question: question.text };
  if (!answer) return { ...base, gist: "", marks: empty };
  if (answer.state === "running")
    return { ...base, gist: "The answer is being written", marks: empty };
  if (answer.state === "waiting") return { ...base, gist: "Waits for a connection", marks: empty };
  if (!answer.text) return { ...base, gist: "No answer", marks: empty };
  return { ...base, ...readAnswer(answer) };
}

import { papers, passage } from "../../content/papers";
import { passagesOf } from "../passages";
import type { Asked, Piece, Source } from "../types";
import { answers, type Prepared, preparedFor } from "./answers";
import { lookFor, type Place } from "./search";

/*
 * Stands in for an assistant, so that the app can be tried without a key, an account or a bill. It has some answers
 * that were written beforehand. To anything else it looks for the words of the question in the files and shows what
 * it finds, and says that it does no more than that. This folder goes when lib/assistant.ts asks a real one.
 */

const count = (text: string) => text.split(/\s+/).filter(Boolean).length;
const some = (number: number, one: string, many = `${one}s`) =>
  `${number} ${number === 1 ? one : many}`;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done, fail) => {
    const stop = () => {
      clearTimeout(timer);
      fail(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      done();
    }, ms);
    if (signal.aborted) stop();
    else signal.addEventListener("abort", stop, { once: true });
  });

/** A text in crumbs of a few words, as it would come from a model. */
const crumbs = (text: string, words: number) =>
  text.match(new RegExp(`(?:\\S+\\s*|\\s+){1,${words}}`, "g")) ?? [];

/** What it says when nobody has written an answer for a question. */
function found({ messages, files }: Asked, question: string): { text: string; places: Place[] } {
  const own = files.map((file) => ({ ...file, passages: passagesOf(file.text) }));
  const stated = `A stand-in answers here. It can't think: it looks for the words of your question in the ${own.length > 0 ? "files" : "papers"}.`;
  const inOwn = lookFor(question, own);
  const places = (inOwn.length > 0 ? inOwn : own.length > 0 ? [] : lookFor(question, papers)).slice(
    0,
    3,
  );
  const [file] = own;
  if (places.length === 0 && file) {
    const [first] = file.passages;
    if (!first) return { text: `${stated}\n\n**${file.name}** is empty.`, places };
    return {
      text: `${stated} None of them stands in what you have attached.\n\n**${file.name}** has ${some(count(file.text), "word")} in ${some(file.passages.length, "passage")}. This is how it begins:\n\n${quoted(first.text)}[^1]`,
      places: [{ file, passage: first, score: 0 }],
    };
  }
  if (places.length === 0) {
    const asked = new Set(messages.map(({ text }) => text));
    const others = answers.filter(({ ask }) => !asked.has(ask)).slice(0, 4);
    return {
      text: `${stated} This time it found nothing.\n\nFor these questions it has a real answer:\n\n${others.map(({ ask }) => `- ${ask}`).join("\n")}`,
      places,
    };
  }
  return {
    text: `${stated} They stand in ${some(places.length, "place")}:\n\n${places
      .map(({ passage: { heading, text } }, i) => `**${heading}**\n\n${quoted(text)}[^${i + 1}]`)
      .join("\n\n")}`,
    places,
  };
}

/** The beginning of a passage as a quotation. A table stays as it is. */
function quoted(text: string): string {
  if (text.startsWith("|")) return `${text}\n\nThis is the whole table.`;
  const line = text.replace(/\s+/g, " ").replace(/^[#>*\-\s]+/, "");
  const cut = line.length > 420 ? `${line.slice(0, line.lastIndexOf(" ", 420))} …` : line;
  return `> ${cut}`;
}

const sourcesOf = (prepared: Prepared): Source[] =>
  prepared.read.map(([paperId, place], i) => {
    const { paper, at, heading, text } = passage(paperId, place);
    return sourceOf(i + 1, paper, { at, heading, text });
  });

const sourceOf = (
  index: number,
  file: { id: string; name: string },
  from: Place["passage"],
): Source => ({
  index,
  title: file.name,
  place: from.heading,
  // A table can't be read as a quotation.
  ...(!from.text.startsWith("|") && { quote: from.text.slice(0, 400) }),
  file: { id: file.id, at: from.at },
});

/** An answer as it stands when it is whole: for the stand-in, and for the conversations that come with the app. */
export function wholeAnswer(id: string, again = false) {
  const prepared = answers.find((each) => each.id === id);
  if (!prepared) throw new Error(`lib/pretend/answers.ts has no answer "${id}"`);
  const { ask, title, thought, saves } = prepared;
  const text = (again && prepared.again) || prepared.text;
  return { ask, title, thought, saves, text, sources: sourcesOf(prepared) };
}

export async function* pretend(asked: Asked, signal: AbortSignal): AsyncGenerator<Piece> {
  const { messages, way, before, soFar, leave, pretend: mishap } = asked;
  const question = messages.filter(({ from }) => from === "you").at(-1)?.text ?? "";
  const slow = mishap === "slow" ? 6 : 1;
  const prepared = asked.files.length === 0 ? preparedFor(question) : undefined;
  await wait(450 * slow, signal);

  if (mishap === "fails") {
    yield {
      kind: "error",
      why: "failed",
      says: "503 Service Unavailable\nThe stand-in was told to fail.",
    };
    return;
  }
  if (mishap === "limit") {
    yield { kind: "error", why: "limit", wait: 15 };
    return;
  }
  if (mishap === "refuses") {
    yield { kind: "end", why: "refused" };
    return;
  }

  let text: string;
  let sources: Source[] = [];
  if (leave) {
    text = leave.given
      ? `\n\nIt is saved. You find it under Files, in this browser, and can print it from there.`
      : `\n\nThen I leave it at that. The table above can be copied as it is.`;
  } else {
    const answer = prepared ? wholeAnswer(prepared.id, before > 0) : undefined;
    const places = answer ? undefined : found(asked, question);
    text = answer?.text ?? places?.text ?? "";
    if (soFar !== undefined) {
      // The same answer once more, without what is there already.
      const whole = [text, prepared?.text, prepared?.again].find((each) => each?.startsWith(soFar));
      text = whole?.slice(soFar.length) ?? "";
    } else {
      if (prepared) yield { kind: "title", text: prepared.title };
      if (way === "thorough") {
        const thought =
          prepared?.thought ??
          `They ask: “${question.slice(0, 120)}”. I look which of these words stand in the files, the rare ones first, and show the places.`;
        for (const crumb of crumbs(thought, 4)) {
          yield { kind: "thought", text: crumb };
          await wait(45 * slow, signal);
        }
      }
      const names = new Set((asked.files.length > 0 ? asked.files : papers).map(({ id }) => id));
      const step = { kind: "step", id: "look", title: "Looked through the files" } as const;
      yield { ...step, title: "Looking through the files", state: "running" };
      await wait(600 * slow, signal);
      sources =
        answer?.sources ??
        places?.places.map(({ file, passage: from }, i) => sourceOf(i + 1, file, from)) ??
        [];
      yield {
        ...step,
        state: "done",
        says: `${some(sources.length, "passage")} out of ${some(names.size, "file")}`,
      };
      for (const source of sources) yield { kind: "source", source };
    }
  }

  const all = crumbs(text, way === "quick" ? 7 : 5);
  const enough = mishap === "breaks" || mishap === "cut" ? Math.ceil(all.length * 0.4) : all.length;
  let written = 0;
  for (const crumb of all.slice(0, enough)) {
    yield { kind: "text", text: crumb };
    written += count(crumb);
    await wait(38 * slow, signal);
  }
  // Without an end, as when somebody pulls the plug.
  if (mishap === "breaks") return;

  const read =
    messages.reduce((sum, each) => sum + count(each.text), 0) +
    sources.reduce((sum, { quote = "" }) => sum + count(quote), 0);
  yield { kind: "used", read, written };
  if (mishap === "cut") {
    yield { kind: "end", why: "length" };
    return;
  }
  if (prepared?.saves && !leave && before === 0) {
    yield { kind: "request", request: { id: "save", tool: "save-file", ...prepared.saves } };
    yield { kind: "end", why: "request" };
    return;
  }
  yield { kind: "end", why: "done" };
}

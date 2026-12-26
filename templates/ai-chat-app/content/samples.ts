import { wholeAnswer } from "@/lib/pretend";
import { turnsOf } from "@/lib/tree";
import type { Answer, Chat, Entry, Question } from "@/lib/types";

/*
 * The conversations that are there when somebody opens the app for the first time. They are invented, marked with the
 * word Sample in the list, and can be deleted like any other. Return an empty list to begin without any.
 */

/** A question from lib/pretend/answers.ts, or one with an answer of its own. */
type Said =
  | string
  | {
      id: string;
      /** Ways in which it was put before, each with its answer. */
      earlier?: { ask: string; text: string };
      /** Asked for twice: the shorter answer is a second version. */
      twice?: boolean;
      /** Stopped after so many letters. */
      stopped?: number;
      thorough?: boolean;
    };

interface Sample {
  id: string;
  title: string;
  /** How long ago the last question was asked, in minutes. */
  ago: number;
  pinned?: boolean;
  said: readonly Said[];
}

const HOUR = 60;
const DAY = 24 * HOUR;

const samples: readonly Sample[] = [
  {
    id: "sample-pressing",
    title: "Our first pressing day",
    ago: 35,
    pinned: true,
    said: [
      { id: "juice", thorough: true },
      "evening",
      "rest",
      {
        id: "windfalls",
        earlier: {
          ask: "Windfalls?",
          text: "Do you want to know whether they can go into the juice, or what else can be done with them? For the juice there are three rules in the handbook. For the rest there are the sheep and the compost.",
        },
      },
      { id: "mixing", twice: true, thorough: true },
      "brown",
      "keeping",
      { id: "rota", thorough: true },
      { id: "script", thorough: true },
      "sheet",
      "pomace",
      "cleaning",
      "invitation",
      "forgotten",
    ],
  },
  {
    id: "sample-year",
    title: "The orchard year for a newcomer",
    ago: 5 * HOUR,
    said: [{ id: "year", thorough: true }, "moths"],
  },
  {
    id: "sample-plums",
    title: "Why plums are pruned in summer",
    ago: DAY + 2 * HOUR,
    said: ["plums"],
  },
  { id: "sample-letter", title: "Letter about the footpath", ago: 3 * DAY, said: ["letter"] },
  {
    id: "sample-plan",
    title: "Picking plan",
    ago: 6 * DAY,
    said: [{ id: "plan", thorough: true }],
  },
  {
    id: "sample-cellar",
    title: "Bottles for the cellar",
    ago: 19 * DAY,
    said: [{ id: "keeping", stopped: 610 }],
  },
];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

function chatOf({ id, title, ago, pinned, said }: Sample, now: number): Chat {
  const entries: Entry[] = [];
  let at = now - (ago + said.length * 4) * 60_000;
  let after: string | null = null;

  const ask = (text: string): Question => {
    at += 2 * 60_000;
    const question: Question = {
      id: `${id}-${entries.length}`,
      from: "you",
      after,
      at,
      text,
      files: [],
    };
    entries.push(question);
    return question;
  };
  const answer = (question: Question, own: Partial<Answer> & { text: string }): Answer => {
    at += 60_000;
    const made: Answer = {
      id: `${id}-${entries.length}`,
      from: "assistant",
      after: question.id,
      at,
      state: "done",
      way: "quick",
      used: { read: 180 + words(question.text), written: words(own.text) },
      ...own,
    };
    entries.push(made);
    return made;
  };

  for (const each of said) {
    const {
      id: name,
      earlier,
      twice,
      stopped,
      thorough,
    } = typeof each === "string" ? { id: each } : each;
    if (earlier) answer(ask(earlier.ask), { text: earlier.text });
    const whole = wholeAnswer(name);
    const question = ask(whole.ask);
    const rest: Partial<Answer> = {
      sources: whole.sources,
      ...(thorough && {
        way: "thorough",
        thought: whole.thought,
        thinking: { from: at, to: at + 4_000 + (whole.thought?.length ?? 0) * 12 },
      }),
    };
    const last = answer(question, {
      ...rest,
      text: stopped ? whole.text.slice(0, stopped) : whole.text,
      ...(stopped && { state: "stopped" }),
      ...(whole.saves && {
        request: { id: "save", tool: "save-file", ...whole.saves, given: false },
        text: `${whole.text}\n\nThen I leave it at that. The table above can be copied as it is.`,
      }),
    });
    if (twice) answer(question, { ...rest, text: wholeAnswer(name, true).text });
    after = twice ? (entries.at(-1)?.id ?? last.id) : last.id;
  }

  const chat: Chat = {
    id,
    title,
    named: true,
    changed: at,
    sample: true,
    ...(pinned && { pinned }),
    questions: 0,
    entries,
    shown: {},
  };
  return { ...chat, questions: turnsOf(chat).length };
}

export const sampleChats = (now: number): Chat[] => samples.map((sample) => chatOf(sample, now));

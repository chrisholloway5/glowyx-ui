"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Chat, Part, Summary, Turn } from "./ai-chat-types";

/** An answer that was written beforehand. */
export interface SampleAnswer {
  /** It is given to questions with one of these words. */
  when: readonly string[];
  /** What a conversation is called that begins with it. */
  title: string;
  parts: readonly Part[];
}
export interface SampleChat extends Omit<Summary, "status"> {
  messages: readonly (Omit<Turn, "version"> & {
    /** How an answer goes on that was stopped. */
    rest?: readonly Part[];
  })[];
}
export interface Sample {
  /** Stands before each answer, so that nobody takes it for a real one. */
  intro: string;
  answers: readonly SampleAnswer[];
  /** The answer to all other questions. */
  otherwise: readonly Part[];
  chats: readonly SampleChat[];
  /** The id of the one that is open at first. Default: a new one. */
  open?: string;
}

interface Kept extends Omit<Turn, "version"> {
  /** What is still to come of it. */
  rest?: readonly Part[] | undefined;
  /** Whether the first of the rest goes on with the last part that is there. */
  isBegun?: boolean;
  /** How many steps nothing happens for. */
  wait?: number;
  /** Its versions, each with what followed. The place of the open one is empty. */
  ways?: readonly (readonly Kept[])[];
  way?: number;
}
interface Talk extends Omit<Summary, "status"> {
  turns: readonly Kept[];
}
interface State {
  talks: readonly Talk[];
  gone: readonly Talk[];
  open: string | null;
}

const DAY = 86_400_000;
/** So many milliseconds between two steps, with two words in each. */
const PACE = 60;

/** The next words of an answer, or the next thing it does. */
function advance(turn: Kept): Kept {
  if (turn.wait) return { ...turn, wait: turn.wait - 1 };
  const [next, ...others] = turn.rest ?? [];
  if (!next) return { ...turn, status: "done", rest: undefined };
  const { parts, isBegun } = turn;
  const before = isBegun ? parts.slice(0, -1) : parts;
  const last = isBegun ? parts.at(-1) : undefined;
  if (next.type === "text" || next.type === "reasoning") {
    const [words = next.text] = /^\s*(?:\S+\s*){1,2}/.exec(next.text) ?? [];
    const left = next.text.slice(words.length);
    const text = (last?.type === next.type ? last.text : "") + words;
    const part: Part =
      next.type === "text"
        ? { ...next, text }
        : { ...next, text, status: left ? "running" : "done" };
    return {
      ...turn,
      status: "running",
      parts: [...before, part],
      isBegun: Boolean(left),
      rest: left ? [{ ...next, text: left }, ...others] : others,
    };
  }
  if (next.type === "tool" && !isBegun) {
    const { name, title, input } = next;
    const part: Part = { type: "tool", name, title, input, status: "running" };
    return { ...turn, status: "running", parts: [...parts, part], isBegun: true, wait: 20 };
  }
  const isEnd = next.type === "notice" && (next.kind === "error" || next.kind === "limit");
  return {
    ...turn,
    status: isEnd ? "error" : "running",
    parts: [...before, next],
    isBegun: false,
    rest: isEnd ? undefined : others,
  };
}

const isRunning = ({ status }: Pick<Turn, "status">) =>
  status === "pending" || status === "running";
const isAtWork = (talk: Talk) => talk.turns.some(isRunning);
const stopped = (turns: readonly Kept[]) =>
  turns.map((turn) => (isRunning(turn) ? { ...turn, status: "stopped" as const } : turn));

/** Puts another version in the place of a turn and of all that follows it. */
function anew(turns: readonly Kept[], at: number, others: readonly Kept[]): readonly Kept[] {
  const [head, ...tail] = turns.slice(at);
  const [first, ...rest] = others;
  if (!head || !first) return turns;
  const { ways = [[]], way = 0, ...bare } = head;
  const all = ways.map((one, index) => (index === way ? stopped([bare, ...tail]) : one));
  return [...turns.slice(0, at), { ...first, ways: [...all, []], way: all.length }, ...rest];
}

/** Goes back to a version that is there. */
function shownAt(turns: readonly Kept[], at: number, index: number): readonly Kept[] {
  const [head, ...tail] = turns.slice(at);
  const [first, ...rest] = head?.ways?.[index] ?? [];
  if (!head || !first) return turns;
  const { ways = [], way, ...bare } = head;
  const all = ways.map((one, place) =>
    place === way ? stopped([bare, ...tail]) : place === index ? [] : one,
  );
  return [...turns.slice(0, at), { ...first, ways: all, way: index }, ...rest];
}

/**
 * An assistant that answers with what the data file holds. Nothing leaves the page, and nothing is kept. Once
 * yours is there, this file can go.
 */
export function useSampleChat(sample: Sample): Chat {
  const [state, setState] = useState<State>(() => ({
    talks: sample.chats.map(({ messages, ...talk }) => ({
      ...talk,
      turns: messages.map((turn) => ({ ...turn, isBegun: Boolean(turn.rest) })),
    })),
    gone: [],
    open: sample.open ?? null,
  }));
  const count = useRef(0);
  const { talks, open } = state;

  const isBusy = talks.some(isAtWork);
  useEffect(() => {
    if (!isBusy) return;
    const timer = setInterval(() => {
      setState((now) => ({
        ...now,
        talks: now.talks.map((talk) =>
          isAtWork(talk)
            ? { ...talk, turns: talk.turns.map((turn) => (isRunning(turn) ? advance(turn) : turn)) }
            : talk,
        ),
      }));
    }, PACE);
    return () => clearInterval(timer);
  }, [isBusy]);

  const actions = useMemo(() => {
    const newId = () => {
      count.current += 1;
      return `sample-${count.current}`;
    };
    const answerTo = (question: string) => {
      const asked = question.toLowerCase();
      const found = sample.answers.find(({ when }) => when.some((word) => asked.includes(word)));
      const intro: Part = { type: "text", text: sample.intro };
      return { title: found?.title, parts: [intro, ...(found?.parts ?? sample.otherwise)] };
    };
    const turnsFor = (text: string, files: readonly Part[]): readonly [Kept, Kept] => {
      const createdAt = Date.now();
      return [
        {
          id: newId(),
          from: "user",
          status: "done",
          createdAt,
          parts: [...files, { type: "text", text }],
        },
        {
          id: newId(),
          from: "assistant",
          status: "pending",
          createdAt,
          parts: [],
          rest: answerTo(text).parts,
          wait: 12,
        },
      ];
    };
    /** Changes the turns of the open conversation. */
    const change = (how: (turns: readonly Kept[]) => readonly Kept[]) =>
      setState((now) => ({
        ...now,
        talks: now.talks.map((talk) =>
          talk.id === now.open ? { ...talk, turns: how(talk.turns) } : talk,
        ),
      }));
    const textOf = (turn: Kept | undefined) =>
      turn?.parts.flatMap((part) => (part.type === "text" ? part.text : [])).join("\n\n") ?? "";

    return {
      send: (text, files) => {
        const turns = turnsFor(
          text,
          files.map(({ name, size, type }) => ({ type: "file", name, size, mediaType: type })),
        );
        const id = newId();
        const title = answerTo(text).title ?? text.slice(0, 60);
        const updatedAt = Date.now();
        setState((now) => {
          const talk = now.talks.find((one) => one.id === now.open);
          const next: Talk = talk
            ? { ...talk, updatedAt, turns: [...talk.turns, ...turns] }
            : { id, title, updatedAt, turns };
          return {
            ...now,
            open: next.id,
            talks: [next, ...now.talks.filter((one) => one !== talk)],
          };
        });
      },
      stop: () => change(stopped),
      resume: () =>
        change((turns) =>
          turns.map((turn, at) =>
            at === turns.length - 1 && turn.status === "stopped"
              ? { ...turn, status: "running" }
              : turn,
          ),
        ),
      retry: (id) => {
        const [, answer] = turnsFor("", []);
        change((turns) => {
          const at = turns.findIndex((turn) => turn.id === id);
          return anew(turns, at, [{ ...answer, rest: answerTo(textOf(turns[at - 1])).parts }]);
        });
      },
      edit: (id, text) => {
        const [question, answer] = turnsFor(text, []);
        change((turns) => {
          const at = turns.findIndex((turn) => turn.id === id);
          const files = turns[at]?.parts.filter(({ type }) => type === "file") ?? [];
          return anew(turns, at, [{ ...question, parts: [...files, ...question.parts] }, answer]);
        });
      },
      showVersion: (id, index) =>
        change((turns) =>
          shownAt(
            turns,
            turns.findIndex((turn) => turn.id === id),
            index,
          ),
        ),
      openChat: (id) => setState((now) => ({ ...now, open: id })),
      newChat: () => setState((now) => ({ ...now, open: null })),
      renameChat: (id, title) =>
        setState((now) => ({
          ...now,
          talks: now.talks.map((talk) => (talk.id === id ? { ...talk, title } : talk)),
        })),
      deleteChat: (id) =>
        setState((now) => ({
          open: now.open === id ? null : now.open,
          talks: now.talks.filter((talk) => talk.id !== id),
          gone: [...now.gone, ...now.talks.filter((talk) => talk.id === id)],
        })),
      restoreChat: (id) =>
        setState((now) => ({
          ...now,
          talks: [...now.talks, ...now.gone.filter((talk) => talk.id === id)].sort(
            (one, other) => other.updatedAt - one.updatedAt,
          ),
          gone: now.gone.filter((talk) => talk.id !== id),
        })),
    } satisfies Partial<Chat>;
  }, [sample]);

  // The days of the sample come along with the calendar, so that "Yesterday" stays yesterday.
  const newest = Math.max(0, ...sample.chats.map(({ updatedAt }) => updatedAt));
  const arrival = useArrival(newest);
  const later = Math.max(0, Math.floor((arrival - newest) / DAY)) * DAY;

  /** A turn stays the same object for as long as nothing changes in it. */
  const drawn = useMemo(() => new WeakMap<Kept, Turn>(), []);
  return useMemo(() => {
    const day = (time: number) => (time <= newest ? time + later : time);
    const asTurn = (kept: Kept): Turn => {
      const known = drawn.get(kept);
      if (known?.createdAt === day(kept.createdAt)) return known;
      const { id, from, parts, status, createdAt, ways, way = 0 } = kept;
      const turn: Turn = { id, from, parts, status, createdAt: day(createdAt) };
      if (ways) turn.version = { index: way, count: ways.length };
      drawn.set(kept, turn);
      return turn;
    };
    const turns = talks.find(({ id }) => id === open)?.turns ?? [];
    return {
      ...actions,
      messages: turns.map(asTurn),
      status: statusOf(turns.at(-1)?.status),
      chats: talks.map(({ id, title, updatedAt, turns: all }) => ({
        id,
        title,
        updatedAt: day(updatedAt),
        status: all.some(isRunning) ? "running" : "done",
      })),
      chatId: open,
    };
  }, [actions, drawn, later, newest, open, talks]);
}

function statusOf(last: Turn["status"] | undefined): Chat["status"] {
  if (last === "pending") return "submitted";
  if (last === "running") return "streaming";
  return last === "error" ? "error" : "idle";
}

const never = () => () => {};
let arrived: number | undefined;

/** When the page was opened. On a server, and until the page is hydrated, it is `before`. */
const useArrival = (before: number) =>
  useSyncExternalStore(
    never,
    () => {
      arrived ??= Date.now();
      return arrived;
    },
    () => before,
  );

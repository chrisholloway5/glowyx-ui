"use client";

import { findText } from "glowyx-ui";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Desk, DocFile, Passage, Turn } from "./ai-documents-types";

export interface Sample {
  files: readonly DocFile[];
  turns: readonly Turn[];
  /** Stands before each new answer, so that nobody takes it for a real one. */
  intro: string;
  /** The first with a word in `when` that stands in the question is given. */
  answers: readonly { when: readonly string[]; text: string; passages: readonly Passage[] }[];
  /** What it says when nothing in the ticked files fits. */
  missing: string;
  /** What it says to all other questions, before the paragraph that has most of their words. */
  nearest: (question: string) => string;
  /** Why a file that isn't plain text can't be read. */
  unreadable: string;
}

interface Kept extends Turn {
  /** What is still to come of its text. */
  rest?: string;
}

const DAY = 86_400_000;
/** So many milliseconds between two steps of an answer, with two words in each. */
const PACE = 60;
/** And between two of a file that is being read. */
const READING_PACE = 1000;
const never = () => () => {};
let arrived: number | undefined;

/** The same turn for the page as long as nothing in it changes, so that it isn't drawn anew. */
const drawn = new WeakMap<Kept, Turn>();

const isRunning = ({ status }: Turn) => status === "pending" || status === "running";

function advance(turn: Kept): Kept {
  if (!isRunning(turn)) return turn;
  const { rest = "", text } = turn;
  const [words = rest] = /^\s*(?:\S+\s*){1,2}/.exec(rest) ?? [];
  const left = rest.slice(words.length);
  return { ...turn, text: text + words, rest: left, status: left ? "running" : "done" };
}

const readOn = (file: DocFile): DocFile => {
  if (file.status !== "reading" || file.progress === undefined) return file;
  const progress = file.progress + 7;
  return progress < 100 ? { ...file, progress } : { ...file, status: "ready", progress: undefined };
};

/** The paragraph that has the most words of a question. */
function nearestTo(question: string, files: readonly DocFile[]): Passage | undefined {
  const words = question.match(/[\p{L}\p{N}]{4,}/gu) ?? [];
  let best: Passage | undefined;
  let most = 0;
  for (const { id, name, pages = [] } of files) {
    for (const [at, page] of pages.entries()) {
      for (const paragraph of page.split(/\n\s*\n/)) {
        const found = words.filter((word) => findText(paragraph, word, { limit: 1 }).length > 0);
        if (found.length <= most) continue;
        most = found.length;
        best = { index: 1, file: id, name, page: at + 1, quote: paragraph.trim() };
      }
    }
  }
  return best;
}

/** About as much as stands on a sheet, cut between two paragraphs. */
function pagesOf(text: string): string[] {
  const pages = [""];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const last = pages.at(-1) ?? "";
    if (last && last.length + paragraph.length > 2000) pages.push(paragraph);
    else pages[pages.length - 1] = last ? `${last}\n\n${paragraph}` : paragraph;
  }
  return pages;
}

/**
 * Files and answers that were written beforehand. A file of plain text that somebody adds is read in the
 * browser, and nothing leaves the page. Once yours are there, this file can go.
 */
export function useSampleDesk(sample: Sample): Desk {
  const [files, setFiles] = useState(sample.files);
  const [gone, setGone] = useState<readonly DocFile[]>([]);
  const [turns, setTurns] = useState<readonly Kept[]>(sample.turns);
  const count = useRef(0);
  const last = turns.at(-1);
  const isBusy = last !== undefined && isRunning(last);
  const isReading = files.some(({ status, progress }) => status === "reading" && progress);

  useEffect(() => {
    if (!isBusy) return;
    const timer = setInterval(() => setTurns((all) => all.map(advance)), PACE);
    return () => clearInterval(timer);
  }, [isBusy]);
  useEffect(() => {
    if (!isReading) return;
    const timer = setInterval(() => setFiles((all) => all.map(readOn)), READING_PACE);
    return () => clearInterval(timer);
  }, [isReading]);

  // The days of the sample come along with the calendar.
  const newest = Math.max(0, ...sample.turns.map(({ createdAt }) => createdAt));
  const arrival = useSyncExternalStore(
    never,
    () => {
      arrived ??= Date.now();
      return arrived;
    },
    () => newest,
  );
  const later = newest && Math.max(0, Math.floor((arrival - newest) / DAY)) * DAY;

  const day = useCallback(
    (time: number) => (time <= newest ? time + later : time),
    [later, newest],
  );
  const shown = useMemo(
    () =>
      files.map((file) => (file.changedAt ? { ...file, changedAt: day(file.changedAt) } : file)),
    [day, files],
  );

  return useMemo(() => {
    const newId = () => {
      count.current += 1;
      return `sample-${count.current}`;
    };
    const answerTo = (question: string, ids: readonly string[]): Kept => {
      const asked = question.toLowerCase();
      const ticked = files.filter(({ id }) => ids.includes(id));
      const known = sample.answers.find(({ when }) => when.some((word) => asked.includes(word)));
      const isThere = known?.passages.every(({ file }) => ids.includes(file));
      const near = known ? undefined : nearestTo(question, ticked);
      return {
        id: newId(),
        from: "assistant",
        status: "pending",
        createdAt: Date.now(),
        files: ids.length,
        text: "",
        rest:
          sample.intro +
          (isThere && known ? known.text : near ? sample.nearest(question) : sample.missing),
        passages: isThere ? known?.passages : near && [near],
      };
    };
    const read = async (id: string, file: File) => {
      const isText = /^text\//.test(file.type) || /\.(txt|md)$/i.test(file.name);
      let next: Partial<DocFile> = { status: "failed", error: sample.unreadable };
      if (isText) {
        const pages = await file.text().then(pagesOf, () => null);
        if (pages) next = { status: "ready", pages };
      }
      setFiles((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
    };
    const asTurn = (kept: Kept): Turn => {
      const createdAt = day(kept.createdAt);
      const known = drawn.get(kept);
      if (known?.createdAt === createdAt) return known;
      // A passage comes with the number that points to it.
      const passages = isRunning(kept)
        ? kept.passages?.filter(({ index }) => kept.text.includes(`[^${index}]`))
        : kept.passages;
      const turn = { ...kept, createdAt, passages };
      drawn.set(kept, turn);
      return turn;
    };

    return {
      files: shown,
      addFiles: (chosen) => {
        for (const file of chosen) {
          const id = newId();
          const { name, size, type } = file;
          setFiles((all) => [{ id, name, size, mediaType: type, status: "reading" }, ...all]);
          void read(id, file);
        }
      },
      removeFile: (id) => {
        setGone((all) => [...all, ...files.filter((file) => file.id === id)]);
        setFiles((all) => all.filter((file) => file.id !== id));
      },
      restoreFile: (id) => {
        setFiles((all) => [...gone.filter((file) => file.id === id), ...all]);
        setGone((all) => all.filter((file) => file.id !== id));
      },
      turns: turns.map(asTurn),
      status:
        last?.status === "pending"
          ? "submitted"
          : isBusy
            ? "streaming"
            : last?.status === "error"
              ? "error"
              : "idle",
      ask: (question, ids) => {
        const asked: Kept = {
          id: newId(),
          from: "user",
          status: "done",
          createdAt: Date.now(),
          text: question,
        };
        const answer = answerTo(question, ids);
        setTurns((all) => [...all, asked, answer]);
      },
      stop: () =>
        setTurns((all) =>
          all.map((turn) => (isRunning(turn) ? { ...turn, status: "stopped" } : turn)),
        ),
      retry: (id, ids) => {
        const at = turns.findIndex((turn) => turn.id === id);
        const question = turns[at - 1]?.text ?? "";
        const answer = answerTo(question, ids);
        setTurns((all) => all.map((turn) => (turn.id === id ? answer : turn)));
      },
    };
  }, [day, files, gone, isBusy, last, sample, shown, turns]);
}

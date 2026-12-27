"use client";

import { type FormResult, secondsToWait } from "glowyx-ui";
import { useRef, useState } from "react";
import type { Appearance, labels as ourLabels } from "./settings-appearance-data";

type Part = Partial<Appearance>;

/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer = Promise<FormResult<never> | void> | void;

export interface Where {
  /** Whether it goes into the account, or stays in this browser. */
  isEverywhere: boolean;
  /**
   * What was chosen here, and what an earlier answer refused. Save this and nothing else: the rest may
   * have been changed in another tab, or on another device, since this page was opened.
   */
  change: Part;
  /**
   * Settled once the choice before has its answer, or after 20 seconds without one. Show the new look at once,
   * and wait for this before you save: of two on the way at the same time the older one could arrive last.
   */
  earlier: Promise<unknown>;
}

interface Options {
  appearance: Appearance;
  isEverywhere: boolean | null;
  onChange: ((next: Appearance, where: Where) => Answer) | undefined;
  labels: typeof ourLabels;
}

/** After this long nobody waits for an answer any more, in milliseconds. */
const LONGEST = 20_000;

/** Settled with the answer, or once it takes too long. */
const inTime = (answer: Promise<unknown>) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, LONGEST);
    const end = () => {
      clearTimeout(timer);
      resolve();
    };
    answer.then(end, end);
  });

const keysOf = (part: Part) => Object.keys(part) as (keyof Appearance)[];

const without = (part: Part, isOut: (key: keyof Appearance) => boolean): Part =>
  Object.fromEntries(Object.entries(part).filter(([key]) => !isOut(key as keyof Appearance)));

/** Why it wasn't kept, in words. */
const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: typeof ourLabels,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? labels.notSaved : labels.wait);

/**
 * What was chosen here lies over what the page hands in, each setting for itself. It is over once the
 * page says something newer of that setting: another tab, another device, or a button elsewhere.
 */
export function useChoices({ appearance, isEverywhere, onChange, labels }: Options) {
  const [here, setHere] = useState({ of: appearance, own: {} as Part, unsaved: {} as Part });
  const newer = keysOf(appearance).filter((key) => here.of[key] !== appearance[key]);
  if (newer.length > 0) {
    setHere({
      of: appearance,
      own: without(here.own, (key) => newer.includes(key)),
      // The page may only be repeating what was chosen here.
      unsaved: without(
        here.unsaved,
        (key) => newer.includes(key) && here.unsaved[key] !== appearance[key],
      ),
    });
  }
  const [place, setPlace] = useState({ of: isEverywhere, is: isEverywhere });
  if (place.of !== isEverywhere) setPlace({ of: isEverywhere, is: isEverywhere });

  const known: Appearance = { ...appearance, ...here.own };
  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  /** Which button is waiting: that of a choice needs no sign, since the look has changed already. */
  const [isAgain, setIsAgain] = useState(false);
  /** Counts what was saved with "Save again", whose button goes then. */
  const [saved, setSaved] = useState(0);
  const turn = useRef(0);
  /** What was chosen before has its answer. */
  const line = useRef<Promise<unknown>>(Promise.resolve());

  const save = async (part: Part, where: boolean | null, words = "", again = false) => {
    const change = { ...here.unsaved, ...part };
    setHere((before) => ({
      ...before,
      own: { ...before.own, ...part },
      unsaved: onChange ? { ...before.unsaved, ...part } : {},
    }));
    setPlace(({ of }) => ({ of, is: where }));
    setProblem(null);
    if (!onChange) {
      setSaid(labels.sample);
      return;
    }
    setSaid(words);
    setIsAgain(again);
    turn.current += 1;
    const mine = turn.current;
    const earlier = line.current;
    // It runs at once, as the look changes with it.
    const asked = (async () =>
      onChange({ ...known, ...part }, { isEverywhere: where === true, change, earlier }))();
    line.current = earlier.then(() => inTime(asked));
    let answer: Awaited<Answer>;
    try {
      answer = await asked;
    } catch {
      answer = { ok: false };
    }
    if (!answer || answer.ok) {
      setHere((before) => ({
        ...before,
        unsaved: without(before.unsaved, (key) => before.unsaved[key] === change[key]),
      }));
    }
    // Another choice has been made meanwhile. It took along what wasn't saved, and its answer counts.
    if (mine !== turn.current) return;
    setIsAgain(false);
    if (answer && !answer.ok) {
      if (answer.canceled) return;
      setSaid("");
      setProblem(whyNot(answer, labels));
    } else if (again) {
      setSaid(labels.saved);
      setSaved((count) => count + 1);
    }
  };

  const hasUnsaved = keysOf(here.unsaved).length > 0;
  return {
    known,
    isEverywhere: place.is,
    said,
    /** Nothing is wrong any more once the page has said something newer of all that wasn't saved. */
    problem: hasUnsaved ? problem : null,
    isAgain,
    saved,
    choose: (part: Part) => save(part, place.is),
    /** In another place all of it is new. */
    keepIn: (where: boolean) => save(known, where),
    startOver: (defaults: Appearance) => save(defaults, place.is, labels.wasReset),
    again: () => save({}, place.is, "", true),
  };
}

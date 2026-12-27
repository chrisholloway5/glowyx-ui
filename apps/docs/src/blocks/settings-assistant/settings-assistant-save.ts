"use client";

import { type FormResult, secondsToWait } from "glowyx-ui";
import { useRef, useState } from "react";
import type { AssistantSettings, labels as ourLabels } from "./settings-assistant-data";

type Labels = typeof ourLabels;

/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
export type Answer<Data = never> = Promise<FormResult<Data> | void>;

export interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

export interface AssistantActions {
  /**
   * Only what has changed. Of the tools too: the others may have been changed in another tab. Refuse
   * "always" for one that deletes, sends or pays, as this page offers it to nobody.
   */
  save: (change: Partial<AssistantSettings>, options: Options) => Answer;
  /** One answer to the question of the sample, by instructions that aren't saved. */
  tryIt: (
    words: Pick<AssistantSettings, "about" | "manner">,
    options: Options,
  ) => Promise<FormResult<{ answer: string }>>;
  /** Another text for something that it remembers. */
  change: (id: string, text: string, options: Options) => Answer;
  forget: (id: string, options: Options) => Answer;
  forgetAll: (options: Options) => Answer;
}

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
export const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: Labels,
  offline: string = labels.offline,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? offline : labels.wait);

/** Whether the focus is nowhere, since what was pressed has gone. Whoever is elsewhere stays there. */
export const isFocusLost = () => {
  const { activeElement, body } = document;
  return !activeElement || activeElement === body;
};

/** One setting that was changed here. */
interface Own {
  is: unknown;
  /** What your server has, as far as this page knows. */
  sure: unknown;
  /** What the page said when it was changed. */
  of: unknown;
}

/**
 * Settings that are saved as they are changed, each for itself. One goes back when it is refused, and
 * is over once the page says something newer of it, as another tab may have changed it.
 */
export function useSaved<Values extends object>(
  given: Values,
  save: (change: Partial<Values>) => Answer,
  labels: Labels,
  /** What is said once it has worked. */
  wordsFor: (key: keyof Values, value: unknown) => string,
) {
  type Key = keyof Values & string;
  const [own, setOwn] = useState<Readonly<Record<string, Own>>>({});
  const isOver = ([key, { of }]: [string, Own]) => of !== given[key as Key];
  if (Object.entries(own).some(isOver)) {
    setOwn(Object.fromEntries(Object.entries(own).filter((one) => !isOver(one))));
  }
  const [said, setSaid] = useState<{ key: string; text: string; isWrong: boolean }>();
  /** Counts the changes of each: only the answer to the last one says what is chosen. */
  const turns = useRef<Record<string, number>>({});

  const now = {
    ...given,
    ...Object.fromEntries(Object.entries(own).map(([key, { is }]) => [key, is])),
  } as Values;

  const set = async <Name extends Key>(key: Name, value: Values[Name]) => {
    const turn = (turns.current[key] ?? 0) + 1;
    turns.current[key] = turn;
    const mend = (change: (last: Own) => Own) =>
      setOwn((all) => (all[key] ? { ...all, [key]: change(all[key]) } : all));
    setOwn((all) => ({
      ...all,
      [key]: { is: value, sure: all[key] ? all[key].sure : given[key], of: given[key] },
    }));
    setSaid(undefined);
    let answer: Awaited<Answer>;
    try {
      answer = await save({ [key]: value } as unknown as Partial<Values>);
    } catch {
      answer = { ok: false };
    }
    const isLast = turns.current[key] === turn;
    if (!answer || answer.ok) {
      mend((last) => ({ ...last, sure: value }));
      if (isLast) setSaid({ key, text: wordsFor(key, value), isWrong: false });
      return;
    }
    if (!isLast) return;
    mend((last) => ({ ...last, is: last.sure }));
    if (!answer.canceled) setSaid({ key, text: whyNot(answer, labels), isWrong: true });
  };

  return { now, set, said };
}

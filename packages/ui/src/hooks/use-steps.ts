"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type StepStatus = "done" | "current" | "upcoming";

export interface UseStepsOptions<Step extends string = string> {
  /** The steps by name, in their order. */
  steps: readonly Step[];
  /** The current step, when you keep it yourself. */
  value?: Step | undefined;
  /** The step to begin with, when the hook keeps it. Default: the first. */
  defaultValue?: Step | undefined;
  /** Called with the step people go to, and with the one that takes over when the current step is gone. */
  onValueChange?: ((value: Step) => void) | undefined;
  /** The steps that are done. Without it, every step before the current one is. */
  completed?: readonly string[] | undefined;
  /** Whether people may go forward only as far as the first step that isn't done. Default `false`. */
  linear?: boolean | undefined;
}

export interface UseStepsReturn<Step extends string = string> {
  /** The current step, or `undefined` while the list is empty. */
  value: Step | undefined;
  /** The current step's place, from 0, or -1 while the list is empty. */
  index: number;
  count: number;
  isFirst: boolean;
  isLast: boolean;
  /** Where a step stands. The current one is `"current"`, also when it is done. */
  status: (step: string) => StepStatus;
  /** Whether people may go to a step from here. */
  canGoTo: (step: string) => boolean;
  /** Goes to a step, if people may. */
  goTo: (step: string) => void;
  /** Goes one step on, `linear` or not: calling it says that this step is finished. */
  next: () => void;
  previous: () => void;
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((step, i) => step === b[i]);

/**
 * Keeps the place in a list of steps: which one people are at, what is done and where they may go.
 * It draws nothing. Controlled with `value`, or on its own from `defaultValue`.
 */
export function useSteps<Step extends string>({
  steps,
  value,
  defaultValue,
  onValueChange,
  completed,
  linear = false,
}: UseStepsOptions<Step>): UseStepsReturn<Step> {
  const [own, setOwn] = useState(defaultValue);
  const asked = value === undefined ? own : value;
  const found = asked === undefined ? -1 : steps.indexOf(asked);

  // The last list that held the current step: once the step is gone, only this says what was before it.
  const [known, setKnown] = useState(steps);
  if (found >= 0 && !sameList(known, steps)) setKnown(steps);

  let index = found;
  if (index < 0 && steps.length > 0) {
    const before = asked === undefined ? [] : known.slice(0, Math.max(0, known.indexOf(asked)));
    const nearest = before.reverse().find((step) => steps.includes(step));
    // Where nothing before it is left, it begins again at the first.
    index = nearest === undefined ? 0 : steps.indexOf(nearest);
  }
  const current = steps[index];
  const lost = asked !== undefined && found < 0 ? current : undefined;

  const isDone = (at: number) =>
    completed ? completed.includes(steps[at] as string) : at >= 0 && at < index;
  const canGoTo = (step: string) => {
    const at = steps.indexOf(step as Step);
    if (at < 0) return false;
    if (!linear || at <= index) return true;
    return steps.slice(0, at).every((_, i) => isDone(i));
  };

  // Read when they are called, so that `await save(); next()` goes on from where people are by then.
  const latest = useRef({ steps, index, canGoTo, onValueChange });
  useEffect(() => {
    latest.current = { steps, index, canGoTo, onValueChange };
  });

  const go = useCallback((step: Step | undefined) => {
    const now = latest.current;
    if (step === undefined || step === now.steps[now.index]) return;
    setOwn(step);
    now.onValueChange?.(step);
  }, []);
  const goTo = useCallback(
    (step: string) => {
      if (latest.current.canGoTo(step)) go(step as Step);
    },
    [go],
  );
  const next = useCallback(() => go(latest.current.steps[latest.current.index + 1]), [go]);
  const previous = useCallback(() => go(latest.current.steps[latest.current.index - 1]), [go]);

  // Said once for each step that is gone, also when nobody acts on it.
  const said = useRef<string | undefined>(undefined);
  useEffect(() => {
    const gone = lost === undefined ? undefined : asked;
    if (gone === said.current) return;
    said.current = gone;
    if (lost === undefined) return;
    // eslint-disable-next-line -- only an effect knows it
    setOwn(lost);
    latest.current.onValueChange?.(lost);
  }, [asked, lost]);

  return {
    value: current,
    index,
    count: steps.length,
    isFirst: index === 0,
    isLast: index >= 0 && index === steps.length - 1,
    status: (step) => {
      const at = steps.indexOf(step as Step);
      if (at >= 0 && at === index) return "current";
      return at >= 0 && isDone(at) ? "done" : "upcoming";
    },
    canGoTo,
    goTo,
    next,
    previous,
  };
}

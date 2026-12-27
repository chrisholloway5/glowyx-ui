/** One stretch of time in a round, such as 40 seconds of work. */
export interface IntervalPlanPhase {
  seconds: number;
  only?: "first" | "last" | "between" | undefined;
}

export interface IntervalStep<Phase> {
  /** `null` for the seconds to get ready. */
  phase: Phase | null;
  /** 1 for the first. `null` for what comes once, before or after the rounds. */
  round: number | null;
  /** The first phase of its round. */
  opensRound: boolean;
  /** In seconds from the start of the whole. */
  start: number;
  end: number;
}

/** So many rounds that a wrong number doesn't stop the page. */
const MOST = 999;

const whole = (value: number, least: number) =>
  Number.isFinite(value) ? Math.max(least, Math.round(value)) : least;

/** All that comes, one after the other. What takes no time is left out. */
export function planSteps<Phase extends IntervalPlanPhase>(
  phases: readonly Phase[],
  rounds: number,
  countIn: number,
): IntervalStep<Phase>[] {
  const steps: IntervalStep<Phase>[] = [];
  let at = 0;
  let opened = 0;
  const add = (phase: Phase | null, round: number | null, seconds: number) => {
    const length = whole(seconds, 0);
    if (length === 0) return;
    const opensRound = round !== null && round !== opened;
    if (round !== null) opened = round;
    steps.push({ phase, round, opensRound, start: at, end: at + length });
    at += length;
  };
  add(null, null, countIn);
  const count = Math.min(MOST, whole(rounds, 1));
  for (let round = 1; round <= count; round++) {
    for (const phase of phases) {
      const { only, seconds } = phase;
      if (only === "first" ? round > 1 : only === "last" ? round < count : false) continue;
      if (only === "between" && round === count) continue;
      add(phase, only === "first" || only === "last" ? null : round, seconds);
    }
  }
  // Nobody gets ready for nothing.
  return steps.some(({ phase }) => phase) ? steps : [];
}

/** Which step it is at a time. The last one from its end on. */
export function stepAt(steps: readonly IntervalStep<unknown>[], at: number): number {
  const index = steps.findIndex(({ end }) => at < end);
  return index < 0 ? Math.max(0, steps.length - 1) : index;
}

/** How many of the last seconds are marked. */
export const LAST_SECONDS = 3;

/** The next moment at which there is something to say: one of the last seconds, or the end. */
export function nextMoment({ end }: IntervalStep<unknown>, at: number): number {
  const left = end - at;
  // A timer may be a hair early.
  return left > LAST_SECONDS + 0.01
    ? end - LAST_SECONDS
    : end - Math.max(0, Math.ceil(left - 1.01));
}

/** After this many seconds, going back goes to the beginning of the phase itself, as in a player. */
const JUST_BEGUN = 2;

/** Where the button back goes. */
export function backFrom(steps: readonly IntervalStep<unknown>[], at: number): number {
  const index = stepAt(steps, at);
  const { start = 0, end = 0 } = steps[index] ?? {};
  // At the very end, to the last phase.
  if (at >= end || at - start > JUST_BEGUN) return start;
  return steps[index - 1]?.start ?? 0;
}

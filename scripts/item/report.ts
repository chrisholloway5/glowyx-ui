/** What `npm run item` prints. */

export interface Outcome {
  step: string;
  seconds: number;
  problems: readonly string[];
  /** Why it didn't run. */
  skipped?: string;
  /** What is worth knowing though nothing is wrong. */
  notes?: readonly string[];
}

const LIMIT = 20;

/** One step's lines: `  ok    lint        0.4s`, and below it what is wrong. */
export function stepLines({ step, seconds, problems, skipped, notes = [] }: Outcome): string[] {
  if (skipped !== undefined) return [`  skip  ${step.padEnd(10)}  ${skipped}`];
  const more = problems.length - LIMIT;
  return [
    `  ${problems.length > 0 ? "FAIL" : "ok  "}  ${step.padEnd(10)}  ${seconds.toFixed(1)}s`,
    ...[...notes, ...problems.slice(0, LIMIT)].map((line) => `        ${line}`),
    ...(more > 0 ? [`        and ${more} more`] : []),
  ];
}

/** The last line for a piece: `PASS date-picker in 48s`. */
export function verdict(id: string, outcomes: readonly Outcome[], seconds: number): string {
  const failed = outcomes.filter(({ problems }) => problems.length > 0);
  const time = `in ${Math.round(seconds)}s`;
  if (failed.length === 0) return `PASS ${id} ${time}`;
  const count = failed.reduce((sum, { problems }) => sum + problems.length, 0);
  const steps = failed.map(({ step }) => step).join(", ");
  return `FAIL ${id}: ${steps} (${count} ${count === 1 ? "problem" : "problems"}) ${time}`;
}

/**
 * The problems of a run over several pieces that are this one's. What names none of them, such as a
 * type error in a file that they all use, is everybody's.
 */
export function problemsOf(
  id: string,
  ids: readonly string[],
  problems: readonly string[],
  ownerOf: (path: string) => string | undefined,
): string[] {
  const about = (problem: string) => {
    const [place = ""] = problem.split(/:\d|: /);
    const [first = ""] = place.split(" ");
    const owner = ownerOf(place) ?? ownerOf(first) ?? first;
    return ids.includes(owner) ? owner : undefined;
  };
  return problems.filter((problem) => (about(problem) ?? id) === id);
}

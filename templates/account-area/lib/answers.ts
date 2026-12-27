import type { Act, DataOf, InputOf } from "./acts";

/*
 * What the server has answered, kept while the pages are open: a page that somebody comes back to is there at once,
 * and is asked for again behind it. Signing out loads the page anew, and so all of this is gone then.
 */

/** The acts that only read, and want nothing to be told. */
export type Reading = { [Name in Act]: InputOf<Name> extends null ? Name : never }[Act];

/** For so long, in milliseconds, an answer is taken as it is. */
const FRESH = 30_000;

export interface Answered<Data> {
  data?: Data;
  /** What went wrong the last time. Older data stay in sight all the same. */
  problem?: string;
  isAsking: boolean;
  at: number;
}

/** Neither data nor a problem: the page is being left, and waits until it is. */
type Send = <Name extends Reading>(
  act: Name,
) => Promise<{ data: DataOf<Name> } | { problem?: string }>;

const empty: Answered<never> = { isAsking: true, at: 0 };
const answers = new Map<Reading, Answered<unknown>>();
const listeners = new Set<() => void>();
let round = 0;

function put(act: Reading, answer: Answered<unknown>) {
  answers.set(act, answer);
  for (const listener of [...listeners]) listener();
}

export function onAnswer(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const answerTo = <Name extends Reading>(act: Name) =>
  (answers.get(act) ?? empty) as Answered<DataOf<Name>>;

/** Goes up when something was changed, so that what stands on the page is asked for again. */
export const roundNow = () => round;

/** Something was changed: every answer is old. */
export function refresh(): void {
  round += 1;
  for (const [act, answer] of answers) answers.set(act, { ...answer, at: 0 });
  for (const listener of [...listeners]) listener();
}

export async function askFor<Name extends Reading>(act: Name, send: Send, isWanted = false) {
  const last = answers.get(act);
  if (last && !isWanted && (last.isAsking || Date.now() - last.at < FRESH)) return;
  const mine = round;
  put(act, { ...last, isAsking: true, at: Date.now() });
  const answer = await send(act);
  // Something was changed meanwhile, so this may be how it was before.
  if (mine !== round && "data" in answer) {
    put(act, { ...last, isAsking: false, at: 0 });
    await askFor(act, send);
    return;
  }
  const { problem: _, ...before } = last ?? {};
  put(act, { ...before, ...answer, isAsking: false, at: "data" in answer ? Date.now() : 0 });
}

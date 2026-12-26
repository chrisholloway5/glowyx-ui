import type { Caller } from "@/server/caller";
import { type Database, startAnew } from "./database";

/** What the stand-in can be told to do, so that every state of the pages can be looked at. */
export interface Pretending {
  /** Each answer takes this many milliseconds. */
  slow?: number;
  /** The acts whose answer gets lost on the way: it was done, and nobody hears of it. `*` for all. */
  lost?: string;
  /** The acts that break off before anything is done. */
  broken?: string;
  /** The acts that are done twice, as when a request is sent once more on the way. */
  twice?: string;
  /** What the card does at the next payment. */
  card?: "refused" | "late" | "lost";
}

let now: Pretending = {};

export const pretending = () => now;
export function pretend(next: Pretending): void {
  now = next;
}

const fits = (names: string | undefined, act: string) =>
  names === "*" || (names?.split(" ").includes(act) ?? false);

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

/** Between a page and the sample: the way there and back, on which things get lost. */
export async function trouble<Answer>(
  act: string,
  _caller: Caller,
  run: () => Promise<Answer>,
): Promise<Answer> {
  const { slow = 350, lost, broken, twice } = now;
  await wait(slow / 2);
  if (fits(broken, act)) throw new Error("The stand-in was told to break off.");
  const answer = await run();
  if (fits(twice, act)) await run();
  await wait(slow / 2);
  if (fits(lost, act)) throw new Error("The stand-in was told to lose its answer.");
  return answer;
}

export type { Database };
export { startAnew };

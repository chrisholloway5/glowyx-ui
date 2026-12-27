import { addressOf } from "@/content/site";
import { onStage } from "@/stand-in/ask-desk";
import type { Act, DataOf, InputOf, Refusal } from "./acts";

/** After so long nobody waits for a page any more. What pays or changes something is never given up. */
const LONGEST = 20_000;

export interface AskOptions {
  signal?: AbortSignal | undefined;
  /** For whom the page was opened, so that nothing of theirs is saved for somebody else. */
  as?: string | null;
  /** Whether it only reads, and may be given up. */
  isReading?: boolean;
}

/** Thrown when no answer came: whatever was asked for may have been done or not. */
export class NoAnswer extends Error {}

/**
 * Asks the server for one thing of lib/acts.ts. A refusal comes back as an answer. It throws only when there was no
 * answer at all.
 */
export function ask<Name extends Act>(
  act: Name,
  input: InputOf<Name>,
  options: AskOptions = {},
): Promise<{ ok: true; data: DataOf<Name> } | Refusal> {
  // For the sample alone: `?pretend=` in the address sets its stage first. Without it: return askServer(…).
  return onStage(() => askServer(act, input, options));
}

async function askServer<Name extends Act>(
  act: Name,
  input: InputOf<Name>,
  { signal, as = null, isReading = false }: AskOptions,
): Promise<{ ok: true; data: DataOf<Name> } | Refusal> {
  // For the sample alone: a site of plain files has no server to ask, so the stand-in answers in the page there.
  if (process.env.NEXT_PUBLIC_WITHOUT_SERVER) {
    const { answerInPage } = await import("@/stand-in/in-page");
    const answer = await answerInPage(act, input, as);
    signal?.throwIfAborted();
    return answer;
  }
  const signals = [signal, isReading && AbortSignal.timeout(LONGEST)].filter((each) => !!each);
  const response = await fetch(addressOf(`/api?act=${act}`), {
    method: "POST",
    headers: { "content-type": "application/json", ...(as && { "x-as": as }) },
    body: JSON.stringify(input ?? null),
    cache: "no-store",
    ...(signals.length > 0 && { signal: AbortSignal.any(signals as AbortSignal[]) }),
  });
  if (response.status === 413) return response.json();
  if (!response.ok) throw new NoAnswer(`${act}: ${response.status}`);
  return response.json();
}

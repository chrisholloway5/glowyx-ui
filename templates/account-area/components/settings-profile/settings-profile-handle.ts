import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";

/** Asks your server whether a short name is free. `signal` is aborted once nobody waits for the answer. */
export type CheckHandle = (
  handle: string,
  options: { signal: AbortSignal },
) => Promise<"free" | "taken">;

/** Its own server may allow less or more: change both together. */
export const isHandle = (text: string) => /^[a-z0-9](?:[a-z0-9-]{0,28})[a-z0-9]$/.test(text);

/**
 * `own` is the name somebody has already, `unfit` one that nobody can have, and `unknown` one for which no
 * answer came.
 */
export type HandleState = "own" | "unfit" | "checking" | "free" | "taken" | "unknown";

/** Asks once somebody stops typing. An answer to an older text says nothing about the one that is there. */
export function useHandleCheck(handle: string, own: string, check: CheckHandle): HandleState {
  const ask = useStableCallback(check);
  const [answer, setAnswer] = useState<{ handle: string; state: HandleState }>();
  const asks = handle !== own && isHandle(handle);
  useEffect(() => {
    if (!asks) return;
    const request = new AbortController();
    const timer = setTimeout(async () => {
      let state: HandleState = "unknown";
      try {
        state = await ask(handle, { signal: request.signal });
      } catch {
        // No answer is no refusal: the server says it when it saves.
      }
      if (!request.signal.aborted) setAnswer({ handle, state });
    }, 400);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [handle, asks, ask]);
  if (handle === own) return "own";
  if (!asks) return "unfit";
  return answer?.handle === handle ? answer.state : "checking";
}

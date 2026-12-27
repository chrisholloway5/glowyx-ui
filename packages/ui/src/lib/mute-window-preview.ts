import { useEffect, useState } from "react";
import { useStableCallback } from "../hooks/use-stable-callback.js";

/**
 * What Mute Window shows of yesterday. It asks once the fields have rested for half a second, and tells
 * `onFound` of each answer. `about` is what the fields hold: until the answer to it is here, the one
 * before is old. Without an answer nothing is shown.
 */
export function useMutePreview<Found extends object>(
  ask: ((signal: AbortSignal) => Promise<Found>) | undefined,
  about: string,
  onFound: (found: Found) => void,
): (Found & { isOld: boolean }) | null {
  const [seen, setSeen] = useState<{ about: string; found: Found } | null>(null);
  const look = useStableCallback(async (signal: AbortSignal) => {
    const found = await ask?.(signal);
    if (!found || signal.aborted) return;
    setSeen({ about, found });
    onFound(found);
  });
  const asks = ask !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each change of the fields asks anew
  useEffect(() => {
    if (!asks) return;
    const controller = new AbortController();
    const refused = () => {
      if (!controller.signal.aborted) setSeen(null);
    };
    const timer = setTimeout(() => look(controller.signal).catch(refused), 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [asks, about, look]);
  return seen && { ...seen.found, isOld: seen.about !== about };
}

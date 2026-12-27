import { useSteadyPending } from "glowyx-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * What the usual order does without is fetched when somebody comes near it. `load` stays the same function,
 * and `onLost` runs when it can't be fetched.
 */
export function useLate<Part>(load: () => Promise<Part>, isWanted: boolean, onLost: () => void) {
  const [part, setPart] = useState<Part | null>(null);
  const [isReady, setReady] = useState(false);
  const isSlow = useSteadyPending(isWanted && !part);
  const fetched = useRef<Promise<Part>>(undefined);
  const fetch = useCallback(() => {
    if (!fetched.current) {
      fetched.current = load();
      // As without a network. The next press tries again.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, [load]);

  const lost = useRef(onLost);
  useEffect(() => {
    lost.current = onLost;
  });
  useEffect(() => {
    if (!isWanted || part) return;
    let isGone = false;
    fetch().then(
      (loaded) => {
        if (isGone) return;
        // A sheet is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setPart(loaded));
        setReady(true);
      },
      () => {
        if (!isGone) lost.current();
      },
    );
    return () => {
      isGone = true;
    };
  }, [isWanted, part, fetch]);
  return { part, isReady, isSlow, fetch };
}

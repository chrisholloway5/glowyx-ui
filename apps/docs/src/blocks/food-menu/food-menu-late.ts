import { useSteadyPending } from "glowyx-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

type Windows = typeof import("./food-menu-windows");

/**
 * What opens over the menu: the sizes of a dish, and the order on a phone. Who only reads the menu does without
 * them, so they are fetched when somebody comes near, and `onLost` runs when that doesn't work.
 */
export function useLateWindows(isWanted: boolean, onLost: () => void) {
  const [windows, setWindows] = useState<Windows | null>(null);
  const [isReady, setReady] = useState(false);
  const isSlow = useSteadyPending(isWanted && !windows);
  const fetched = useRef<Promise<Windows>>(undefined);
  const fetch = useCallback(() => {
    if (!fetched.current) {
      fetched.current = import("./food-menu-windows");
      // As without a network. The next press tries again.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, []);

  const lost = useRef(onLost);
  useEffect(() => {
    lost.current = onLost;
  });
  useEffect(() => {
    if (!isWanted || windows) return;
    let isGone = false;
    fetch().then(
      (loaded) => {
        if (isGone) return;
        // They are there closed for a moment, so that they slide in the first time as well.
        flushSync(() => setWindows(loaded));
        setReady(true);
      },
      () => {
        if (!isGone) lost.current();
      },
    );
    return () => {
      isGone = true;
    };
  }, [isWanted, windows, fetch]);
  return { windows, isReady, isSlow, fetch };
}

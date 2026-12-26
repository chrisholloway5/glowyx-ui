import { useEffect } from "react";

/**
 * Loads what a press will need, as soon as the page is there and has nothing else to do. The page itself doesn't
 * wait for it. `load` has to stay the same function, so put it outside the component.
 */
export function useWhenIdle(load: () => void): void {
  useEffect(() => {
    // Safari doesn't know the first of them.
    if (!window.requestIdleCallback) {
      const timer = setTimeout(load, 300);
      return () => clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(load, { timeout: 2000 });
    return () => window.cancelIdleCallback(idle);
  }, [load]);
}

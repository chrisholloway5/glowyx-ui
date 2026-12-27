import { useCallback, useEffect, useRef } from "react";

const MARK = "cartDrawer";

/**
 * Puts a step of its own into the browser's history while the cart is open, so that Back closes it and stays
 * on the page. The function that it gives takes that step out again and does something then: the page that a
 * link opens would else come after it, and Back from there would lead to a step where nothing happens.
 */
export function useBackCloses(open: boolean, onBack: () => void) {
  const marked = useRef(false);
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });

  useEffect(() => {
    if (!open) return;
    // In development React runs this twice, and the step is still there.
    clearTimeout(leaving.current);
    if (!marked.current) {
      history.pushState({ ...history.state, [MARK]: true }, "");
      marked.current = true;
    }
    const onPop = () => {
      if (!marked.current) return;
      marked.current = false;
      back.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      leaving.current = setTimeout(() => {
        if (!marked.current) return;
        marked.current = false;
        // Unless the app has gone on to another page by itself.
        if (history.state?.[MARK]) history.back();
      });
    };
  }, [open]);

  return useCallback((then: () => void) => {
    if (!marked.current) return false;
    marked.current = false;
    window.addEventListener("popstate", then, { once: true });
    history.back();
    return true;
  }, []);
}

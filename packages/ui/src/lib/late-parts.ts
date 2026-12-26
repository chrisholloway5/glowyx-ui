import { type ForwardedRef, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useHydrated } from "../hooks/use-hydrated.js";
import { useMergedRefs } from "../hooks/use-merged-refs.js";

/** Components that come after the page, and the way to fetch them. One of these stands outside of any piece. */
export interface LateParts<Parts> {
  load: () => Promise<Parts>;
  /** Once a piece on the page has needed them. */
  parts?: Parts | undefined;
}

/**
 * For a button that opens something: fetches what it opens once the page stands. Until then the button is one of
 * our own, with `standIn` on it. Then the real one takes its place, and gets the focus and the press that ours
 * had. `ref` is for both of them.
 */
export function useLateParts<Parts>(late: LateParts<Parts>, own?: ForwardedRef<HTMLButtonElement>) {
  // A server has none of them, so its button is taken over as it is, even if another piece has fetched them by now.
  const isHydrated = useHydrated();
  const [parts, setParts] = useState(() => (isHydrated ? late.parts : undefined));
  const button = useRef<HTMLButtonElement>(null);
  const isPressed = useRef(false);
  const isHere = useRef(false);

  const load = useCallback(() => {
    late.load().then(
      (loaded) => {
        late.parts = loaded;
        const wasPressed = isPressed.current;
        // A press has asked for them once more, and the second answer mustn't press again.
        isPressed.current = false;
        if (!isHere.current) return;
        const { current } = button;
        // Asked of its own tree: in a shadow root, the document knows only the host.
        const tree = current?.getRootNode() as Document | ShadowRoot | undefined;
        const hadFocus = current !== null && current === tree?.activeElement;
        flushSync(() => setParts(() => loaded));
        if (hadFocus) button.current?.focus({ preventScroll: true });
        if (wasPressed) button.current?.click();
      },
      // As without a network: the next press tries again.
      () => {
        isPressed.current = false;
      },
    );
  }, [late]);

  useEffect(() => {
    isHere.current = true;
    if (!parts) load();
    return () => {
      isHere.current = false;
    };
  }, [parts, load]);

  const ref = useMergedRefs<HTMLButtonElement>(button, own ?? null);
  const standIn = {
    ref,
    "aria-expanded": false,
    onClick: () => {
      if (isPressed.current) return;
      isPressed.current = true;
      load();
    },
  };
  return { parts, ref, standIn };
}

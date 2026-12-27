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
 * had. `ref` is for both of them. A button that the window's width hides fetches nothing: should it come into
 * sight later, its first press does.
 */
export function useLateParts<Parts, Opener extends HTMLElement = HTMLButtonElement>(
  late: LateParts<Parts>,
  own?: ForwardedRef<Opener>,
) {
  // A server has none of them, so its button is taken over as it is, even if another piece has fetched them by now.
  const isHydrated = useHydrated();
  const [parts, setParts] = useState(() => (isHydrated ? late.parts : undefined));
  const button = useRef<Opener>(null);
  const isPressed = useRef(false);
  const held = useRef<{ end: Promise<void>; letGo: () => void }>(undefined);
  const isHere = useRef(false);

  const load = useCallback(() => {
    late.load().then(
      async (loaded) => {
        late.parts = loaded;
        // A press that has only begun would be lost with the button under it.
        await held.current?.end;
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
    // Browsers before 2024 may not know the question, and then it is as if it were seen.
    if (!parts && button.current?.checkVisibility?.() !== false) load();
    return () => {
      isHere.current = false;
    };
  }, [parts, load]);

  useEffect(() => {
    const { current } = button;
    if (parts || !current) return;
    const page = current.ownerDocument;
    const ends = ["pointerup", "pointercancel", "keyup"];
    const hold = (event: Event) => {
      if ("key" in event && event.key !== " ") return;
      held.current?.letGo();
      let letGo = () => {};
      const end = new Promise<void>((done) => {
        letGo = done;
      });
      held.current = { end, letGo };
      // The click follows at once, or a little later where two taps zoom in. It lets go by itself.
      const soon = () => {
        for (const name of ends) page.removeEventListener(name, soon, true);
        setTimeout(letGo, 400);
      };
      for (const name of ends) page.addEventListener(name, soon, true);
    };
    current.addEventListener("pointerdown", hold);
    current.addEventListener("keydown", hold);
    return () => {
      current.removeEventListener("pointerdown", hold);
      current.removeEventListener("keydown", hold);
    };
  }, [parts]);

  const ref = useMergedRefs<Opener>(button, own ?? null);
  const standIn = {
    ref,
    "aria-expanded": false,
    onClick: () => {
      if (isPressed.current) return;
      isPressed.current = true;
      held.current?.letGo();
      load();
    },
  };
  return { parts, ref, standIn };
}

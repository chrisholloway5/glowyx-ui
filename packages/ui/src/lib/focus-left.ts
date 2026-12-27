/**
 * When the focus has left a box and what belongs to it. Kept free of "use client" so any module can
 * import it, but it needs a page: call it in an effect.
 */

/** A finger moves the focus with the mouse events, which come after its pointer events. */
const PRESS = ["pointerdown", "mousedown", "pointerup", "mouseup", "pointercancel"];

/**
 * Runs `left` once the focus has gone from `box`, and gives back what ends the wait. A press
 * elsewhere takes the focus before it is over. If the page moved at that moment, the press would miss
 * what it was meant for, so it waits for the end of the press. `stays` says which places still count
 * as `box`, such as a menu that was opened from it; it is asked with what has the focus, or `null`.
 *
 * ```ts
 * useEffect(() => onFocusLeft(bar, (to) => menu.contains(to), close), []);
 * ```
 */
export function onFocusLeft(
  box: HTMLElement,
  stays: (focus: Element | null) => boolean,
  left: () => void,
): () => void {
  let isPress = false;
  const look = (focus: Element | null) => {
    if (!isPress && !stays(focus)) left();
  };
  const press = ({ type }: Event) => {
    isPress = true;
    if (type.endsWith("down")) return;
    // After the click, which comes with the end of the press.
    setTimeout(() => {
      isPress = false;
      if (box.isConnected) look((box.getRootNode() as Document | ShadowRoot).activeElement);
    });
  };
  const blur = ({ relatedTarget }: FocusEvent) => look(relatedTarget as Element | null);
  for (const type of PRESS) window.addEventListener(type, press, true);
  box.addEventListener("focusout", blur);
  return () => {
    for (const type of PRESS) window.removeEventListener(type, press, true);
    box.removeEventListener("focusout", blur);
  };
}

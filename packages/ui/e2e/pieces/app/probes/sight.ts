/** Kept out of sight and read out all the same, as `sr-only` does it, or no larger than a pixel. */
function readOutOnly(el: Element): boolean {
  const { width, height } = el.getBoundingClientRect();
  return (width <= 1.5 && height <= 1.5) || getComputedStyle(el).clipPath === "inset(50%)";
}

/** Whether people see it: it isn't hidden, transparent or in a closed part, nor only read out. */
export function shows(el: Element): boolean {
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  for (let up: Element | null = el; up && up !== document.body; up = up.parentElement) {
    if (readOutOnly(up) && getComputedStyle(up).overflow !== "visible") return false;
  }
  return !readOutOnly(el);
}

/** Whether a colour, or what names one, is see-through. */
export const clear = (value: string): boolean =>
  /\btransparent\b|rgba\([^)]*, 0\)|\/ 0(\.0+)?%?\)/.test(value);

/** Whether an element has words of its own, beside what its children say. */
export const hasWords = (el: Element): boolean =>
  Array.from(el.childNodes).some(
    (node) => node.nodeType === 3 && Boolean(node.textContent?.trim()),
  );

/** Whether an element draws anything by itself: words, a picture, a fill, an edge or a shadow. */
export function paints(el: Element): boolean {
  if (el instanceof SVGGeometryElement) {
    const { fill, stroke } = getComputedStyle(el);
    return fill !== "none" || stroke !== "none";
  }
  if (
    el instanceof SVGElement ||
    el.matches("img, canvas, video, input, select, textarea, iframe")
  ) {
    return true;
  }
  if (hasWords(el)) return true;
  return [undefined, "::before", "::after"].some((pseudo) => {
    const style = getComputedStyle(el, pseudo);
    if (pseudo && style.content === "none") return false;
    if (pseudo && style.content !== '""') return true;
    return (
      !clear(style.backgroundColor) ||
      style.backgroundImage !== "none" ||
      style.boxShadow !== "none" ||
      style.outlineStyle !== "none" ||
      ["top", "right", "bottom", "left"].some(
        (side) =>
          style.getPropertyValue(`border-${side}-style`) !== "none" &&
          style.getPropertyValue(`border-${side}-width`) !== "0px",
      )
    );
  });
}

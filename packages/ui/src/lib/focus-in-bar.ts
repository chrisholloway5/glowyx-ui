/**
 * Whether it stands in a bar that sticks, such as a page's header, and all of it is in sight. On a phone only in the
 * upper half of the screen: the keyboard comes over the lower one, and the browser has to bring the field up.
 */
function staysInSight(element: HTMLElement): boolean {
  let bar: Element | null = element;
  while (bar && !/sticky|fixed/.test(getComputedStyle(bar).position)) bar = bar.parentElement;
  if (!bar) return false;
  const { left, width, top, bottom } = element.getBoundingClientRect();
  if (bottom > innerHeight / 2 && window.matchMedia?.("(pointer: coarse)").matches) return false;
  const root = element.getRootNode() as Document | ShadowRoot;
  // jsdom doesn't know what is where.
  const isSeen = (y: number) =>
    element.contains(root.elementFromPoint?.(left + width / 2, y) ?? null);
  return isSeen(top + 1) && isSeen(bottom - 1);
}

/**
 * Gives something the focus that people can see already, or are led to. In a bar that sticks, the page stays where it
 * is: Chrome would scroll it, to where the bar has its place in it.
 */
export function focusInBar(element: HTMLElement | null | undefined): void {
  element?.focus({ preventScroll: staysInSight(element) });
}

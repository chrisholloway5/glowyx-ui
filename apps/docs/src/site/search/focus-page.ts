/** Moves the focus to what a hash names, or to the start of the page's content. It never scrolls. */
export function focusPage(hash: string): void {
  let target: HTMLElement | null = null;
  try {
    target = document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    // An address may hold a "%" that stands for nothing.
  }
  target ??= document.getElementById("content");
  if (!target) return;
  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

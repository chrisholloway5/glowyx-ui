/** What the page has set for going back to a place, while an entry below ours has something else. */
let restoration: ScrollRestoration | undefined;
/** Whether the entry that Back came to has our setting for a moment longer. */
let isResting = false;
/** After so long, in ms, a browser that goes back has scrolled, if it was to. */
const SETTLED = 300;

/**
 * Adds an entry to the browser's history, and tells the browser not to scroll when it goes back to the one
 * before. That page has been there all the time, and would jump to where it was when the entry was added.
 * Call `letScroll` when it has gone back.
 */
export function addEntry(state: unknown, address?: string): void {
  const own = (isResting && restoration) || history.scrollRestoration;
  restoration = own;
  history.scrollRestoration = "manual";
  history.pushState(state, "", address);
  // Put back in the middle of a way back, it has to wait as the page below does: WebKit scrolls afterwards,
  // to the place of the entry that is there by then, and a new one stands at the top.
  if (!isResting) history.scrollRestoration = own;
}

/** Back at the entry below: from another page the browser is to find its place there as ever. */
export function letScroll(): void {
  if (restoration === undefined) return;
  isResting = true;
  setTimeout(() => {
    isResting = false;
    history.scrollRestoration = restoration as ScrollRestoration;
  }, SETTLED);
}

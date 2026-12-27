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
  // With the same address it is no visit: a router or a counter of visits that listens at `pushState` would
  // take it for one, load the page again and scroll to the top.
  if (address === undefined) History.prototype.pushState.call(history, state, "");
  else history.pushState(state, "", address);
  // Put back in the middle of a way back, it has to wait as the page below does: WebKit scrolls afterwards,
  // to the place of the entry that is there by then, and a new one stands at the top.
  if (!isResting) history.scrollRestoration = own;
}

/**
 * For a page that was loaded at an entry of ours, as after a reload: the one below still doesn't scroll,
 * and what the page had set for it stands only here. Call it before anybody goes back.
 */
export function noteScroll(): void {
  restoration ??= history.scrollRestoration;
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

/** Until when a popstate is the end of a way of ours. A browser goes later, and tells it with that. */
let until = 0;
/** For so long, in ms, it is waited for. One that a guard has called off never comes. */
const PATIENCE = 1000;
/** The last popstate, and whether it was the end of such a way. */
let last: { event: Event; isOurs: boolean } | undefined;

/** Whether one of us is on the way to another entry. */
export const isOnTheWay = (): boolean => performance.now() < until;

/**
 * Goes to another entry, -1 for the one before. Not while another of us is on the way: a question and the
 * record it is about close in one press, and two steps at once lead too far. So look again at each popstate.
 */
export function goBy(steps: number): void {
  if (isOnTheWay()) return;
  until = performance.now() + PATIENCE;
  // Whoever called may be gone by then.
  window.addEventListener("popstate", isOurs, { once: true });
  history.go(steps);
}

/** Whether a popstate comes from `goBy`, and not from somebody's Back. Everybody who listens may ask. */
export function isOurs(event: Event): boolean {
  if (last?.event !== event) {
    last = { event, isOurs: isOnTheWay() };
    until = 0;
  }
  return last.isOurs;
}

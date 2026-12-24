import { frames } from "./calm.ts";
import { describe } from "./describe.ts";
import type { Box } from "./motion.ts";

const focusable =
  "a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]";

/** Where Base UI catches the focus to send it on. Nobody stays there. */
const guard = (el: Element) => el.matches("[data-base-ui-focus-guard], [data-base-ui-inert] *");

const pressed =
  "a[href], button, input, select, textarea, [role=button], [role=checkbox], [role=gridcell], [role=link], [role^=menuitem], [role=option], [role=radio], [role=slider], [role=spinbutton], [role=switch], [role=tab], [role=treeitem]";

/**
 * What no key leads to: a place that script moves the focus to, such as a dialog or the page's main
 * part, or a field that is hidden from screen readers as well, such as a trap for robots.
 */
const offTheWay = (el: Element) =>
  el.getAttribute("tabindex") === "-1" &&
  (!el.matches(pressed) || el.closest("[aria-hidden=true]") !== null);

/** The name a screen reader says for each of them. */
async function namesOf(els: readonly Element[]): Promise<Map<Element, string>> {
  const { default: axe } = await import("axe-core");
  const { text } = axe.commons as unknown as {
    text: { accessibleText: (el: Element) => string };
  };
  axe.setup(document);
  try {
    return new Map(els.map((el) => [el, text.accessibleText(el).trim()]));
  } finally {
    axe.teardown();
  }
}

/** Everything that may take focus, in the order of the page. */
let stops: HTMLElement[] = [];

/** The classes that decide how focus looks on something: not its size, its words or its place. */
const telling = /focus|outline|ring|shadow|border|bg-|overflow|clip|forced/;

const classes = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

/**
 * Stops of the same kind show their focus alike: the same element with the same telling classes, on it
 * and in it, in boxes of the same classes. A table of variants has a hundred stops of a dozen kinds.
 */
function kindOf(el: Element): string {
  const own = [el, ...el.querySelectorAll("*")].slice(0, 40);
  const words = [el.localName, el.getAttribute("type"), el.getAttribute("style")];
  words.push(...own.flatMap(classes).filter((name) => telling.test(name)));
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    words.push("in", ...classes(up));
  }
  return words.join(" ");
}

const blur = () => (document.activeElement as HTMLElement | null)?.blur();

/** Focuses it, as a keyboard would. False when it is hidden or disabled and doesn't take it after all. */
function focus(el: HTMLElement): boolean {
  el.focus({ preventScroll: true });
  if (document.activeElement !== el) return false;
  if (!el.matches(":focus-visible")) throw new Error("The page takes this for a mouse");
  return true;
}

/**
 * Finds everything that takes focus: the number of one stop of each kind, and what has no name for a
 * screen reader to say. From here on nothing on the page moves, so that what changes with the focus is
 * what shows it.
 */
export async function focusStops(): Promise<{ kinds: number[]; nameless: string[] }> {
  const quiet = document.createElement("style");
  quiet.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
  document.head.append(quiet);
  stops = Array.from(document.querySelectorAll<HTMLElement>(focusable)).filter(
    (el) => !guard(el) && !offTheWay(el),
  );
  // All at first: a tab that takes the focus may take a panel away.
  const names = await namesOf(stops);
  const nameless: string[] = [];
  const kinds = new Map<string, number>();
  for (const [at, el] of stops.entries()) {
    if (!focus(el)) continue;
    if (!names.get(el)) nameless.push(describe(el));
    const kind = kindOf(el);
    if (!kinds.has(kind)) kinds.set(kind, at);
  }
  blur();
  return { kinds: [...kinds.values()], nameless };
}

/** Leaves whatever has the focus, and brings a stop into view. Says where it is, if it is still there. */
export async function leave(at: number): Promise<Box | undefined> {
  blur();
  const el = stops[at];
  if (!el?.isConnected) return undefined;
  el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  // What an effect of React's puts out again needs a moment more.
  await frames(2);
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
}

/** Focuses a stop, and says what it is, if it still takes the focus. */
export async function enter(at: number): Promise<string | undefined> {
  const el = stops[at];
  if (!el || !focus(el)) return undefined;
  await frames(2);
  return describe(el);
}

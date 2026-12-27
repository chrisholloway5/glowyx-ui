import { frames } from "./calm.ts";
import { describe } from "./describe.ts";
import type { Box } from "./motion.ts";

const focusable =
  "a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]";

/** Where Base UI catches the focus to send it on. Nobody stays there. */
const guard = (el: Element) => el.matches("[data-base-ui-focus-guard], [data-base-ui-inert] *");

const pressed =
  "a[href], button, input, select, textarea, [role=button], [role=checkbox], [role=gridcell], [role=link], [role^=menuitem], [role=option], [role=radio], [role=slider], [role=spinbutton], [role=switch], [role=tab], [role=treeitem]";

/** Whether it is in a list that a text field steers: the arrow keys choose there, and the field keeps the focus. */
function steered(el: Element): boolean {
  const list = el.closest("[role=listbox], [role=grid], [role=tree], [role=menu]");
  if (!list?.id) return false;
  const id = CSS.escape(list.id);
  return document.querySelector(`:is(input, textarea)[aria-controls~="${id}"]`) !== null;
}

/**
 * What no key leads to: a place that script moves the focus to, such as a dialog or the page's main
 * part, a field that is hidden from screen readers as well, such as a trap for robots, a line that a
 * field chooses, or a button whose popup is open and has the focus.
 */
const offTheWay = (el: Element) =>
  el.getAttribute("tabindex") === "-1" &&
  (!el.matches(pressed) ||
    el.closest("[aria-hidden=true]") !== null ||
    el.matches("[data-popup-open]") ||
    steered(el));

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

/** The classes and rules that decide how focus looks on something: not its size, its words or its place. */
const telling = /focus|outline|ring|shadow|border|bg|background|overflow|clip|forced/;

const classes = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

/** States that show without an attribute. */
const states = [":checked", ":indeterminate", ":disabled", ":invalid"];

/** The attributes that telling rules ask for, as their selectors write them: `[data-side="left"]`. */
function askedFor(): string[] {
  const asked = new Set<string>();
  const read = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule && telling.test(rule.cssText)) {
        // A bracket after a backslash belongs to the name of a class.
        const found = rule.selectorText.match(/(?<!\\)\[[a-z-]+([~|^$*]?="[^"]*"( [is])?)?\]/g);
        for (const attribute of found ?? []) asked.add(attribute);
      }
      if ("cssRules" in rule) read(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) read(sheet.cssRules);
  return [...asked];
}

/**
 * Stops of the same kind show their focus alike: the same element with the same telling classes, on it
 * and in it, in boxes of the same classes, and all of them in the same state, as far as the look
 * of focus asks for it. A table of variants has a hundred stops of a few dozen kinds.
 */
function kindOf(el: Element, asked: readonly string[]): string {
  const own = [el, ...el.querySelectorAll("*")].slice(0, 40);
  const words = [el.localName, el.getAttribute("type"), el.getAttribute("style")];
  const state = (el: Element) => asked.filter((selector) => el.matches(selector));
  for (const part of own) {
    const tell = [...classes(part).filter((name) => telling.test(name)), ...state(part)];
    if (tell.length > 0) words.push("has", ...tell);
  }
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    words.push("in", ...classes(up), ...state(up));
  }
  return words.join(" ");
}

const blur = () => (document.activeElement as HTMLElement | null)?.blur();

/** Focuses it, as a keyboard would. False when it is hidden or disabled and doesn't take it after all. */
function focus(el: HTMLElement): boolean {
  // Script can give Chrome's focus to a film with controls in an inert part. No key and no pointer can.
  if (el.closest("[inert]")) return false;
  el.focus({ preventScroll: true });
  if (document.activeElement !== el) return false;
  if (!el.matches(":focus-visible")) throw new Error("The page takes this for a mouse");
  return true;
}

/**
 * Finds everything that takes focus: the number of one stop of each kind, and what has no name for a
 * screen reader to say. From here on nothing on the page moves and no caret blinks, so that what
 * changes with the focus is what shows it.
 */
export async function focusStops(): Promise<{ kinds: number[]; nameless: string[] }> {
  const quiet = document.createElement("style");
  quiet.textContent =
    "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";
  document.head.append(quiet);
  stops = Array.from(document.querySelectorAll<HTMLElement>(focusable)).filter(
    // The focus in a frame is one of the page in it.
    (el) => !guard(el) && !offTheWay(el) && !(el instanceof HTMLIFrameElement),
  );
  // All at first: a tab that takes the focus may take a panel away.
  const names = await namesOf(stops);
  const nameless: string[] = [];
  // The state of each before anything has the focus: a tab that takes it may become the active one.
  const asked = [...states, ...askedFor()];
  const kindsOf = stops.map((el) => kindOf(el, asked));
  const kinds = new Map<string, number>();
  for (const [at, el] of stops.entries()) {
    if (!focus(el)) continue;
    if (!names.get(el)) nameless.push(describe(el));
    const kind = kindsOf[at] ?? "";
    if (!kinds.has(kind)) kinds.set(kind, at);
  }
  blur();
  return { kinds: [...kinds.values()], nameless };
}

/** Whether its middle is beside what a box that scrolls sideways shows. */
function isAside(el: Element): boolean {
  const { left, width } = el.getBoundingClientRect();
  const middle = left + width / 2;
  for (let up = el.parentElement; up; up = up.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(up).overflowX)) continue;
    const box = up.getBoundingClientRect();
    if (middle < box.left || middle > box.right) return true;
  }
  return false;
}

/** Leaves whatever has the focus, and brings a stop into view. Says where it is, if it is still there. */
export async function leave(at: number): Promise<Box | undefined> {
  blur();
  const el = stops[at];
  if (!el?.isConnected) return undefined;
  el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  // What an effect of React's puts out again needs a moment more. On a slow computer such an effect may
  // answer the stop before this one, and give the focus back to it: then it has to go again.
  await frames(2);
  for (let i = 0; i < 5 && document.activeElement !== document.body; i++) {
    blur();
    await frames(2);
  }
  // A row that snaps from page to page may have gone on to the next one.
  if (isAside(el)) {
    el.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
    await frames(2);
  }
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

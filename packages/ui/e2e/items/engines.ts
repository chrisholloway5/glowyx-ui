import { type Page, test } from "@playwright/test";

/**
 * What a test can ask of some engines only, and why the others can't be asked. Everything else is tried in all three:
 * a finger too (fingers.ts), and files that are dragged in (file-drag.ts).
 */
const only = {
  "forced colours": [["chromium", "firefox"], "Safari has no forced colours"],
  "sheets of paper": [["chromium"], "Only Chromium hands a test what it prints"],
  "a word being composed": [
    ["chromium"],
    "Only Chromium lets a test compose, as a phone's keyboard does",
  ],
  "the second finger lifted first": [
    ["chromium", "webkit"],
    "Firefox counts a test's fingers from the first, and can't lift another alone",
  ],
  "a page zoomed by two fingers": [["chromium"], "Only Chromium enlarges its page for a test"],
  "scrollbars that take room": [
    ["chromium", "webkit"],
    "Playwright's Firefox hides all scrollbars when it has no window",
  ],
  "a dropped folder": [["chromium"], "Only Chromium lets a test drop a folder"],
  "a passkey": [["chromium"], "Only Chromium has a key for tests, which no hand has to touch"],
  "a permission taken back": [["chromium"], "Only Chromium lets a test say no for somebody"],
  "a device's font by its full name": [
    ["chromium", "firefox"],
    "WebKit on Linux only finds a font of the device by the name of its family",
  ],
  "words read out": [["chromium"], "Only Chromium tells what it reads out"],
  "counts of layouts": [["chromium"], "Only Chromium counts its layouts for a test"],
} as const satisfies Record<string, readonly [readonly string[], string]>;

/**
 * Playwright's WebKit says of each movement of the mouse that it is at 0, 0 of the screen, so that a mouse which moves
 * looks like one that rests while the page moves under it. After this it says a place, as Safari does. Call it before
 * the page opens.
 */
export async function placesOnScreen(page: Page) {
  if (page.context().browser()?.browserType().name() !== "webkit") return;
  const say = () => {
    for (const side of ["X", "Y"] as const) {
      Object.defineProperty(PointerEvent.prototype, `screen${side}`, {
        get(this: PointerEvent) {
          return this[`client${side}`];
        },
      });
    }
  };
  await page.addInitScript(say);
  await page.evaluate(say);
}

/** For the page's styles: gives WebKit scrollbars that take room. Chromium has them without `--hide-scrollbars`. */
export const wideScrollbars =
  "@supports (-webkit-hyphens:none){::-webkit-scrollbar{width:15px;height:15px}}";

/** Leaves the test out, with the reason, in an engine that can't be asked for this. */
export function needs(what: keyof typeof only, browserName: string) {
  const [engines, why] = only[what];
  test.skip(!(engines as readonly string[]).includes(browserName), why);
}

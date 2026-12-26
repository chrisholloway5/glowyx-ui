import { expect, type Page, test } from "@playwright/test";
import * as library from "glowyx-ui";
import { renderToStaticMarkup } from "react-dom/server";
import { classesOf } from "../../../scripts/docs/looks";
import { type LookName, looks, wear } from "../src/site/looks";

/** What a part may say of itself while somebody uses it. */
const states: Readonly<Record<string, Readonly<Record<string, string | boolean>>>> = {
  "at rest": {},
  chosen: { "data-active": "", "data-pressed": "", "data-checked": "", "aria-pressed": true },
  open: { "data-open": "", "aria-expanded": true },
  "out of use": { disabled: true, "data-disabled": "" },
};
/** What only the browser says: with a pointer over it, pressed, and reached by keyboard. */
const POINTED = ["hover", "active", "focus-visible"];
/** Where those have colours of their own. */
const OWN_COLORS = ["in light mode", "in high contrast"];

const names = Object.keys(looks) as LookName[];
/** Each look in each state, twice: as the site draws it, and with all its classes. */
const pairs = names.flatMap((name) => {
  const classes = classesOf(library, looks[name]).join(" ");
  return Object.entries(states).map(([state, attributes]) => {
    const worn = renderToStaticMarkup(wear(name).render({ className: classes, ...attributes }));
    return { pair: `${name}, ${state}`, worn, classes };
  });
});

/** Puts them all in one place, because where a part stands is in its styles too. */
async function lay(page: Page) {
  await page.evaluate((pairs) => {
    for (const { pair, worn, classes } of pairs) {
      for (const isShort of [true, false]) {
        const room = document.createElement("div");
        room.style.cssText = "position: fixed; inset: 0";
        room.innerHTML = worn;
        const part = room.firstElementChild as HTMLElement;
        if (!isShort) part.className = classes;
        part.innerHTML = 'Word <span>and <b class="sr-only">more</b></span><svg></svg>';
        part.dataset.pair = pair;
        document.body.append(room);
      }
    }
  }, pairs);
}

/** What the two of a pair don't have in common. */
const differences = (page: Page) =>
  page.evaluate(() => {
    for (const each of document.getAnimations()) if (each instanceof CSSTransition) each.finish();
    const parts = [...document.querySelectorAll<HTMLElement>("[data-pair]")];
    const styleOf = (part: HTMLElement) =>
      [
        [part, undefined],
        [part, "::before"],
        [part, "::after"],
        ...[...part.querySelectorAll("*")].map((each) => [each, undefined]),
      ].flatMap(([element, pseudo]) => {
        const style = getComputedStyle(element as Element, pseudo as string | undefined);
        const where = pseudo ?? (element === part ? "" : (element as Element).tagName);
        return [...style].map((name) => `${where} ${name}: ${style.getPropertyValue(name)}`);
      });
    const found: string[] = [];
    for (let i = 0; i < parts.length; i += 2) {
      const [short, long] = [parts[i], parts[i + 1]].map((part) => styleOf(part as HTMLElement));
      const other = long?.filter((line, at) => line !== short?.[at]) ?? [];
      if (other.length > 0)
        found.push(`${parts[i]?.dataset.pair}: ${other.slice(0, 5).join("; ")}`);
    }
    return { found, pairs: parts.length / 2 };
  });

/** Has the parts that are in use in the state that only a pointer or a keyboard brings. */
async function force(page: Page, pseudo: string) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("DOM.enable");
  await devtools.send("CSS.enable");
  const { root } = await devtools.send("DOM.getDocument");
  const { nodeIds } = await devtools.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: '[data-pair$="at rest"], [data-pair$="chosen"]',
  });
  for (const nodeId of nodeIds)
    await devtools.send("CSS.forcePseudoState", {
      nodeId,
      forcedPseudoClasses: pseudo === "focus-visible" ? ["focus", pseudo] : [pseudo],
    });
  return () => devtools.detach();
}

const settings = {
  "in light mode": {},
  "in dark mode": { colorScheme: "dark" },
  "in high contrast": { forcedColors: "active" },
  "with more contrast": { contrast: "more" },
  "with less motion": { reducedMotion: "reduce" },
  "on paper": { media: "print" },
  "on a phone": {},
} as const;

for (const [where, media] of Object.entries(settings)) {
  test(`a look has everything that its classes have, ${where}`, async ({ page }) => {
    await page.emulateMedia(media);
    if (where === "on a phone") await page.setViewportSize({ width: 360, height: 700 });
    await page.goto("/docs/components/button/");
    await lay(page);
    expect(await differences(page)).toEqual({
      found: [],
      pairs: pairs.length,
    });
    for (const pseudo of OWN_COLORS.includes(where) ? POINTED : []) {
      const release = await force(page, pseudo);
      expect((await differences(page)).found, pseudo).toEqual([]);
      await release();
    }
  });
}

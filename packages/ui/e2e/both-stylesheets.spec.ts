import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { computedColor, fixture } from "./support.js";

const ui = join(import.meta.dirname, "..");
const open = fixture("both-stylesheets");
const openOwn = fixture("own-lines");

/** What an app with Tailwind of its own gets from glowyx-ui/theme.css, and for the classes it writes. */
async function withTailwind(classes: string[] = []): Promise<string> {
  const input = '@import "tailwindcss" source(none);@import "glowyx-ui/theme.css";';
  const compiler = await compile(input, { base: ui, onDependency: () => {} });
  return compiler.build([...new Scanner({ sources: compiler.sources }).scan(), ...classes]);
}

/** Takes styles.css from the page, and the app's own styles, for those of an app with Tailwind. */
const wear = (page: Page, tailwind: string) =>
  page.evaluate((css) => {
    const [ours, apps] = document.querySelectorAll("style");
    if (!ours || !apps) throw new Error("not the page of support.ts");
    ours.textContent = css;
    apps.textContent = "";
  }, tailwind);

/** The margins, paddings and lines of each part of ours, by its name and its place among those. */
const boxes = (page: Page) =>
  page.evaluate(() => {
    const count = new Map<string, number>();
    const found: Record<string, string> = {};
    for (const el of document.querySelectorAll<HTMLElement>("[data-slot]")) {
      const slot = el.dataset.slot ?? "";
      const at = count.get(slot) ?? 0;
      count.set(slot, at + 1);
      const style = getComputedStyle(el);
      const sides = ["top", "right", "bottom", "left"].map((side) => {
        const [margin, padding, line, look] = [
          `margin-${side}`,
          `padding-${side}`,
          `border-${side}-width`,
          `border-${side}-style`,
        ].map((name) => style.getPropertyValue(name));
        return `${side} ${margin} ${padding} ${line} ${look}`;
      });
      found[`${slot} ${at + 1}`] = sides.join(", ");
    }
    return found;
  });

// styles.css ends with a reset for all that has a data-slot, and an app may have one for every element. A
// rule that weighs nothing loses to both. With Tailwind it doesn't: there the reset is a layer below.
for (const [app, host] of [
  ["of no styles", "body{margin:0}"],
  ["with a reset", "*{margin:0;padding:0;box-sizing:border-box}"],
] as const) {
  test(`styles.css gives each part the box that it has with Tailwind, in an app ${app}`, async ({
    page,
  }) => {
    await open(page, { host });
    const prebuilt = await boxes(page);
    expect(Object.keys(prebuilt).length).toBeGreaterThan(150);
    await wear(page, await withTailwind());
    expect(prebuilt).toEqual(await boxes(page));
  });
}

/** The width and the colour of one side of each element that `selector` finds in a case of own-lines.tsx. */
const linesIn = (page: Page, name: string, selector: string, side: string) =>
  page
    .getByTestId(name)
    .locator(selector)
    .evaluateAll(
      (all, side) =>
        all.map((el) => {
          const style = getComputedStyle(el);
          const width = Number.parseFloat(style.getPropertyValue(`border-${side}-width`));
          return width > 0 ? style.getPropertyValue(`border-${side}-color`) : "none";
        }),
      side,
    );

for (const route of ["styles.css", "Tailwind"]) {
  test.describe(`with ${route}`, () => {
    test.beforeEach(async ({ page }) => {
      await openOwn(page);
      if (route === "Tailwind") {
        await wear(page, await withTailwind(["divide-x", "divide-x-0", "divide-border"]));
      }
    });

    test("the columns of a TimePicker have a line between them, or none with divide-x-0", async ({
      page,
    }) => {
      const line = await computedColor(page, "var(--border)");
      const column = "[data-slot=time-picker-column]";
      // Hours, minutes, and AM and PM.
      expect(await linesIn(page, "columns", column, "right")).toEqual([line, line, "none"]);
      expect(await linesIn(page, "columns-without-lines", column, "right")).toEqual([
        "none",
        "none",
        "none",
      ]);
    });

    test("divide-x draws its line between words and between parts of ours", async ({ page }) => {
      const line = await computedColor(page, "var(--border)");
      expect(await linesIn(page, "words", "span", "right")).toEqual([line, "none"]);
      const parts = "[data-slot=stack] > [data-slot=stack]";
      expect(await linesIn(page, "parts", parts, "right")).toEqual([line, "none"]);
    });
  });
}

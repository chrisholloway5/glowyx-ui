import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { fixture } from "./support.js";

const ui = join(import.meta.dirname, "..");
const open = fixture("both-stylesheets");

/** What an app with Tailwind of its own gets from glowyx-ui/theme.css. */
async function withTailwind(): Promise<string> {
  const input = '@import "tailwindcss" source(none);@import "glowyx-ui/theme.css";';
  const compiler = await compile(input, { base: ui, onDependency: () => {} });
  return compiler.build(new Scanner({ sources: compiler.sources }).scan());
}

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
    const tailwind = await withTailwind();
    await page.evaluate((css) => {
      const [ours, apps] = document.querySelectorAll("style");
      if (!ours || !apps) throw new Error("not the page of support.ts");
      ours.textContent = css;
      apps.textContent = "";
    }, tailwind);
    expect(prebuilt).toEqual(await boxes(page));
  });
}

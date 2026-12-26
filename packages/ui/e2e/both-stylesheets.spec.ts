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

/**
 * The margins, paddings and lines of each part of ours, by its name and its place among those, and of the
 * plain elements in a Prose.
 */
const boxes = (page: Page) =>
  page.evaluate(() => {
    const count = new Map<string, number>();
    const found: Record<string, string> = {};
    for (const el of document.querySelectorAll<HTMLElement>("[data-slot],[data-prose]>*")) {
      const slot = el.dataset.slot ?? el.localName;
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
        // Without a reset a plain element has no style for the line that it hasn't got.
        const kind = line === "0px" && !el.dataset.slot ? "" : look;
        return `${side} ${margin} ${padding} ${line} ${kind}`;
      });
      found[`${slot} ${at + 1}`] = sides.join(", ");
    }
    return found;
  });

// styles.css ends with a reset for all that has a data-slot, and an app may have one for every element. A
// rule that weighs nothing loses to both. With Tailwind it doesn't: there the reset is a layer below.
for (const { app, host, known } of [
  { app: "of no styles", host: "body{margin:0}" },
  { app: "with a reset", host: "*{margin:0;padding:0;box-sizing:border-box}" },
  {
    app: "with a reset of borders too",
    host: "*{margin:0;padding:0;box-sizing:border-box;border:0 solid}",
    // The footer of the Table, a row without a pinned cell: its line weighs nothing, and is lost.
    known: {
      "table-cell 4":
        "top 0px 10px 0px solid, right 0px 12px 0px solid, bottom 0px 10px 0px solid, left 0px 12px 0px solid",
    },
  },
]) {
  test(`styles.css gives each part the box that it has with Tailwind, in an app ${app}`, async ({
    page,
  }) => {
    await open(page, { host });
    const prebuilt = await boxes(page);
    expect(Object.keys(prebuilt).length).toBeGreaterThan(300);
    await wear(page, await withTailwind());
    expect(prebuilt).toEqual({ ...(await boxes(page)), ...known });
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

const red = "rgb(255, 0, 0)";
const grey = "rgb(229, 231, 235)";

for (const route of ["styles.css", "Tailwind"]) {
  test.describe(`with ${route}`, () => {
    // styles.css has no red, so an app without Tailwind writes that class itself.
    const apps = `.divide-red-500>:not(:last-child){border-color:${red}}`;
    const classes = ["border", "divide-x", "divide-x-0", "divide-border", "divide-red-500"];

    test.beforeEach(async ({ page }) => {
      await openOwn(page, { host: apps });
      if (route === "Tailwind") {
        await wear(page, `${await withTailwind(classes)}:root{--color-red-500:${red}}`);
      }
    });

    test("the lines an app draws between the cells of a table keep their colour", async ({
      page,
    }) => {
      expect(await linesIn(page, "divided-row", "td", "right")).toEqual([red, "none", red, "none"]);
    });

    test("a row without a pinned cell has the line of the others", async ({ page }) => {
      const line = await computedColor(page, "var(--border)");
      expect(await linesIn(page, "pinned", "th,td", "bottom")).toEqual([
        ...[line, line, line, line, line],
        ...["none", "none", "none"],
      ]);
      expect(await linesIn(page, "pinned", "tfoot td", "top")).toEqual([line]);
    });

    test("a table in a pinned one gets no lines from it", async ({ page }) => {
      const none = Array.from({ length: 4 }, () => "none");
      expect(await linesIn(page, "without-lines", "td td", "bottom")).toEqual(none);
      expect(await linesIn(page, "of-the-app", "td td", "bottom")).toEqual(["none", "none"]);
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

    test("a picture of the app's own reaches into the cover of a HoverCard, if it has one", async ({
      page,
    }) => {
      const card = await computedColor(page, "var(--popover)");
      const picture = (name: string) => page.getByTestId(name).locator("[data-slot=avatar]");
      const ring = (name: string) => picture(name).evaluate((el) => getComputedStyle(el).boxShadow);
      await expect(picture("cover")).toHaveCSS("margin-top", "-36px");
      expect(await ring("cover")).toContain(`${card} 0px 0px 0px 4px`);
      await expect(picture("no-cover")).toHaveCSS("margin-top", "0px");
      expect(await ring("no-cover")).not.toMatch(/[1-9]\d*px/);
    });
  });
}

test("a border on the cells has one colour, that of an app's rule for all elements", async ({
  page,
}) => {
  await openOwn(page);
  // Before styles.css, as in an app that loads it last.
  await page.evaluate((css) => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.prepend(style);
  }, `*{border-color:${grey}}`);
  for (const side of ["top", "right", "bottom", "left"]) {
    const colours = await linesIn(page, "framed-cells", "td", side);
    expect(colours, side).toEqual([grey, grey, grey, grey]);
  }
});

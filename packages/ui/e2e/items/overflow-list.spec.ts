import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { seenFromLeft } from "./page.js";

const open = fixture("../items/overflow-list.fixture");

const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );

const setWidth = async (page: Page, width: number) => {
  await page.getByTestId("box").evaluate((box, width) => {
    box.style.width = `${width}px`;
  }, width);
  await frames(page);
};

/** What is seen in a row: how many things, on how many lines, and whether one sticks out. */
const look = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((row) => {
    const cells = [...row.children].filter((el) => {
      const { display, visibility } = getComputedStyle(el);
      return display !== "none" && visibility === "visible";
    });
    const box = row.getBoundingClientRect();
    const rects = cells.map((cell) => cell.getBoundingClientRect());
    return {
      cells: cells.length,
      lines: new Set(rects.map(({ top, height }) => Math.round(top + height / 2))).size,
      out: rects.some(({ left, right }) => left < box.left - 0.2 || right > box.right + 0.2),
      more: row.querySelector("[data-slot=overflow-list-more]")?.textContent ?? "",
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`fits at every width and comes to rest, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    for (let width = 900; width >= 100; width -= 37) {
      await setWidth(page, width);
      for (const [name, lines] of [
        ["one", 1],
        ["two", 2],
        ["middle", 2],
      ] as const) {
        const now = await look(page, name);
        expect(now.out, `${name} at ${width}`).toBe(false);
        expect(now.lines, `${name} at ${width}`).toBeLessThanOrEqual(lines);
      }
      // Nothing comes and goes once the width stands still.
      const rest = await look(page, "two");
      await frames(page);
      expect(await look(page, "two")).toEqual(rest);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1280,
    );
  });
}

test("the plus stands before its number from right to left too", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await setWidth(page, 300);
  const more = page.getByTestId("one").locator("[data-slot=overflow-list-more] [aria-hidden]");
  expect(await seenFromLeft(more)).toMatch(/^\+\d+$/);
});

test("a line more holds more", async ({ page }) => {
  await open(page);
  await setWidth(page, 300);
  const [one, two] = [await look(page, "one"), await look(page, "two")];
  expect(two.cells).toBeGreaterThan(one.cells);
  expect(two.lines).toBe(2);
});

test("the last one gets narrower, with an ellipsis, and is itself again with room", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const button = page.getByTestId("long").getByRole("button").first();
  const natural = (await button.boundingBox())?.width ?? 0;
  await setWidth(page, 200);
  const cut = await button.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(cut).toBe(true);
  expect(await look(page, "long")).toMatchObject({ cells: 2, out: false, more: "1 more" });
  await setWidth(page, 900);
  expect((await button.boundingBox())?.width).toBeCloseTo(natural, 0);
  expect((await look(page, "long")).cells).toBe(2);
  expect((await look(page, "long")).more).toBe("");
});

test("on paper every item is there", async ({ page }) => {
  await open(page);
  await setWidth(page, 300);
  await page.emulateMedia({ media: "print" });
  const now = await look(page, "one");
  expect(now.cells).toBe(14);
  expect(now.lines).toBeGreaterThan(1);
  expect(now.out).toBe(false);
});

test("items narrower than the more button stay away until they have room", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const width of [260, 220, 180, 140, 200]) {
    await setWidth(page, width);
    const now = await look(page, "short");
    expect(now, `at ${width}`).toMatchObject({ cells: 2, out: false, more: "2 more" });
  }
  await setWidth(page, 900);
  expect((await look(page, "short")).cells).toBe(3);
});

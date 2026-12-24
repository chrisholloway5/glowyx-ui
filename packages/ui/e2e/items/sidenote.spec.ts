import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sidenote");
const everywhere = { tag: "@engines" };

const notes = (page: Page) => page.getByRole("note", { name: "Side note" });
const buttons = (page: Page) => page.getByRole("button", { name: /^Side note/ });

async function box(of: Locator) {
  const { x, y, width, height } = (await of.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  return { left: x, right: x + width, top: y, bottom: y + height, width, height };
}
const boxes = async (page: Page) =>
  Promise.all((await page.locator("[data-slot=sidenote]").all()).map(box));

/** The lines of a paragraph's own words, without its notes. */
const linesOf = (paragraph: Locator) =>
  paragraph.evaluate((el) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .flatMap((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].map(({ left, right, top, bottom }) => ({
          left,
          right,
          top,
          bottom,
        }));
      }),
  );

test.describe("in the margin", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test(
    "notes stand below each other beside the text, without a script",
    everywhere,
    async ({ page }) => {
      await open(page, "End", { hydrate: "never" });
      await expect(buttons(page)).toHaveCount(0);
      await expect(notes(page)).toHaveCount(3);
      const area = await box(page.getByTestId("area"));
      const all = await boxes(page);
      for (const [i, note] of all.entries()) {
        expect(note.width).toBeCloseTo(224, 0);
        expect(note.right).toBeCloseTo(area.right, 0);
        if (i > 0) expect(note.top).toBeGreaterThan((all[i - 1]?.bottom ?? 0) + 15);
      }
      // The text keeps its lines beside a long note, and doesn't wait for it.
      const second = await box(page.getByTestId("second"));
      expect(second.top).toBeLessThan(all[0]?.bottom ?? 0);
      const lines = await linesOf(page.getByTestId("second"));
      expect(Math.max(...lines.map(({ right }) => right))).toBeLessThanOrEqual(area.right - 255);
      // What follows the area begins below the last note.
      expect((await box(page.getByTestId("after"))).top).toBeGreaterThan(all[2]?.bottom ?? 0);
    },
  );

  test("the start is the left, and from right to left the end is", everywhere, async ({ page }) => {
    for (const [scene, dir, edge] of [
      ["Start", "ltr", "left"],
      ["Start", "rtl", "right"],
      ["End", "rtl", "left"],
    ] as const) {
      await open(page, scene, { dir });
      const area = await box(page.getByTestId("area"));
      for (const note of await boxes(page)) expect(note[edge]).toBeCloseTo(area[edge], 0);
    }
  });

  test("with two margins the paragraphs take turns", everywhere, async ({ page }) => {
    await open(page, "Alternate");
    const area = await box(page.getByTestId("area"));
    const [first, second, third] = await boxes(page);
    expect(first?.right).toBeCloseTo(area.right, 0);
    expect(second?.right).toBeCloseTo(area.right, 0);
    expect(third?.left).toBeCloseTo(area.left, 0);
    // On its own side it needn't wait for the end of the one before.
    expect(third?.top).toBeLessThan(second?.bottom ?? 0);
  });

  test("the width of the box decides, not that of the window", everywhere, async ({ page }) => {
    await open(page, "Tight");
    await expect(buttons(page)).toHaveCount(3);
    await open(page, "Enough");
    await expect(buttons(page)).toHaveCount(0);
  });

  test("a parent that shrinks to fit leaves room to read, on a phone too", async ({ page }) => {
    await open(page, "Shrunk");
    expect((await box(page.getByTestId("area"))).width).toBeCloseTo(320, 0);
    await page.setViewportSize({ width: 320, height: 800 });
    const area = await box(page.getByTestId("area"));
    expect(area.width).toBeCloseTo(240, 0);
    expect(area.right).toBeLessThanOrEqual(320);
  });

  test("the line under a note takes the brand's colour with its mark", async ({ page }) => {
    await open(page, "End");
    const line = () =>
      notes(page)
        .nth(1)
        .evaluate((el) => getComputedStyle(el).borderInlineStartColor);
    const calm = await line();
    await page.locator("[data-slot=sidenote-mark]").nth(1).hover();
    await expect.poll(line).not.toBe(calm);
  });
});

test.describe("without a margin", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("the mark opens the note under its line", everywhere, async ({ page }) => {
    await open(page, "End");
    await expect(notes(page)).toHaveCount(0);
    const button = buttons(page).nth(1);
    await button.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(notes(page)).toHaveCount(1);
    const [area, mark, note] = await Promise.all([
      box(page.getByTestId("area")),
      box(button),
      box(notes(page)),
    ]);
    expect(note.width).toBeCloseTo(area.width, 0);
    // Under this line, and not under the paragraph.
    expect(note.top - mark.bottom).toBeGreaterThanOrEqual(-4);
    expect(note.top - mark.bottom).toBeLessThan(20);
    const lines = await linesOf(page.locator("p").first());
    expect(lines.some(({ top }) => top >= note.bottom)).toBe(true);
    for (const line of lines) expect(line.top >= note.bottom || line.bottom <= note.top).toBe(true);
    await button.press("Space");
    await expect(notes(page)).toHaveCount(0);
  });

  test("in forced colours an open mark is filled", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await open(page, "End");
    const chips = page.locator("[data-slot=sidenote-chip]");
    const fill = (at: number) =>
      chips.nth(at).evaluate((el) => getComputedStyle(el).backgroundColor);
    await buttons(page).first().press("Enter");
    await expect.poll(async () => (await fill(0)) !== (await fill(1))).toBe(true);
  });

  test("a note stays open when the phone is turned and turned back", async ({ page }) => {
    await open(page, "End");
    await buttons(page).first().click();
    await page.setViewportSize({ width: 800, height: 360 });
    await expect(buttons(page)).toHaveCount(0);
    await expect(notes(page)).toHaveCount(3);
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(notes(page)).toHaveCount(1);
  });

  test("paper, and a page without a script, show every note", async ({ page }) => {
    await open(page, "End");
    await page.emulateMedia({ media: "print" });
    await expect(notes(page)).toHaveCount(3);
    await expect(buttons(page)).toHaveCount(0);
  });

  test("a mark is 24px to press, and changes no line", everywhere, async ({ page }) => {
    await open(page, "Lines");
    // Its number takes some room of its own, which in a wider font is that of another line.
    await page.addStyleTag({ content: "body{font-family:Arial!important}" });
    const button = await box(buttons(page).first());
    expect(button.width).toBeGreaterThanOrEqual(24);
    expect(button.height).toBeGreaterThanOrEqual(24);
    const plain = await box(page.getByTestId("plain"));
    const marked = await box(page.getByTestId("marked"));
    expect(marked.height).toBeCloseTo(plain.height, 0);
  });

  test("a mark never begins a line", everywhere, async ({ page }) => {
    await open(page, "Lines");
    const apart = await page.getByTestId("breaks").evaluateAll(
      (all) =>
        all.filter((paragraph) => {
          const word = paragraph.querySelector("span")?.getBoundingClientRect();
          const mark = paragraph.querySelector("button")?.getBoundingClientRect();
          return !word || !mark || mark.top > word.bottom - 4;
        }).length,
    );
    expect(apart).toBe(0);
  });
});

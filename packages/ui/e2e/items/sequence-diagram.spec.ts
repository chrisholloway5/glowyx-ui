import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sequence-diagram");

const rects = (page: Page, name: string) =>
  page.locator(`[data-slot=sequence-diagram-${name}]`).evaluateAll((all) =>
    all.map((el) => {
      const { left, right, top, bottom, width } = el.getBoundingClientRect();
      return { left, right, top, bottom, width };
    }),
  );

for (const dir of ["ltr", "rtl"] as const) {
  for (const width of [560, 900]) {
    test(`no text lies on a life line, ${dir} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "Columns", { dir });
      const words = await rects(page, "words");
      const lines = (await rects(page, "life-line")).filter(({ bottom, top }) => bottom > top);
      const bars = await rects(page, "bar");
      expect(words).toHaveLength(7);
      expect(bars.length).toBeGreaterThan(3);
      for (const word of words) {
        for (const line of [...lines, ...bars]) {
          const meet =
            line.left < word.right &&
            line.right > word.left &&
            line.top < word.bottom - 1 &&
            line.bottom > word.top + 1;
          expect(meet, JSON.stringify([word, line])).toBe(false);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

test("arrows go from one life line to the other, and turn round with the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 900 });
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "Columns", { dir });
    const [browser, server] = await rects(page, "actor");
    const [arrow] = await rects(page, "arrow");
    const [head] = await rects(page, "head");
    if (!browser || !server || !arrow || !head) throw new Error("Nothing is drawn.");
    const middle = (box: { left: number; right: number }) => (box.left + box.right) / 2;
    const [first, second] = [middle(browser), middle(server)].sort((a, b) => a - b) as [
      number,
      number,
    ];
    expect(Math.abs(arrow.left - first)).toBeLessThan(8);
    expect(Math.abs(arrow.right - second)).toBeLessThan(8);
    // The head is at the server's end.
    expect(Math.abs(middle(head) - middle(server))).toBeLessThan(14);
  }
});

test("the heads stay in view while the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Long");
  await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
  const [head] = await rects(page, "actor");
  expect(head?.top).toBeGreaterThanOrEqual(0);
  expect(head?.top).toBeLessThan(10);
});

test("the focus never hides under the heads, below a bar of the page either", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Long");
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-sticky-top", "80px"),
  );
  await page.getByRole("button").nth(30).focus();
  const covered: number[] = [];
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Shift+Tab");
    covered.push(
      await page.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const head = document.querySelector("[data-slot=sequence-diagram-actor]");
        const own = document.activeElement?.getBoundingClientRect().top ?? 0;
        return (head?.getBoundingClientRect().bottom ?? 0) - own;
      }),
    );
  }
  expect(Math.max(...covered)).toBeLessThanOrEqual(0);
});

test("a narrow one is a list without the drawing", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Columns");
  await expect(page.getByText("Browser to Server:")).toBeVisible();
  await expect(page.locator("[data-slot=sequence-diagram-arrow]").first()).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

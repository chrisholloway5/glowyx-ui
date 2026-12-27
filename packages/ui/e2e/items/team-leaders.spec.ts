import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const people = ["Maud", "Joris", "Idun", "Pim"].map((name, at) => ({
  id: name,
  name,
  role: "Gardens",
  words: "I draw last. First I want to know where the dog sleeps.",
  about: "Began with a van and forty hornbeams. ".repeat(at === 1 ? 24 : 4),
}));
const alike = people.map((person) => ({ ...person, about: "Began with a van." }));

const open = (page: Page, props: Readonly<Record<string, unknown>> = {}, dir?: "rtl") =>
  openPiece(page, { id: "team-leaders", show: "block" }, { props, ...(dir && { dir }) });

/** The words and the picture of each person, from the page's start. */
const boxes = (page: Page) =>
  page.locator("article").evaluateAll((articles) =>
    articles.map((article) => {
      const [words, picture] = [...article.children].map((child) => {
        const { left, right, top, bottom } = child.getBoundingClientRect();
        return { left, right, top: top + scrollY, bottom: bottom + scrollY };
      });
      if (!words || !picture) throw new Error("Somebody has no words or no picture");
      return { words, picture };
    }),
  );

test("nothing lies over anything, at any width", { tag }, async ({ page }) => {
  for (const props of [{}, { people }]) {
    await open(page, props);
    for (const width of [320, 640, 672, 700, 860, 1023, 1088, 1280, 1500]) {
      await page.setViewportSize({ width, height: 900 });
      const all = (await boxes(page)).flatMap(({ words, picture }) => [words, picture]);
      all.forEach((one, at) => {
        for (const other of all.slice(at + 1)) {
          const across = Math.min(one.right, other.right) - Math.max(one.left, other.left);
          const down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
          expect(Math.min(across, down), `at ${width} px`).toBeLessThan(1);
        }
      });
    }
  }
});

test("on a wide page the pictures change sides, and each begins beside the last", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const dir of [undefined, "rtl"] as const) {
    await open(page, { people: alike }, dir);
    const all = await boxes(page);
    expect(all).toHaveLength(4);
    all.forEach(({ words, picture }, at) => {
      expect(picture.left < words.left).toBe((at % 2 === 0) === (dir !== "rtl"));
      const last = all[at - 1];
      if (!last) return;
      expect(last.picture.bottom - picture.top).toBeGreaterThan(90);
      // Beside, and not over.
      expect(words.top).toBeGreaterThanOrEqual(last.picture.bottom);
    });
  }
});

test("on a phone the picture comes first and is a little less tall", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  for (const { words, picture } of await boxes(page)) {
    expect(picture.bottom).toBeLessThan(words.top);
    expect(picture.bottom - picture.top).toBeCloseTo((picture.right - picture.left) * 1.2, 0);
  }
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("numbered-clauses");
const everywhere = { tag: "@engines" };

const number = (page: Page, text: string) =>
  page.locator("[data-slot=clause-number]").filter({ hasText: new RegExp(`^${text}$`) });
const clause = (page: Page, id: string) => page.locator(`#${id}`);
const box = async (of: Locator) =>
  (await of.boundingBox()) ?? { x: Number.NaN, y: Number.NaN, width: 0, height: 0 };

test("copies the numbers with the words", everywhere, async ({ page }) => {
  await open(page, "Deep");
  const text = await page.evaluate(() => {
    getSelection()?.selectAllChildren(document.querySelector("[data-slot=clauses]") as Element);
    return String(getSelection()).replace(/\s+/g, " ");
  });
  expect(text).toContain("1 Scope 1.1 As in clause 12.10(a)(ii), which comes later.");
  expect(text).toContain("(ii) to do harm (A) to people, or (B) to things.");
});

test("goes to the clause of a reference, and marks it", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await open(page, "Long");
  const target = clause(page, "part-20");
  const mark = () => target.evaluate((el) => getComputedStyle(el, "::before").backgroundColor);
  const before = await mark();
  await page.getByRole("link", { name: "20" }).nth(1).click();
  await expect(target).toBeInViewport();
  expect((await box(target)).y).toBeGreaterThanOrEqual(0);
  await expect.poll(mark).not.toBe(before);
});

for (const width of [320, 900]) {
  test(`puts the words of two levels on one line down the page, at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Deep");
    const title = await box(clause(page, "scope").locator("[data-slot=clause-title]"));
    const words = await box(clause(page, "scope").locator("[data-slot=clause-text]").first());
    expect(words.x).toBeCloseTo(title.x, 0);
    // A number of five signs keeps clear of the words beside it.
    const long = await box(number(page, "12.10"));
    const beside = await box(clause(page, "ten").locator("[data-slot=clause-text]").first());
    expect(beside.x).toBeGreaterThan(long.x + long.width);
    // The innermost of five levels has room for its words.
    const last = await box(page.getByText("to people, or"));
    expect(last.width).toBeGreaterThan(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test(
  "has everything at its place on paper too, where a title and its clauses are blocks",
  everywhere,
  async ({ page }) => {
    await open(page, "Deep");
    const places = () =>
      page
        .locator("[data-slot=clause-number], [data-slot=clause-title], [data-slot=clause-text]")
        .evaluateAll((all) => {
          const top = all[0]?.getBoundingClientRect().top ?? 0;
          return all.map((each) => {
            const range = document.createRange();
            range.selectNodeContents(each);
            const { left, top: own } = range.getBoundingClientRect();
            return [Math.round(left), Math.round(own - top)];
          });
        });
    const seen = await places();
    await page.emulateMedia({ media: "print" });
    // A grid would be parted between the title and the first clause.
    const part = page.locator("[data-slot=clause][data-level='1']", {
      has: page.locator("> [data-slot=clause-title]"),
    });
    await expect(part.first()).toHaveCSS("display", "block");
    expect(await places()).toEqual(seen);
  },
);

test(
  "keeps the signs of a number in their order from right to left",
  everywhere,
  async ({ page }) => {
    await open(page, "RightToLeft");
    const places = await page.getByRole("link", { name: /12\.10\(a\)\(ii\)/ }).evaluate((link) => {
      const text = link.querySelector("bdi")?.firstChild as Text;
      return [...text.data].map((_, at) => {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        return Math.round(range.getBoundingClientRect().left);
      });
    });
    expect(places).toEqual([...places].sort((a, b) => a - b));
  },
);

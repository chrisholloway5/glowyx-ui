import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

// Without ligatures, which end where a mark begins: "ffi" is one sign in some fonts.
const open = fixture("../items/search-highlight.fixture", "main{font-variant-ligatures:none}");

const width = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((text) => text.getBoundingClientRect().width);

test("a fill moves no letter", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("marked").locator("mark")).not.toHaveCount(0);
  expect(Math.abs((await width(page, "marked")) - (await width(page, "plain")))).toBeLessThan(1);
});

test("an underline leaves the browser's own yellow and black away", async ({ page }) => {
  await open(page);
  const mark = page.getByTestId("underlined").locator("mark");
  const { background, color, around } = await mark.evaluate((mark) => ({
    background: getComputedStyle(mark).backgroundColor,
    color: getComputedStyle(mark).color,
    around: getComputedStyle(mark.parentElement as Element).color,
  }));
  expect(background).toBe("rgba(0, 0, 0, 0)");
  expect(color).toBe(around);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("a fill has the system's colours for marked text", async ({ page }) => {
    await open(page);
    const mark = page.getByTestId("marked").locator("mark").first();
    const [background, color] = await mark.evaluate((mark) => {
      const style = getComputedStyle(mark);
      return [style.backgroundColor, style.color];
    });
    expect(background).toBe(await computedColor(page, "Mark"));
    expect(color).toBe(await computedColor(page, "MarkText"));
  });
});

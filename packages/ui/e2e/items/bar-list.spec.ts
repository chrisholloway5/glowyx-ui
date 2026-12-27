import { expect, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/bar-list.fixture");

for (const dir of ["ltr", "rtl"] as const) {
  test(`long names wrap and are whole on a phone, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, { dir });
    const cut = await page.getByRole("listitem").evaluateAll((rows) =>
      rows.flatMap((row) =>
        [row, ...row.querySelectorAll("*")]
          .filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 1)
          .filter((el) => getComputedStyle(el).overflow !== "visible")
          .map((el) => el.textContent),
      ),
    );
    expect(cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("in large text on a phone a name isn't cut inside a word, and the numbers stay in line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await open(page);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const name = page.getByText("Priyanka Venkataraghavan");
  const lines = await name.evaluate((element) => {
    const text = element.firstChild as Text;
    return text.data.split(" ").map((word) => {
      const range = document.createRange();
      range.setStart(text, text.data.indexOf(word));
      range.setEnd(text, text.data.indexOf(word) + word.length);
      return new Set(Array.from(range.getClientRects()).map(({ top }) => Math.round(top))).size;
    });
  });
  expect(lines).toEqual([1, 1]);
  const ends = await page
    .locator("[data-slot=bar-list-value] > bdi")
    .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().right)));
  expect(new Set(ends).size).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  // In a very narrow place no number takes a second line either: they have the room to themselves.
  await page.setViewportSize({ width: 280, height: 900 });
  const pieces = await page
    .locator("[data-slot=bar-list-value] > bdi, [data-slot=bar-list-share] > bdi")
    .evaluateAll((all) => all.map((one) => one.getClientRects().length));
  expect(new Set(pieces)).toEqual(new Set([1]));
});

test("the button keeps the focus and its place in sight", async ({ page }) => {
  await open(page);
  const rows = page.getByRole("listitem");
  await expect(rows).toHaveCount(4);
  await page.getByRole("button", { name: "Show all 12" }).focus();
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(12);
  const fewer = page.getByRole("button", { name: "Show fewer" });
  await expect(fewer).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Show all 12" })).toBeInViewport();
});

test("a description is no longer grey under the pointer, where the bar is stronger", async ({
  page,
}) => {
  await open(page);
  const text = page.locator("[data-slot=bar-list-description]");
  await expect(text).toHaveCSS("color", await computedColor(page, "var(--muted-foreground)"));
  await page.getByRole("link").hover();
  await expect(text).toHaveCSS("color", await computedColor(page, "var(--foreground)"));
});

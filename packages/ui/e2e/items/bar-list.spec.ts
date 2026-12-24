import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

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

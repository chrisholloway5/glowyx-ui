import { expect, test } from "@playwright/test";
import { pagesWith } from "../../../packages/ui/test/pdf";

for (const format of ["A4", "Letter"]) {
  test(`the dashboard prints each card whole, on ${format}`, async ({ page }) => {
    await page.goto("/blocks/analytics-dashboard/");
    // A colour for all the text of each card. A border is no use here: the PDF holds the one of a card at
    // the top of the next page as well, just outside this one.
    const colors = await page.locator("[data-slot=card]").evaluateAll((cards) =>
      cards.map((card, i) => {
        const color = `#40${(i + 16).toString(16)}80`;
        for (const el of card.querySelectorAll<HTMLElement>("*")) el.style.color = color;
        return color;
      }),
    );
    expect(colors).toHaveLength(10);
    const pdf = await page.pdf({ format });
    expect(colors.map((color) => pagesWith(pdf, color).length)).toEqual(colors.map(() => 1));
  });
}

test("the hidden link to the content stays off paper", async ({ page }) => {
  await page.goto("/blocks/analytics-dashboard/");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("a[href='#content']")).toBeHidden();
});

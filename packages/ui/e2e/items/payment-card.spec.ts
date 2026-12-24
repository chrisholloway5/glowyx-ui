import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/payment-card.fixture");

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`a press turns the card, and only one side shows (motion: ${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openPage(page);
    const front = page.getByText("Valid thru").first();
    const back = page.locator("[data-slot=payment-card-back-text]").first();
    await expect(front).toBeVisible();
    await expect(back).toBeHidden();
    // In the middle of the card, where a word could lie over the button.
    await page.getByRole("button", { name: /^Turning/ }).click();
    await expect(back).toBeVisible();
    await expect(front).toBeHidden();
    if (reducedMotion === "reduce") {
      await expect(page.locator("[data-slot=payment-card-back]").first()).toHaveCSS(
        "transform",
        "none",
      );
    }
    await page.keyboard.press("Enter");
    await expect(front).toBeVisible();
    await expect(back).toBeHidden();
  });
}

test("a card fits its place, keeps its shape, and cuts what is too long", async ({ page }) => {
  await openPage(page);
  for (const [label, width] of [
    ["Narrow", 160],
    ["Wide", 420],
  ] as const) {
    const card = page.getByRole("img", { name: new RegExp(`^${label}`) });
    const box = await card.boundingBox();
    expect(box?.width).toBeCloseTo(width, 0);
    expect(box?.height).toBeCloseTo((width * 54) / 85.6, 0);
    const overflowing = await card.evaluate((root) => {
      const { right, bottom } = root.getBoundingClientRect();
      return [...root.querySelectorAll("[data-slot]")]
        .filter((part) => {
          const own = part.getBoundingClientRect();
          return own.right > right + 1 || own.bottom > bottom + 1;
        })
        .map((part) => part.getAttribute("data-slot"));
    });
    expect(overflowing).toEqual([]);
  }
});

test("from right to left all of it begins at the right", async ({ page }) => {
  await openPage(page);
  const card = page.getByRole("img", { name: /^Mirrored/ });
  const ends = await card.evaluate((root) =>
    ["chip", "number", "name", "date"].map((part) => {
      const range = document.createRange();
      const found = root.querySelector(`[data-slot=payment-card-${part}]`);
      if (found) range.selectNodeContents(found);
      return part === "chip"
        ? found?.getBoundingClientRect().right
        : range.getBoundingClientRect().right;
    }),
  );
  for (const end of ends) expect(Math.abs((end ?? 0) - (ends[0] ?? 0))).toBeLessThan(3);
});

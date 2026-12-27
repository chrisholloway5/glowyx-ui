import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/plan-picker.fixture");

const plans = (page: Page) => page.locator("#chosen").getByRole("radiogroup", { name: "Plan" });
const frames = (page: Page) =>
  page.locator("#chosen [data-slot=choice-card]").evaluateAll((all) =>
    all.map((each) => {
      const { top, height } = each.getBoundingClientRect();
      return { top: Math.round(top), height: Math.round(height) };
    }),
  );

test("the keys choose a plan, and its link and the switch are stops of their own", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const starter = plans(page).getByRole("radio", { name: /^Starter/ });
  const studio = plans(page).getByRole("radio", { name: /^Studio/ });
  await starter.focus();
  await page.keyboard.press("Space");
  await expect(starter).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(studio).toBeChecked();
  await expect(studio).toBeFocused();
  await expect(page.locator("#chosen-value")).toHaveText("studio 2");
  // The arrows of the switch don't choose a plan.
  const periods = page.locator("#chosen").getByRole("radiogroup", { name: "Billing period" });
  await periods.getByRole("radio", { name: "Monthly" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(periods.getByRole("radio", { name: /Yearly/ })).toBeChecked();
  await expect(studio).toBeChecked();
  await expect(page.locator("#chosen-value")).toHaveText("studio 2");
  // Nor do those on the link of the plan without a price.
  const talk = page.locator("#chosen").getByRole("link", { name: "Talk to us Group" });
  await talk.focus();
  await page.keyboard.press("ArrowDown");
  await expect(talk).toBeFocused();
  await expect(studio).toBeChecked();
});

test("a press anywhere on a card chooses it, and one on a link in it doesn't", async ({ page }) => {
  await openPage(page);
  await plans(page).getByText("Everything in Agency").click();
  await expect(page.locator("#chosen-value")).toHaveText("agency 1");
  await page.locator("#chosen [data-slot=choice-card]").first().getByRole("link").click();
  await expect(page).toHaveURL(/#more-starter$/);
  await expect(page.locator("#chosen-value")).toHaveText("agency 1");
});

test("cards stand beside each other with one height, which the period leaves alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await openPage(page);
  const before = await frames(page);
  expect(new Set(before.map(({ top }) => top)).size).toBe(1);
  expect(new Set(before.map(({ height }) => height)).size).toBe(1);
  await page
    .locator("#chosen")
    .getByRole("radio", { name: /Yearly/ })
    .click();
  await expect(page.locator("#chosen").getByText("Billed €240 once a year")).toBeVisible();
  expect(await frames(page)).toEqual(before);
});

test("cards are rows in one frame on a phone, and the period leaves their height alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPage(page);
  const before = await frames(page);
  for (const [index, { top }] of before.entries()) {
    const last = before[index - 1];
    // One line between two of them.
    if (last) expect(Math.abs(last.top + last.height - top - 1)).toBeLessThanOrEqual(1);
  }
  await page
    .locator("#chosen")
    .getByRole("radio", { name: /Yearly/ })
    .click();
  await expect(page.locator("#chosen").getByText("Billed €240 once a year")).toBeVisible();
  expect(await frames(page)).toEqual(before);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large prices fit into 220 pixels, ${dir}`, async ({ page }) => {
    await openPage(page);
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    const out = await page.locator("#long").evaluate((section) => {
      const room = section.getBoundingClientRect();
      return [...section.querySelectorAll<HTMLElement>("*")]
        .filter((each) => !each.closest(".sr-only, input"))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < room.left - 1 || right > room.right + 1);
        })
        .map((each) => `${each.tagName} ${each.dataset.slot} ${each.textContent?.slice(0, 20)}`);
    });
    expect(out).toEqual([]);
  });
}

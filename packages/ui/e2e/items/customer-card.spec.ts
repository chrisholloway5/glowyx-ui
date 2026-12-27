import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/customer-card.fixture");

test("at 16rem it is one column, and long addresses stay inside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await render(page);
  const card = page.getByRole("article");
  await expect(card).toBeVisible();
  const box = await card.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(257);
  expect(await card.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  const facts = await card
    .locator("[data-slot=customer-card-fact]")
    .evaluateAll((all) => all.map((fact) => fact.getBoundingClientRect().left));
  expect(new Set(facts.map(Math.round)).size).toBe(1);
});

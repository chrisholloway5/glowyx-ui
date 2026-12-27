import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/stage-path.fixture");

test("at 320px it shows the neighbours, and all of them in a menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  const list = page.getByRole("list", { name: "Stages" });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "7 stages" }).click();
  await page.getByRole("menuitem", { name: "Qualified" }).click();
  await expect(list.locator("[aria-current=step]")).toContainText("Qualified");
});

test("asks for what is missing, and Escape goes back to the button", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await render(page);
  const next = page.getByRole("button", { name: "Move to Offer" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Before Offer" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(next).toBeFocused();
});

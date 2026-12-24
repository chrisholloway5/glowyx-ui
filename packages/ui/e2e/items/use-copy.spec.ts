import { expect, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";

const render = fixture("../items/use-copy.fixture");

async function paste(page: Page): Promise<string> {
  const field = page.getByLabel("Paste here");
  await field.fill("");
  await field.press("ControlOrMeta+V");
  return field.inputValue();
}

test.beforeEach(async ({ page }) => {
  const address = "https://glowyx.test/";
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await render(page);
});

test("an entry of a menu that closes on the press still copies", async ({ page }) => {
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Copy link" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute("data-copied", "true");
  expect(await paste(page)).toBe("from the menu");
});

test("the later of two presses decides what is on the clipboard", async ({ page }) => {
  await page.getByRole("button", { name: "Slow" }).click();
  await page.getByRole("button", { name: "Quick" }).click();
  await expect(page.getByRole("status")).toHaveText("copied");
  // Until the slow text has arrived too.
  await page.waitForTimeout(800);
  await expect(page.getByRole("status")).toHaveText("copied");
  expect(await paste(page)).toBe("quick");
});

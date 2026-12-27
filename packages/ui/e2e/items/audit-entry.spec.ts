import { expect, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { fixture } from "../support.js";
import type {} from "./audit-entry.fixture.js";

const open = fixture("../items/audit-entry.fixture");

test("keeps the table within 320 px", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await expect(page.getByRole("table", { name: "Changes" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const table = await page.getByRole("table").boundingBox();
  expect((table?.x ?? 0) + (table?.width ?? 0)).toBeLessThanOrEqual(320);
});

test("goes on with Alt and an arrow and stays on the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Next entry" }).focus();
  const address = page.url();
  await page.keyboard.press("Alt+ArrowRight");
  expect(await page.evaluate(() => window.steps)).toBe(1);
  expect(page.url()).toBe(address);
});

test("opens the raw record as a tree", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Raw record" }).click();
  await expect(page.getByRole("tree", { name: "Raw record" })).toBeVisible();
});

withClipboard("copies the raw record", async ({ page }) => {
  const address = "https://glowyx.test/";
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await open(page);
  await page.getByRole("button", { name: "Copy the record" }).click();
  await expect(page.locator("[data-slot=copy-button][data-copied]")).toBeVisible();
  await page.evaluate(() => document.body.append(document.createElement("textarea")));
  const field = page.locator("textarea");
  await field.press("ControlOrMeta+V");
  await expect(field).toHaveValue('{\n  "id": 1\n}');
});

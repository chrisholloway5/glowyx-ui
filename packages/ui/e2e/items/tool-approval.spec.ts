import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./tool-approval.fixture.js";

const open = fixture("../items/tool-approval.fixture");

test("shows all of a long command: it wraps, and scrolls with the keys", async ({ page }) => {
  await open(page);
  const details = page.getByTestId("details");
  const size = () =>
    details.evaluate((box) => ({
      wide: box.scrollWidth - box.clientWidth,
      high: box.scrollHeight > box.clientHeight,
      top: box.scrollTop,
    }));
  expect(await size()).toEqual({ wide: 0, high: true, top: 0 });
  await expect(page.getByRole("group", { name: "What it will do" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(details).toBeFocused();
  await page.keyboard.press("End");
  await expect(details).toHaveAttribute("data-end", "");
});

test("has two buttons of one size, and gives the focus to the receipt", async ({ page }) => {
  await open(page);
  const deny = page.getByRole("button", { name: "Deny" });
  const allow = page.getByRole("button", { name: "Allow" });
  const [a, b] = [await deny.boundingBox(), await allow.boundingBox()];
  expect(a?.height).toBe(b?.height);
  expect(Math.abs((a?.width ?? 0) - (b?.width ?? 0))).toBeLessThan(6);
  expect(a?.y).toBe(b?.y);
  await allow.press("Enter");
  await expect(page.locator("[data-slot=tool-approval-receipt]")).toBeFocused();
  await expect(page.getByTestId("details")).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show details" })).toBeFocused();
});

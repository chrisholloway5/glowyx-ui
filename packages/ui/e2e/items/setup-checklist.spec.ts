import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/setup-checklist.fixture");

test("is worked through with the keyboard, and never loses the focus", async ({ page }) => {
  await open(page);
  const steps = page.getByRole("region", { name: "First steps" });
  await steps.getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Tab");
  const tick = steps.getByRole("checkbox", { name: "Mark “Read the guide” as done" });
  await expect(tick).toBeFocused();
  await page.keyboard.press("Space");
  await expect(tick).toBeChecked();
  await expect(tick).toBeFocused();
  await expect(page.getByText("It has three pages.")).toBeHidden();

  const invite = steps.getByRole("button", { name: "Invite people" });
  await expect(invite).toBeVisible();
  // The title of the first, the title of the second, then what is open there.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(invite).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(invite).toBeHidden();
  await expect(steps.getByRole("button", { name: /^Invite your team ?, Done$/ })).toBeFocused();
  await expect(steps.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "2 of 2 done");
});

test("is still folded after a reload", async ({ page }) => {
  // Only a page with an address of its own can keep something.
  const address = "https://steps.test/";
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await open(page);
  const steps = page.getByRole("region", { name: "First steps" });
  await steps.getByRole("button", { name: "Steps" }).click();
  await expect(steps.getByRole("list")).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("steps"))).toContain("false");
  await page.reload();
  await open(page);
  await expect(steps.getByRole("progressbar")).toBeVisible();
  await expect(steps.getByRole("list")).toBeHidden();
});

test("a floating one stands clear of a bar and opens above its button", async ({ page }) => {
  await open(page);
  const pill = page.getByRole("button", { name: /^Tour/ });
  const at = await pill.boundingBox();
  const window = page.viewportSize();
  if (!at || !window) throw new Error("no box");
  expect(Math.round(at.y + at.height)).toBe(window.height - 60 - 16);
  expect(Math.round(at.x + at.width)).toBe(window.width - 16);

  await pill.click();
  const popup = page.getByRole("dialog", { name: "Tour" });
  await expect(popup).toBeVisible();
  const box = await popup.boundingBox();
  expect(box && box.y + box.height).toBeLessThanOrEqual(at.y);
  await popup.getByRole("button", { name: "Close" }).click();
  const hint = page.getByText("The tour is under Help.");
  await expect(hint).toBeFocused();
  await expect(pill).toHaveCount(0);
  // Over the page it goes as soon as somebody does something else.
  await page.mouse.click(5, window.height / 2);
  await expect(hint).toHaveCount(0);
});

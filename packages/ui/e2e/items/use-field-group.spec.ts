import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-field-group.fixture");

for (const [form, button] of [
  ["form", "Send the form"],
  ["plain", "Send the plain form"],
] as const) {
  test(`a refused form focuses the first empty part, and is sent once: ${form}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    const group = page.getByTestId(form);
    const send = page.getByRole("button", { name: button, exact: true });
    await send.click();
    await expect(group.getByLabel("Hours")).toBeFocused();
    await page.keyboard.type("14");
    await send.click();
    await expect(group.getByLabel("Minutes")).toBeFocused();
    await expect(page.locator("output")).toBeEmpty();
    await page.keyboard.type("30");
    await page.keyboard.press("Enter");
    await expect(page.locator("output")).toHaveText("hours=14&minutes=30");
  });
}

test("Enter sends a form that has no button", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const group = page.getByTestId("bare");
  await group.getByLabel("Hours").fill("14");
  await group.getByLabel("Minutes").fill("30");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("hours=14&minutes=30");
});

test("the label focuses the first part, and only leaving the group is a blur", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const group = page.getByTestId("form");
  const field = group.locator("[data-slot=field]");
  await page.getByText("Starts at").click();
  await expect(group.getByLabel("Hours")).toBeFocused();
  await page.keyboard.type("14");
  await page.keyboard.press("Tab");
  await expect(group.getByLabel("Minutes")).toBeFocused();
  await expect(field).toHaveAttribute("data-focused");
  await expect(field).not.toHaveAttribute("data-touched");
  await group.getByLabel("Minutes").blur();
  await expect(field).toHaveAttribute("data-touched");
});

test("a click from a part into the group's own popup is no blur", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const field = page.getByTestId("picker");
  await page.getByLabel("Day").click();
  await page.getByLabel("In the popup").click();
  await expect(page.getByLabel("In the popup")).toBeFocused();
  // Long enough for a blur that is only late.
  await page.waitForTimeout(100);
  await expect(field).toHaveAttribute("data-focused");
  await expect(field).not.toHaveAttribute("data-touched");
  await page.getByLabel("In the popup").blur();
  await expect(field).toHaveAttribute("data-touched");
});

test("the input nobody sees doesn't make the page grow", async ({ page }) => {
  await open(page);
  const grows = await page.evaluate(() => {
    const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
    return scrollHeight > clientHeight || scrollWidth > clientWidth;
  });
  expect(grows).toBe(false);
});

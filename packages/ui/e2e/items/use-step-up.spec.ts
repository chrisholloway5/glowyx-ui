import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-step-up.fixture");

for (const item of ["Delete at once", "Delete late"]) {
  test(`the focus goes back to the menu's trigger: ${item}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page);
    const trigger = page.getByRole("button", { name: "More" });
    await trigger.click();
    await page.getByRole("menuitem", { name: item }).click();
    await expect(page.getByRole("dialog", { name: "Confirm to delete it" })).toBeVisible();
    await expect(page.getByLabel("Password")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("status")).toHaveText("Called off");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

for (const isRight of [true, false]) {
  test(`asks over a Confirm Popover, which waits and then closes: ${isRight ? "confirmed" : "called off"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    const trigger = page.getByRole("button", { name: "Remove", exact: true });
    await trigger.click();
    await page.getByRole("button", { name: "Yes, remove it" }).click();
    await expect(page.getByRole("dialog", { name: "Confirm to delete it" })).toBeVisible();
    await expect(page.getByLabel("Password")).toBeFocused();
    if (isRight) await page.getByRole("button", { name: "Confirm" }).click();
    else await page.keyboard.press("Escape");
    await expect(page.getByRole("status")).toHaveText(isRight ? "Deleted" : "Called off");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Remove it?")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("the focus goes back to a pressed button, which Safari doesn't focus by itself", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Delete" });
  await button.click();
  await expect(page.getByLabel("Password")).toBeFocused();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("status")).toHaveText("Deleted");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});

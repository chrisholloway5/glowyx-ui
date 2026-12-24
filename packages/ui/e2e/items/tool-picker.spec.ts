import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/tool-picker.fixture");

test("the list stays open while things are switched, and Escape goes back to the button", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const list = page.getByRole("dialog", { name: "Tools" });
  // The list stays in the page while it is closed, to know what is on. Nobody may meet it there.
  await expect(page.getByRole("switch")).toHaveCount(0);
  await page.getByRole("button", { name: "Tools, 1 on" }).click();
  await expect(list).toBeVisible();

  const notes = page.getByRole("switch", { name: "Notes" });
  await notes.click();
  await expect(notes).toBeChecked();
  await expect(list).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(page.getByRole("switch")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tools, 2 on" })).toBeFocused();
});

test("the focus goes from Connect to the switch that takes its place", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Tools, 1 on" }).click();
  await page.getByRole("button", { name: "Connect Calendar" }).focus();
  await page.keyboard.press("Enter");
  const calendar = page.getByRole("switch", { name: "Calendar" });
  await expect(calendar).toBeFocused();
  await expect(calendar).toBeChecked();
});

test("why no more can be on stays in sight while the list scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 500 });
  await open(page);
  await page.getByRole("button", { name: "Tools, 1 on" }).click();
  await page.getByRole("switch", { name: "Notes" }).click();
  await page.getByRole("switch", { name: "Tables" }).click();
  const last = page.getByRole("switch", { name: "Shops" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.getByText("At most 3 can be on.", { exact: false }).first()).toBeInViewport();
});

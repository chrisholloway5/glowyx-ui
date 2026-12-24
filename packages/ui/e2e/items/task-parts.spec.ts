import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/task-parts.fixture");

const button = (page: Page, name: string | RegExp) => page.getByRole("combobox", { name });

test("changes a state by keyboard alone, and the row keeps its place and the focus", async ({
  page,
}) => {
  await open(page);
  const state = button(page, "State: in progress, KIT-8");
  const before = await state.boundingBox();
  expect(Math.min(before?.width ?? 0, before?.height ?? 0)).toBeGreaterThanOrEqual(24);
  await state.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "In progress" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  const changed = button(page, "State: done, KIT-8");
  await expect(changed).toBeFocused();
  expect(await changed.boundingBox()).toEqual(before);
  // What is done is never late.
  await expect(page.getByText("3 days late")).toHaveCount(0);
});

test("gives a task to somebody by typing, and Escape goes back to the button", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await button(page, "Assigned to: nobody, KIT-23").click();
  await expect(button(page, "Search people")).toBeFocused();
  const popup = await page.getByRole("dialog", { name: "Assigned to" }).boundingBox();
  expect(popup?.x).toBeGreaterThanOrEqual(0);
  expect((popup?.x ?? 0) + (popup?.width ?? 999)).toBeLessThanOrEqual(320);
  await page.keyboard.type("haru");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(button(page, "Assigned to: Haruka Minamide, KIT-23")).toBeFocused();
});

test("asks about pasted lines and has the focus back in the field", async ({ page }) => {
  await open(page);
  const field = page.getByRole("textbox", { name: "Add a task" });
  await field.focus();
  await field.evaluate((input) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text", "Buy the paint\nWash the brushes\nCall Bo");
    input.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
    );
  });
  await expect(page.getByRole("button", { name: "Add 3 tasks" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("added").getByRole("listitem")).toHaveCount(3);
  await expect(field).toBeFocused();
});

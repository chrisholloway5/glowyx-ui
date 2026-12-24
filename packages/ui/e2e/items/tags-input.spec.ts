import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("tags-input");

const box = (page: Page) => page.locator("[data-slot=tags-input-input]");
const labels = (page: Page) => page.locator("[data-slot=tags-input-label]");

test("a click on Send counts, though the last word needs a new row", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Narrow");
  await box(page).pressSequentially("stone-ground spelt");
  const send = await page.getByRole("button", { name: "Send" }).boundingBox();
  if (!send) throw new Error("not drawn");
  // By hand: a click by name would first wait for the button to stand still.
  await page.mouse.move(send.x + 20, send.y + 4);
  await page.mouse.down();
  await expect(box(page)).not.toBeFocused();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("whole rye flour, stone-ground spelt");
  const moved = await page.getByRole("button", { name: "Send" }).boundingBox();
  expect(moved?.y).toBeGreaterThan(send.y + 4);
});

test("a real paste makes tags, and typing on a marked tag goes into the box", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test write to the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await open(page, "Pasted");
  await box(page).evaluate((node, text) => {
    const data = new DataTransfer();
    data.setData("text", text);
    node.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, "ann@example.com;\nbob");
  await expect(labels(page)).toHaveText(["ann@example.com", "bob"]);
  await box(page).focus();
  await page.keyboard.press("Backspace");
  await expect(page.getByRole("button", { name: "bob", exact: true })).toBeFocused();
  await page.keyboard.type("cy@");
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue("cy@");
});

test("a press takes a suggestion, the list is as wide as the field, and the focus stays", async ({
  page,
}) => {
  await open(page, "Pasted");
  await box(page).pressSequentially("bo");
  const popup = page.locator("[data-slot=autocomplete-content]");
  await expect(popup).toHaveCSS("opacity", "1");
  const field = await page.locator("[data-slot=tags-input]").boundingBox();
  const list = await popup.boundingBox();
  expect(list?.width).toBeCloseTo(field?.width ?? 0, 0);
  await page.getByRole("option", { name: "bob@example.com" }).click();
  await expect(labels(page)).toHaveText(["bob@example.com"]);
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue("");
});

test("a second press edits a tag in its place", async ({ page }) => {
  await open(page, "RightToLeft");
  const spelt = page.getByRole("button", { name: "spelt", exact: true });
  await spelt.dblclick();
  const edit = page.getByRole("textbox", { name: "Edit spelt" });
  await expect(edit).toBeFocused();
  await page.keyboard.type("einkorn");
  await page.keyboard.press("Enter");
  await expect(labels(page)).toHaveText(["rye", "einkorn"]);
});

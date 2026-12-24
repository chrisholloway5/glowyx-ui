import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/command-palette.fixture");

const palette = (page: Page) => page.getByRole("dialog", { name: "Search and commands" });
const field = (page: Page, name = "Search and commands") => page.getByRole("combobox", { name });
const press = (page: Page) => page.keyboard.press("ControlOrMeta+k");

test("opens from a field, takes letters at once, and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const note = page.getByRole("textbox", { name: "Note" });
  await note.focus();
  await press(page);
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("page 30");
  await expect(page.getByRole("option")).toHaveCount(1);
  // One Escape closes it, also with something typed.
  await page.keyboard.press("Escape");
  await expect(palette(page)).toHaveCount(0);
  await expect(note).toBeFocused();
  await press(page);
  await expect(field(page)).toHaveValue("");
  await press(page);
  await expect(palette(page)).toHaveCount(0);
});

test("a command that opens a dialog leaves the focus in that dialog", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const note = page.getByRole("textbox", { name: "Note" });
  await note.focus();
  await press(page);
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("invite");
  await page.keyboard.press("Enter");
  await expect(palette(page)).toHaveCount(0);
  const address = page.getByRole("textbox", { name: "Address" });
  await expect(address).toBeFocused();
  await page.keyboard.type("ida");
  await expect(address).toHaveValue("ida");
  // Behind that dialog the palette has no keys.
  await press(page);
  await expect(palette(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(address).toHaveCount(0);
  await expect(note).toBeFocused();
});

test("a page takes the focus into its field, by mouse too", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("option", { name: "Change theme" }).click();
  await expect(field(page, "Theme")).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("theme");
  await page.keyboard.press("Enter");
  await expect(field(page, "Theme")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(palette(page)).toHaveCount(0);
  await expect(page.locator("output")).toHaveText("Dark");
});

test("its upper edge stays while the list gets shorter, and it fits a low window", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 420 });
  await open(page);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(field(page)).toBeFocused();
  const before = await palette(page).boundingBox();
  if (!before) throw new Error("No box");
  expect(before.y).toBeGreaterThan(0);
  expect(before.y + before.height).toBeLessThanOrEqual(420);
  await page.getByRole("option", { name: "Page 30" }).scrollIntoViewIfNeeded();
  await expect(field(page)).toBeInViewport();
  await page.keyboard.type("page 30");
  await expect(page.getByRole("option")).toHaveCount(1);
  const after = await palette(page).boundingBox();
  expect(after?.y).toBe(before.y);
  expect(after?.height).toBeLessThan(before.height);
});

import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-list-keys.fixture");
const tag = "@engines";

test("is one Tab stop, and moves, chooses and opens", { tag }, async ({ page }) => {
  await open(page);
  const chosen = page.getByTestId("chosen");
  const cell = (id: string) => page.getByRole("gridcell", { name: `Mail ${id}` });
  await cell("a").click();
  await expect(cell("a")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(cell("b")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("opened")).toHaveText("b");
  await page.keyboard.press("Shift+Space");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(chosen).toHaveText("bc");
  await page.keyboard.press("Escape");
  await expect(chosen).toHaveText("");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Before" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cell("c")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("passes the focus to a checkbox, and Shift+Space chooses once", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("gridcell", { name: "Mail a" }).click();
  await page.keyboard.press("ArrowLeft");
  const box = page.getByRole("checkbox", { name: "Choose a" });
  await expect(box).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("opened")).toHaveText("a");
  await expect(box).not.toBeChecked();
  await page.keyboard.press("Shift+Space");
  await expect(box).toBeChecked();
  await expect(page.getByTestId("chosen")).toHaveText("a");
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("checkbox", { name: "Choose b" })).toBeFocused();
});

test("goes on when rows are archived, and to the heading at last", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("gridcell", { name: "Mail b" }).click();
  await page.keyboard.press("e");
  await expect(page.getByRole("gridcell", { name: "Mail c" })).toBeFocused();
  await page.keyboard.press("e");
  await expect(page.getByRole("gridcell", { name: "Mail a" })).toBeFocused();
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "Inbox" })).toBeFocused();
});

test("Left and Right follow the eye from right to left", { tag }, async ({ page }) => {
  await open(page, { dir: "rtl" });
  await page.getByRole("gridcell", { name: "Mail a" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("checkbox", { name: "Choose a" })).toBeFocused();
});

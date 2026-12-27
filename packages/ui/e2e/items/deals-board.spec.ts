import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "deals-board", show: "block" };
const menu = (page: Page, company: string) =>
  page.getByRole("button", { name: `Actions for ${company}` });
const stage = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

test("a move that asks opens a field at the card, and Escape puts it back", async ({ page }) => {
  await openPiece(page, show);
  await menu(page, "Pinnock Fencing").click();
  await page.getByRole("menuitem", { name: "Move to Offer" }).click();
  const field = page.getByRole("textbox", { name: "Amount of the offer in EUR" });
  await expect(field).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(menu(page, "Pinnock Fencing")).toBeFocused();
  await expect(stage(page, "First talk")).toContainText("Pinnock Fencing");
});

test("Alt and an arrow key on the handle move a deal, and the focus stays on the handle", async ({
  page,
}) => {
  await openPiece(page, show);
  const handle = page.getByRole("button", { name: "Move Marsh & Fell Builders" });
  await handle.focus();
  await page.keyboard.press("Alt+ArrowLeft");
  // An offer asks for its amount, in the field that has the focus.
  await expect(page.getByRole("textbox", { name: "Amount of the offer in EUR" })).toBeFocused();
  await page.keyboard.type("36,500");
  await page.keyboard.press("Enter");
  await expect(stage(page, "Offer")).toContainText("€36,500");
  await expect(handle).toBeFocused();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(stage(page, "First talk")).toContainText("Marsh & Fell Builders");
  await expect(handle).toBeFocused();
});

test("the menu of the handle opens the field of a stage that asks", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("button", { name: "Move Pinnock Fencing" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Move to Agreed" }).click();
  await expect(page.getByLabel("Day of signing")).toBeFocused();
  // The menu has closed long since, and has taken the focus nowhere else.
  await page.waitForTimeout(400);
  await expect(page.getByLabel("Day of signing")).toBeFocused();
});

test("a deal that is dragged with the mouse asks too, and Escape puts it back", async ({
  page,
}) => {
  await openPiece(page, show);
  const card = page.getByText("Pinnock Fencing", { exact: true });
  const from = await card.boundingBox();
  const to = await stage(page, "Offer").boundingBox();
  if (!from || !to) throw new Error("nothing to drag");
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("textbox", { name: "Amount of the offer in EUR" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(stage(page, "First talk")).toContainText("Pinnock Fencing");
  await expect(page.getByRole("button", { name: "Move Pinnock Fencing" })).toBeFocused();
});

test("a move keeps the focus with its deal, and Won takes it off the board", async ({ page }) => {
  await openPiece(page, show);
  await menu(page, "Marsh & Fell Builders").click();
  await page.getByRole("menuitem", { name: "Move to First talk" }).click();
  await expect(stage(page, "First talk")).toContainText("Marsh & Fell Builders");
  await expect(menu(page, "Marsh & Fell Builders")).toBeFocused();
  await menu(page, "Nordwind").click();
  await page.getByRole("menuitem", { name: "Won" }).click();
  await expect(page.getByText("3 deals", { exact: true })).toBeFocused();
});

test("on a narrow screen one stage is shown at a time, and nothing goes sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  // The board has a button for each stage, which scrolls to it.
  await page.getByRole("button", { name: /^Agreed/ }).click();
  await expect(menu(page, "Marsh & Fell Builders")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThan(1);
});

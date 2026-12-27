import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "form-drawer", show: "block" };
const form = (page: Page) => page.getByRole("dialog", { name: "New expense" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page, name: string) => form(page).getByRole("textbox", { name });

async function pick(page: Page, name: string, option: string) {
  await form(page).getByRole("combobox", { name }).click();
  await page.getByRole("option", { name: option }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

async function fill(page: Page, what: string, amount: string) {
  await box(page, "What").fill(what);
  await box(page, "Amount").fill(amount);
}

/** The day, the project and who paid: what the next one takes over. */
async function fillRest(page: Page) {
  await form(page).getByRole("button", { name: "Choose a day" }).click();
  const calendar = page.getByRole("dialog", { name: "Choose a day" });
  await expect(calendar.locator(":focus")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(calendar).toBeHidden();
  await pick(page, "Project", "Office");
  await pick(page, "Paid by", "Ada Berg");
}

test("a press outside closes an empty form, and asks when something was typed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await button(page, "Add expense").click();
  await expect(box(page, "What")).toBeFocused();
  await page.mouse.click(200, 400);
  await expect(form(page)).toBeHidden();
  await expect(button(page, "Add expense")).toBeFocused();

  await button(page, "Add expense").click();
  await box(page, "What").fill("Taxi");
  await page.mouse.click(200, 400);
  await expect(page.getByRole("alertdialog")).toContainText("What you typed is lost.");
  await button(page, "Go on").click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(box(page, "What")).toHaveValue("Taxi");
  await page.keyboard.press("Escape");
  await page.getByRole("alertdialog").getByRole("button", { name: "Close", exact: true }).click();
  await expect(form(page)).toBeHidden();
});

test("one after the other goes in from the keyboard, with the day and the project kept", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await button(page, "Add expense").click();
  await fill(page, "Taxi", "18.40");
  await fillRest(page);
  await form(page).getByRole("checkbox", { name: "Add another" }).click();
  await box(page, "Amount").press("Enter");
  await expect(form(page).getByRole("status").first()).toContainText("Taxi, €18.40 added.");
  await expect(box(page, "What")).toBeFocused();
  await expect(box(page, "What")).toHaveValue("");
  await expect(form(page).getByRole("combobox", { name: "Project" })).toContainText("Office");
  await page.keyboard.type("Tolls");
  await page.keyboard.press("Tab");
  await page.keyboard.type("7");
  await page.keyboard.press("Enter");
  await expect(form(page).getByRole("status").first()).toContainText("Tolls, €7.00 added.");
  await button(page, "Cancel").click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole("row", { name: /Tolls/ })).toBeVisible();
  await expect(page.getByText(/in 11 expenses/)).toBeVisible();
});

test("Undo in the open form takes the last one out, and leaves the focus at the line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await button(page, "Add expense").click();
  await fill(page, "Taxi", "18.40");
  await fillRest(page);
  await form(page).getByRole("checkbox", { name: "Add another" }).click();
  await box(page, "Amount").press("Enter");
  await expect(box(page, "What")).toBeFocused();
  await form(page).getByRole("button", { name: "Undo" }).press("Enter");
  const line = form(page).getByText("Taxi was taken out again.");
  await expect(line).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(box(page, "What")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(form(page)).toBeHidden();
  await expect(page.getByText(/in 9 expenses/)).toBeVisible();
});

test("a large amount opens More details at the receipt, and the form stays", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await button(page, "Add expense").click();
  await fill(page, "Lamps", "160");
  await fillRest(page);
  await button(page, "Add").click();
  const words = page.getByText("From €100 on a receipt is needed.");
  await expect(words).toBeInViewport();
  await form(page)
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "lamps.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
  await expect(words).toHaveCount(0);
  await button(page, "Add").click();
  await expect(form(page)).toBeHidden();
  await expect(page.getByRole("status").first()).toContainText("Lamps, €160.00 added.");
});

test("Back closes the form that has an address, and asks when something was typed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show, { props: { hash: "new" } });
  await button(page, "Add expense").click();
  await expect(page).toHaveURL(/#new$/);
  await expect(form(page)).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(form(page)).toBeHidden();
  await expect(page).not.toHaveURL(/#new$/);

  await button(page, "Add expense").click();
  await box(page, "What").fill("Taxi");
  await page.evaluate(() => history.back());
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await button(page, "Go on").click();
  await expect(page).toHaveURL(/#new$/);
  await expect(box(page, "What")).toHaveValue("Taxi");
});

test("Escape closes the form that has an address, also the first time", async ({ page }) => {
  await openPiece(page, show, { props: { hash: "new" } });
  await button(page, "Add expense").press("Enter");
  await expect(form(page)).toBeVisible();
  // By then nothing else draws the page again: the way back in the address has to do it.
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  await expect(form(page)).toBeHidden();
  await expect(page).not.toHaveURL(/#new$/);
});

test("on a small phone the form takes the whole width, and its buttons stay in sight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPiece(page, show);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  await button(page, "Add expense").click();
  await expect.poll(async () => (await form(page).boundingBox())?.x).toBe(0);
  expect((await form(page).boundingBox())?.width).toBe(320);
  await expect(button(page, "Add")).toBeInViewport({ ratio: 1 });
  await button(page, "More details").click();
  // While it opens, what is in it still moves down.
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  await box(page, "Note").click();
  await expect(box(page, "Note")).toBeInViewport({ ratio: 0.9 });
  await expect(button(page, "Add")).toBeInViewport({ ratio: 1 });
});

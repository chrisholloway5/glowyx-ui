import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/prompt-queue.fixture");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page) => page.getByRole("textbox", { name: "Message" });
const lines = (page: Page) => page.locator("[data-slot=prompt-queue-item-text]");

test("a moved prompt keeps the focus on its button, down and up", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await button(page, "Move down: Add a test").focus();
  await page.keyboard.press("Enter");
  await expect(lines(page)).toHaveText(["Fix the types", "Add a test", "Write the notes"]);
  await expect(button(page, "Move down: Add a test")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(lines(page)).toHaveText(["Fix the types", "Write the notes", "Add a test"]);
  await expect(button(page, "Move down: Add a test")).toBeFocused();
  await button(page, "Move up: Add a test").press("Enter");
  await expect(button(page, "Move up: Add a test")).toBeFocused();
});

test("Undo waits for a keyboard and not for a mouse", async ({ page }) => {
  await page.clock.install();
  await open(page);
  await button(page, "Remove: Fix the types").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Undo: Fix the types")).toBeFocused();
  await page.clock.runFor(20_000);
  await page.keyboard.press("Enter");
  await expect(lines(page)).toHaveCount(3);
  await expect(button(page, "Remove: Fix the types")).toBeFocused();

  await button(page, "Remove: Fix the types").click();
  await page.mouse.move(0, 0);
  await page.clock.runFor(5100);
  await expect(button(page, "Undo: Fix the types")).toHaveCount(0);
  // The focus isn't lost with it.
  await expect(button(page, "Remove: Write the notes")).toBeFocused();
});

test("a drag puts a prompt in another place, and ends when the first is sent", async ({ page }) => {
  await open(page);
  const from = await lines(page).nth(0).boundingBox();
  const to = await lines(page).nth(2).boundingBox();
  if (!from || !to) throw new Error("no lines");
  const drag = async () => {
    await page.mouse.move(from.x + 40, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(to.x + 40, to.y + 12, { steps: 5 });
  };
  await drag();
  await page.mouse.up();
  await expect(lines(page)).toHaveText(["Fix the types", "Write the notes", "Add a test"]);
  await page.waitForTimeout(300);
  await drag();
  await page.locator("output").dispatchEvent("pointerdown");
  await page.mouse.up();
  await expect(lines(page)).toHaveText(["Write the notes", "Add a test"]);
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
});

test.describe("in a narrow place", () => {
  test.use({ viewport: { width: 320, height: 600 } });

  test("one menu holds the actions, and leaves the focus where they put it", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    await expect(button(page, "Edit: Add a test")).toBeHidden();
    const choose = async (prompt: string, action: string) => {
      await button(page, `More: ${prompt}`).click();
      await page.getByRole("menuitem", { name: action }).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
    };
    await choose("Write the notes", "Move up");
    await expect(lines(page)).toHaveText(["Add a test", "Write the notes", "Fix the types"]);
    await expect(button(page, "More: Write the notes")).toBeFocused();
    await choose("Write the notes", "Remove");
    await expect(button(page, "Undo: Write the notes")).toBeFocused();
    await choose("Add a test", "Edit");
    await expect(box(page)).toBeFocused();
    await expect(box(page)).toHaveValue("Add a test");
    // Now there is text in the box, so the prompt's row stays.
    await choose("Fix the types", "Edit");
    await expect(box(page)).toBeFocused();
    await expect(lines(page)).toHaveText(["Add a test"]);
  });
});

import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./agent-plan.fixture.js";

const open = fixture("../items/agent-plan.fixture");

const titles = (page: Page) =>
  page
    .getByRole("textbox")
    .evaluateAll((fields: HTMLTextAreaElement[]) => fields.map(({ value }) => value).join(" "));
const topOf = async (page: Page, name: string) =>
  (await page.getByRole("button", { name }).boundingBox())?.y ?? 0;

test("moves a task by its arrow, which keeps the focus", async ({ page }) => {
  await open(page);
  const down = page.getByRole("button", { name: "Move Read down" });
  await down.press("Enter");
  await expect.poll(() => titles(page)).toBe("Write Read Test");
  await expect(down).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => titles(page)).toBe("Write Test Read");
  await expect(down).toBeFocused();
});

test("moves a task by dragging its grip", async ({ page }) => {
  await open(page);
  const grip = page.locator("[data-slot=agent-plan-grip]").first();
  const box = await grip.boundingBox();
  if (!box) throw new Error("It has no grip");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 10, { steps: 2 });
  await page.mouse.move(x, y + 85, { steps: 4 });
  // It is over the others, which don't show through it.
  await expect(page.locator("[data-dragging]")).not.toHaveCSS("background-color", /, 0\)$/);
  await page.mouse.up();
  await expect.poll(() => titles(page)).toBe("Write Test Read");
});

test("a field grows with a long title, and Enter begins the next task", async ({ page }) => {
  await open(page);
  const field = page.getByRole("textbox", { name: "Task 1" });
  const height = async () => (await field.boundingBox())?.height ?? 0;
  expect(await height()).toBe(32);
  await field.fill("Read everything that was ever written about the matter, and take notes of it");
  expect(await height()).toBeGreaterThan(45);
  await field.press("Enter");
  await expect(page.getByRole("textbox", { name: "Task 2" })).toBeFocused();
});

test("an empty field goes with Backspace, and one writes on at the end of the last", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("textbox", { name: "Task 2" }).fill("");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("!");
  await expect.poll(() => titles(page)).toBe("Read! Test");
});

test.describe("the bar", () => {
  test("opens upwards and folds away after the end", async ({ page }) => {
    await open(page);
    const bar = page.getByRole("group", { name: "Bar" });
    const finish = page.getByRole("button", { name: "Finish" });
    await bar.getByRole("button").click();
    // All of the list is above the line, once it has opened.
    await expect
      .poll(async () => {
        const list = await bar.getByRole("list").boundingBox();
        return list && list.y + list.height < (await topOf(page, "Bar 0 of 3"));
      })
      .toBe(true);
    await bar.getByRole("button").click();
    await expect(bar.getByRole("list")).toHaveCount(0);

    await page.clock.install();
    await finish.click();
    await expect(bar).toContainText("All 3 tasks are done");
    await page.clock.runFor(5500);
    await expect(page.locator("[data-gone]")).toHaveCSS("height", "0px");
    await expect(page.getByRole("button", { name: /^All 3/ })).toHaveCount(0);
  });
});

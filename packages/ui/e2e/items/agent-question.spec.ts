import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/agent-question.fixture");

const other = (page: Page) => page.getByRole("textbox", { name: "Write your answer" });

test("can be answered with the keyboard alone, and the receipt has the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Ghent" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Porto" })).toBeChecked();
  // An arrow key only chooses, also where a press goes on.
  await expect(page.getByRole("group", { name: "Which days?" })).toBeHidden();
  await other(page).focus();
  await page.keyboard.type("Lyon");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Something else" })).toBeChecked();
  await expect(other(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=agent-question-title]:focus")).toContainText("Which days?");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox", { name: "Monday" })).toBeChecked();
  await page.getByRole("button", { name: "Send" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText(
    '{"town":{"values":[],"other":"Lyon"},"days":{"values":["Monday"],"other":null}}',
  );
  await expect(page.locator("[data-slot=agent-question]")).toBeFocused();
});

test("a press goes on at once, and Back brings the answer", async ({ page }) => {
  await open(page);
  await page.getByText("Porto").click();
  await expect(page.getByRole("checkbox", { name: "Monday" })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { name: "Porto" })).toBeChecked();
  await expect(page.locator("[data-slot=agent-question-title]:focus")).toContainText("Which town?");
});

test("the text field grows with its text, and is never cut off", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const one = (await other(page).boundingBox())?.height ?? 0;
  await other(page).fill("One line\nand another\nand a third that has no end ".repeat(3));
  expect((await other(page).boundingBox())?.height).toBeGreaterThan(one * 3);
  expect(await other(page).evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
});

test.describe("in a low window", () => {
  test.use({ viewport: { width: 320, height: 420 } });

  test("the bar leaves the chat in sight and scrolls to Send", async ({ page }) => {
    await open(page);
    await page.getByText("Ghent").click();
    const bar = page.locator("[data-slot=agent-question]");
    expect((await bar.boundingBox())?.height).toBeLessThanOrEqual(315);
    await page.getByRole("button", { name: "Send" }).focus();
    await expect(page.getByRole("button", { name: "Send" })).toBeInViewport({ ratio: 1 });
  });
});

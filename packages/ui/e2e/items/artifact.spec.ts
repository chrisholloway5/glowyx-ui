import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("artifact");

const card = (page: Page) => page.locator("[data-slot=artifact-card]");
const content = (page: Page) => page.locator("[data-slot=artifact-content]:visible");
const left = (page: Page) =>
  content(page).evaluate((box) => box.scrollHeight - box.clientHeight - box.scrollTop);

test("a press on the card moves the focus in, and closing brings it back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  await card(page).click();
  await expect(page.getByRole("heading")).toBeFocused();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("[data-slot=artifact]")).toHaveCount(0);
  await expect(card(page)).toBeFocused();
});

test("the preview takes the focus over from the source", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  await card(page).click();
  await page.getByRole("button", { name: "Begin" }).click();
  await content(page).focus();
  // By a script, as a press would take the focus.
  const go = page.getByRole("button", { name: "Go on" });
  await go.evaluate((button: HTMLElement) => button.click());
  await go.evaluate((button: HTMLElement) => button.click());
  await expect(page.getByRole("tabpanel", { name: "Preview" })).toBeFocused();
});

test("each view is found where it was left", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Beside");
  await card(page).click();
  await content(page).evaluate((box) => box.scrollTo(0, 400));
  await expect.poll(() => content(page).evaluate((box) => box.scrollTop)).toBe(400);
  await page.getByRole("tab", { name: "Source" }).click();
  await expect(content(page)).toHaveCount(1);
  expect(await content(page).evaluate((box) => box.scrollTop)).toBe(0);
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect.poll(() => content(page).evaluate((box) => box.scrollTop)).toBe(400);
});

test("the source follows its end, then the preview is shown", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Beside");
  await card(page).click();
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page.getByRole("tab", { name: "Source" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => left(page)).toBeLessThan(2);
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(content(page)).toContainText("Line 40");
  await expect.poll(() => left(page)).toBeLessThan(2);
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
  await expect(content(page)).toContainText("Line 80");
});

test("nothing hangs out of a narrow panel, and the title gives way", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow");
  await card(page).click();
  const outer = await page.locator("[data-slot=artifact]").boundingBox();
  for (const part of await page
    .locator("[data-slot=artifact-header] :is(button, h2):visible")
    .all()) {
    const inner = await part.boundingBox();
    if (!inner || !outer) throw new Error("not there");
    expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    expect(inner.width).toBeGreaterThan(20);
  }
});

test("in a drawer the focus comes back to the card as well", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InDrawer");
  await card(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading")).toBeFocused();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("[data-slot=artifact]")).toHaveCount(0);
  await expect(card(page)).toBeFocused();
});

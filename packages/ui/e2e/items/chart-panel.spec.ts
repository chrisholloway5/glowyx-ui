import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("chart-panel");

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const panel = (page: Page) => page.locator("[data-slot=chart-panel]");
const skeleton = (page: Page) => page.locator("[data-slot=chart-skeleton]");
const top = async (page: Page) => (await page.getByText("After").boundingBox())?.y;

for (const tall of [false, true]) {
  test(`what follows a ${tall ? "tall" : "small"} chart stays where it is, whatever takes its place`, async ({
    page,
  }) => {
    await open(page, "States");
    if (tall) await press(page, "tall");
    const slider = page.getByRole("slider");
    await expect(slider).toBeAttached();
    const before = await top(page);
    await press(page, "loading");
    await expect(skeleton(page)).toBeVisible();
    // A percentage of a height that isn't settled would be nothing at all.
    const bar = await page.locator("[data-slot=chart-skeleton-mark]").first().boundingBox();
    expect(bar?.height).toBeGreaterThan(40);
    expect(await top(page)).toBe(before);
    await press(page, "empty");
    await expect(page.getByText("No data", { exact: true })).toBeVisible();
    expect(await top(page)).toBe(before);
    await press(page, "error");
    await expect(page.getByText("Could not be loaded", { exact: true })).toBeVisible();
    expect(await top(page)).toBe(before);
    await press(page, "ready");
    await expect(slider).toBeAttached();
    expect(await top(page)).toBe(before);
    await page.getByRole("radio", { name: "Table" }).click();
    await expect(page.getByRole("table")).toBeVisible();
    expect(await top(page)).toBe(before);
    await press(page, "loading");
    await expect(skeleton(page)).toBeVisible();
    expect(await top(page)).toBe(before);
  });
}

test("a long table scrolls where the chart stood", async ({ page }) => {
  await open(page, "States");
  await page.getByRole("radio", { name: "Table" }).click();
  const last = page.getByRole("rowheader", { name: "Day 60" });
  await expect(last).not.toBeInViewport();
  const before = await top(page);
  await last.evaluate((row) => row.scrollIntoView({ block: "nearest" }));
  await expect(last).toBeInViewport();
  expect(await top(page)).toBe(before);
});

test("the focus stays in the panel when what had it goes", async ({ page }) => {
  await open(page, "States");
  const body = page.locator("[data-slot=chart-panel-body]");
  await press(page, "error");
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("slider")).toBeAttached();
  await expect(body).toBeFocused();
  // On from there, and not from the top of the page.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider")).toBeFocused();
  // Somebody who is at work in another place is left alone.
  await page.getByRole("textbox", { name: "Elsewhere" }).focus();
  await page.evaluate(() => {
    for (const button of document.querySelectorAll("button")) {
      if (button.textContent === "empty") button.click();
    }
  });
  await expect(page.getByText("No data", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Elsewhere" })).toBeFocused();
});

test("the actions stand beside the title, and below it where there is no room", async ({
  page,
}) => {
  const places = async () => {
    const title = await panel(page).getByRole("heading").boundingBox();
    const action = await panel(page).getByRole("button").boundingBox();
    return {
      title: title as NonNullable<typeof title>,
      action: action as NonNullable<typeof action>,
    };
  };
  await open(page, "Wide");
  const wide = await places();
  expect(wide.action.x).toBeGreaterThan(wide.title.x + 200);
  expect(wide.action.y).toBeLessThan(wide.title.y + wide.title.height);
  await open(page, "Narrow");
  const narrow = await places();
  expect(narrow.action.y).toBeGreaterThanOrEqual(narrow.title.y + narrow.title.height);
  expect(narrow.action.x).toBeCloseTo(narrow.title.x, 0);
});

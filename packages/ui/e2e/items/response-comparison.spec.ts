import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("response-comparison");

const body = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const top = (page: Page, name: string) => body(page, name).evaluate((el) => el.scrollTop);
const share = (page: Page, name: string) =>
  body(page, name).evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));

test("each column scrolls by itself, under its header and over the question", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "Free");
  await body(page, "Nova 3").hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => top(page, "Nova 3")).toBe(400);
  expect(await top(page, "Atlas Mini")).toBe(0);
  await expect(page.getByRole("heading", { name: "Nova 3" })).toBeInViewport();
  await expect(page.getByRole("radio", { name: "Neither is good" })).toBeInViewport();
  const [first, second] = await Promise.all(
    ["Nova 3", "Atlas Mini"].map((name) => page.getByRole("region", { name }).boundingBox()),
  );
  expect(second?.x).toBeCloseTo((first?.x ?? 0) + (first?.width ?? 0), 0);
  expect(second?.height).toBe(first?.height);
});

test("they scroll together by share, without moving the focus or each other back", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "Together");
  await body(page, "Atlas Mini").focus();
  await body(page, "Nova 3").evaluate((el) => {
    el.scrollTop = 555;
  });
  await expect
    .poll(async () => Math.abs((await share(page, "Atlas Mini")) - (await share(page, "Nova 3"))))
    .toBeLessThan(0.01);
  await page.waitForTimeout(200);
  expect(await top(page, "Nova 3")).toBe(555);
  await expect(body(page, "Atlas Mini")).toBeFocused();
  await page.keyboard.press("End");
  await expect.poll(() => share(page, "Nova 3")).toBeCloseTo(1, 2);
});

test("on a phone they are tabs, and each keeps its place", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Free");
  const other = page.getByRole("tab", { name: "Atlas Mini Failed", exact: true });
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await body(page, "Nova 3").evaluate((el) => {
    el.scrollTop = 300;
  });
  await other.click();
  await expect(page.getByText("Second 1", { exact: true })).toBeVisible();
  expect(await top(page, "Atlas Mini")).toBe(0);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Second 1", { exact: true })).toBeHidden();
  await expect.poll(() => top(page, "Nova 3")).toBe(300);
  await page.setViewportSize({ width: 900, height: 640 });
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await expect(page.getByRole("region")).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(900);
});

test("four columns scroll sideways as a whole", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 640 });
  await open(page, "Four");
  const widths = await page
    .getByRole("region")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));
  expect(widths).toEqual([272, 272, 272, 272]);
  const row = page.getByRole("group", { name: "Answers" });
  await row.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await row.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
});

test("a name of one long word stays in its button", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "LongName");
  const button = page.getByRole("radio", { name: /^Donau/ });
  expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

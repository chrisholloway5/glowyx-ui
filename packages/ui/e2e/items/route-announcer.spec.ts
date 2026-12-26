import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("route-announcer");
test.use({ viewport: { width: 800, height: 600 } });

const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const scrolled = (page: Page) => page.evaluate(() => Math.round(scrollY));

test("the focus goes to the heading of a page that loads for a while, and Tab goes on from there", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Plain");
  await expect(page.locator("body")).toBeFocused();
  await link(page, "To the slow page").focus();
  await page.keyboard.press("Enter");
  await expect(heading(page, "The slow page")).toBeFocused();
  // Without a ring: Tab doesn't stop there.
  await expect(heading(page, "The slow page")).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Tab");
  // Safari's Tab passes by links on a Mac, and WebKit's own on Windows. On Linux it stops at them.
  const next = link(page, "Next in the slow page");
  const button = page.getByRole("button", { name: "After the link" });
  await expect(
    browserName === "webkit" ? next.or(button).and(page.locator(":focus")) : next,
  ).toBeFocused();
});

test("the page stays where it is, unless it is to start at its top", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await link(page, "To the prices").scrollIntoViewIfNeeded();
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(600);
  await link(page, "To the prices").click();
  await expect(heading(page, "Page /prices")).toBeFocused();
  expect(await scrolled(page)).toBe(before);

  await open(page, "ToTheTop");
  await link(page, "To the prices").scrollIntoViewIfNeeded();
  await link(page, "To the prices").click();
  await expect(heading(page, "Page /prices")).toBeFocused();
  expect(await scrolled(page)).toBe(0);
  // Back, and the browser gives the place back.
  await page.goBack();
  await expect(heading(page, "Page /")).toBeFocused();
  await expect.poll(() => scrolled(page)).toBeGreaterThan(600);
});

test("a link to a place on another page takes the focus there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "ToTheTop");
  await link(page, "To the refunds").click();
  await expect(heading(page, "Page /help")).toBeAttached();
  await expect(heading(page, "Refunds")).toBeFocused();
  await expect(heading(page, "Refunds")).toBeInViewport();
});

test("a field that wants the focus keeps it, and the title is read out", async ({ page }) => {
  await open(page, "Plain");
  await link(page, "To the form").click();
  await expect(page.getByRole("status")).toHaveText("The form");
  await expect(page.getByRole("textbox")).toBeFocused();
});

test("with a menu that closes over the new page the heading has the focus, and keeps it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Phone");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Prices" }).click();
  // The menu gives the focus back to its button first.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(heading(page, "Page /prices")).toBeFocused();
});

test("the focus stays where it is, and the title is read out", async ({ page }) => {
  await open(page, "Spoken");
  await page.getByRole("link", { name: "In the header" }).focus();
  await link(page, "To the prices").evaluate((el) => (el as HTMLElement).click());
  await expect(page.getByRole("status")).toHaveText("Title of /prices");
  await expect(link(page, "In the header")).toBeFocused();
});

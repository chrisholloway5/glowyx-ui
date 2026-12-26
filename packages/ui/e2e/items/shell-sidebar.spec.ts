import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "shell-sidebar", show: "block" };

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Main" });
const bar = (page: Page) => page.getByRole("navigation", { name: "Most used" });
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("one navigation is in sight at every width, and nothing scrolls sideways", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1023, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    const isWide = width >= 1024;
    await expect(sidebar(page), `${width} px`).toBeVisible({ visible: isWide });
    await expect(bar(page), `${width} px`).toBeVisible({ visible: !isWide });
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("the drawer opens with the menu button, holds the focus and gives it back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const menu = page.getByRole("button", { name: "Open the menu" });
  await menu.click();
  await expect(sidebar(page)).toBeVisible();
  const inDrawer = () =>
    page.evaluate(() => !!document.activeElement?.closest("[data-slot=sidebar-panel]"));
  await expect.poll(inDrawer).toBe(true);
  await page.keyboard.press("Escape");
  await expect(sidebar(page)).toBeHidden();
  await expect(menu).toBeFocused();
});

test("a link in the drawer closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { nav: undefined } });
  await page.evaluate(() => {
    // Stands for a router: the address changes, and the page isn't loaded anew.
    document.addEventListener("click", (event) => {
      const link = (event.target as Element).closest("a");
      if (!link) return;
      event.preventDefault();
      history.pushState(null, "", link.getAttribute("href"));
    });
  });
  await page.getByRole("button", { name: "Open the menu" }).click();
  await sidebar(page).getByRole("link", { name: "Invoices" }).click();
  await expect(sidebar(page)).toBeHidden();
  await expect(page).toHaveURL(/\/invoices$/);
});

test("the button folds the sidebar to icons, says what it does, and keeps the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const width = async () => (await page.locator("[data-slot=sidebar]").boundingBox())?.width ?? 0;
  expect(await width()).toBe(256);
  await page.getByRole("button", { name: "Fold the sidebar" }).press("Enter");
  const open = page.getByRole("button", { name: "Open the sidebar" });
  await expect(open).toBeFocused();
  await expect.poll(width).toBeLessThan(60);
  // An icon alone still has its name, and what waits there.
  await expect(sidebar(page).getByRole("link", { name: /^Jobs\s*, 12 open$/ })).toBeVisible();
  await open.press("Enter");
  await expect.poll(width).toBe(256);
});

test("the page scrolls and not a box in it, below a header that stays", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 320 });
  await openPiece(page, show);
  await page.mouse.move(900, 200);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  expect((await page.locator("[data-slot=app-shell-header]").boundingBox())?.y).toBe(0);
});

test("a long list begins where the open page is in sight", async ({ page }) => {
  const entries = Array.from({ length: 40 }, (_, at) => ({
    label: `Page ${at}`,
    href: `/page-${at}`,
    inBar: at < 4,
  }));
  const props = { nav: [{ label: "Pages", entries }], path: "/page-33" };
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show, { props });
  const link = sidebar(page).getByRole("link", { name: "Page 33" });
  await expect(link).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show, { props });
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(link).toBeInViewport({ ratio: 1 });
});

test("the first stop of the Tab key leads past the menu", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const skip = page.getByRole("link", { name: "Skip to content" });
  // Safari's Tab leaves links out unless people set it otherwise, and no key reaches one in Playwright's WebKit.
  if (browserName === "webkit") await skip.focus();
  else await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("the search goes to a page by its name", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Go to a page" });
  await dialog.getByRole("combobox").fill("invo");
  await expect(dialog.getByRole("option")).toHaveCount(1);
  await dialog.getByRole("combobox").fill("tuba");
  await expect(dialog.getByText("No page is called “tuba”.")).toBeVisible();
});

const bell = (page: Page) => page.getByRole("button", { name: "Notifications, 2 new" });
const notices = (page: Page) => page.getByRole("dialog", { name: "Notifications" });

test("the bell brings its list with the first press, and gets the focus back", async ({ page }) => {
  const parts: string[] = [];
  page.on("request", (request) => parts.push(request.url()));
  const isFetched = () => parts.some((url) => url.includes("shell-sidebar-notices"));
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const place = await bell(page).boundingBox();
  expect(isFetched()).toBe(false);
  await bell(page).press("Enter");
  await expect(notices(page)).toBeVisible();
  expect(isFetched()).toBe(true);
  const isIn = () => page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
  await expect.poll(isIn).toBe(true);
  await page.keyboard.press("Escape");
  await expect(notices(page)).toBeHidden();
  const seen = page.getByRole("button", { name: "Notifications", exact: true });
  await expect(seen).toBeFocused();
  // The bell of the list stands where the first one stood.
  expect(await seen.boundingBox()).toEqual(place);
});

test("a list of notices that doesn't come is said, and the next press tries again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await page.route(/shell-sidebar-notices/, (route) => route.abort());
  await bell(page).press("Enter");
  await expect(
    page.locator("[data-slot=announcer]").filter({ hasText: "Press again" }),
  ).toHaveCount(1);
  await expect(bell(page)).toBeFocused();
  await expect(notices(page)).toBeHidden();
  await page.unroute(/shell-sidebar-notices/);
  await bell(page).press("Enter");
  await expect(notices(page)).toBeVisible();
});

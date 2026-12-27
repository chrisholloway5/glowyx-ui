import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "settings-shell", show: "block" };

const pages = (page: Page) => page.getByRole("navigation", { name: "Settings" });
const search = (page: Page) => page.getByRole("searchbox", { name: "Find a setting" });

test("has one way to the other pages at every width: the list beside it, or the way back", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 390, 640, 767, 800, 832, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const list = await pages(page).isVisible();
    const back = await page.getByRole("link", { name: "Settings", exact: true }).isVisible();
    expect([list, back], `at ${width} px`).toEqual(width < 832 ? [false, true] : [true, false]);
  }
});

test("brings the panel that the address names below the edge of the window, with the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await openPiece(page, show);
  await page.evaluate(() => {
    window.location.hash = "end";
  });
  const panel = page.getByRole("region", { name: "Close the workspace" });
  await expect(panel).toBeFocused();
  await expect(panel).toBeInViewport({ ratio: 1 });
  await expect(panel).toHaveCSS("outline-style", "solid");
  await expect(panel).not.toHaveAttribute("data-found");
});

test("asks once before somebody leaves with changes, and goes where they wanted to", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await page.getByLabel("Name", { exact: true }).fill("Harbour");
  await expect(
    pages(page).getByRole("link", { name: /^General ?, 1 change not saved$/ }),
  ).toBeVisible();
  await pages(page).getByRole("link", { name: "Billing" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toHaveCount(1);
  await question.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Harbour");
  await pages(page).getByRole("link", { name: "Billing" }).click();
  const [request] = await Promise.all([
    page.waitForRequest(/settings\/billing/),
    question.getByRole("button", { name: "Leave" }).click(),
  ]);
  expect(request.isNavigationRequest()).toBe(true);
});

test("scrolls the list by itself in a low window, and begins where the open page is in sight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  await openPiece(page, show, { props: { path: "/settings/connections" } });
  await expect(pages(page).getByRole("link", { name: "Connections" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(search(page)).toBeAttached();
  await expect(pages(page).getByRole("link", { name: "Connections" })).toBeInViewport({ ratio: 1 });
});

test("without scripts: every page can be reached, and the search isn't there", async ({
  browser,
  page,
}) => {
  await openPiece(page, show, { props: { path: "/settings" } });
  const still = await withoutScripts(browser, page);
  await expect(pages(still).getByRole("link")).toHaveCount(12);
  await expect(search(still)).toBeHidden();
  await still.context().close();
});

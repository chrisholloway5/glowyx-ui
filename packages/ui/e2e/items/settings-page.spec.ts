import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-page", show: "block" };
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const link = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name });
const bar = (page: Page) => page.locator("[data-slot=save-bar]");
const topOf = async (page: Page, name: string) =>
  (await page.getByRole("heading", { name, exact: true }).boundingBox())?.y ?? -1;

test("a link jumps to its section, and the row that sticks doesn't cover the heading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show);
  await link(page, "Notices").click();
  await expect(page).toHaveURL(/#notices$/);
  await expect(link(page, "Notices")).toHaveAttribute("aria-current", "true");
  const row = await page.getByRole("navigation", { name: "On this page" }).boundingBox();
  expect(row?.y).toBeLessThanOrEqual(1);
  const top = await topOf(page, "Notices");
  expect(top).toBeGreaterThanOrEqual((row?.y ?? 0) + (row?.height ?? 0));
  expect(top).toBeLessThan(200);
});

test("the list beside the settings stays in sight and follows the reader", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await openPiece(page, show);
  await page.getByRole("heading", { name: "Notices", exact: true }).evaluate((heading) => {
    window.scrollTo(0, heading.getBoundingClientRect().top + window.scrollY - 40);
  });
  await expect(link(page, "Notices")).toHaveAttribute("aria-current", "true");
  await expect(link(page, "Your page")).toBeInViewport();
});

test("on a phone the row brings the present section into sight, and the page stays", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await openPiece(page, show);
  await page.getByRole("heading", { name: "Notices", exact: true }).evaluate((heading) => {
    window.scrollTo(0, heading.getBoundingClientRect().top + window.scrollY - 70);
  });
  await expect(link(page, "Notices")).toHaveAttribute("aria-current", "true");
  await expect(link(page, "Notices")).toBeInViewport({ ratio: 0.95 });
  expect(await topOf(page, "Notices")).toBeGreaterThan(40);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("the first wrong setting is reached from the bar, wherever the reader is", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show);
  const address = page.getByRole("textbox", { name: "Address of the page" });
  await address.fill("Not Good");
  await button(page, "Save").click();
  await expect(bar(page)).toContainText("1 field needs a look");
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(address).not.toBeInViewport({ timeout: 200 });
  }).toPass();
  await button(page, "Show").click();
  await expect(address).toBeInViewport({ ratio: 0.95 });
  await expect(address).toBeFocused();
});

test("neither the row nor the bar lies over the setting that has the focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openPiece(page, show);
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Studio Nord");
  await expect(bar(page)).toBeVisible();
  const isCovered = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body) return null;
      const at = active.getBoundingClientRect();
      const isIn = (selector: string) => active.closest(selector) !== null;
      if (isIn("nav") || isIn("[data-slot=save-bar]")) return null;
      const over = [...document.querySelectorAll("nav, [data-slot=save-bar]")].map((one) =>
        one.getBoundingClientRect(),
      );
      const [y, x] = [at.top + at.height / 2, at.left + at.width / 2];
      return over.some((box) => y > box.top && y < box.bottom && x > box.left && x < box.right)
        ? (active.getAttribute("aria-label") ?? active.outerHTML.slice(0, 120))
        : null;
    });
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let step = 0; step < 22; step++) {
      await page.keyboard.press(key);
      await expect.poll(isCovered, { message: `${key}, step ${step}`, timeout: 1500 }).toBeNull();
    }
  }
});

test("a change waits for Save, and Discard takes it back", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const remind = page.getByRole("switch", { name: "Remind the guests" });
  await remind.click();
  await expect(bar(page)).toContainText("1 change in Notices");
  await button(page, "Discard").click();
  await expect(remind).not.toBeChecked();
  await remind.click();
  await page.keyboard.press("Control+s");
  // The sample keeps nothing, and its bar says so.
  await expect(bar(page)).toContainText("This is a sample: nothing was kept or deleted.");
  await expect(remind).toBeChecked();
  await expect(bar(page)).toHaveCount(0);
});

test("keeps the focus at the question, and leaves it with the button that asked", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show);
  await button(page, "Delete the page").click();
  const question = page.getByRole("alertdialog");
  const word = question.getByRole("textbox", { name: "Type lindqvist to go on" });
  await word.fill("lindqvist");
  await word.press("Enter");
  await expect(question).toHaveCount(0);
  await expect(button(page, "Delete the page")).toBeFocused();
  await expect(page.getByText("This is a sample: nothing was kept or deleted.")).toBeVisible();
});

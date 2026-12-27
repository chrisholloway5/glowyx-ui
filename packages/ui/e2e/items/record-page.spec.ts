import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "record-page", show: "block" };
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Pages of Compressor 14" }).getByRole("link", {
    name: new RegExp(`^${name}`),
  });
const wider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("Back from a paper leads to the papers", async ({ page }) => {
  await openPiece(page, show);
  await tab(page, "Papers").click();
  const paper = page.getByRole("link", { name: /Manual VS-250\.pdf/ }).first();
  await expect(paper).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get("tab")).toBe("papers");
  // Any other page will do.
  await page.goto("about:blank");
  await page.goBack();
  await expect(tab(page, "Papers")).toHaveAttribute("aria-current", "page");
  await expect(paper).toBeVisible();
  await page.goBack();
  await expect(tab(page, "Overview")).toHaveAttribute("aria-current", "page");
});

test("the small bar on top adds no second title and no second stop for the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1_100, height: 420 });
  await openPiece(page, show);
  await expect(page.getByRole("figure", { name: /Running hours/ })).toBeVisible();
  const stops = () =>
    page
      .getByRole("banner")
      .or(page.locator("[data-slot=page-header]"))
      .first()
      .evaluate(
        (header) =>
          [...header.querySelectorAll<HTMLElement>("a[href], button")].filter(
            (each) => each.tabIndex >= 0 && each.checkVisibility({ visibilityProperty: true }),
          ).length,
      );
  const before = await stops();
  await page.mouse.wheel(0, 400);
  await expect(page.locator("[data-slot=page-header][data-condensed]")).toHaveCount(1);
  expect(await stops()).toBeLessThanOrEqual(before);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Enter a service" })).toHaveCount(1);
});

test("a group of facts is changed with the keyboard alone", async ({ page }) => {
  await openPiece(page, show);
  const group = page.getByRole("region", { name: "Service contract" });
  await button(page, "Change: Service contract").focus();
  await page.keyboard.press("Enter");
  await expect(group.getByLabel("With")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("NC-4000");
  await page.keyboard.press("Enter");
  await expect(group.getByText("NC-4000")).toBeVisible();
  await expect(button(page, "Change: Service contract")).toBeFocused();
  // It stands in the history by then, with what was there before.
  await tab(page, "History").click();
  await expect(page.getByText("changed its facts")).toBeVisible();
  await expect(page.getByText("NC-2291").first()).toBeVisible();
});

test("deleting asks first, and says afterwards that it is gone", async ({ page }) => {
  await openPiece(page, show);
  await button(page, "More").click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();
  const asked = page.getByRole("alertdialog", { name: "Delete Compressor 14?" });
  await expect(asked).toContainText("its 9 services and 5 papers");
  await expect(asked.getByRole("button", { name: "Cancel" })).toBeFocused();
  await asked.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "C-14 was deleted" })).toBeFocused();
  await expect(page.getByRole("link", { name: "To the list of machines" })).toBeVisible();
});

test("on a small phone nothing is wider than the screen, on any tab", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  await expect(page.getByRole("figure", { name: /Running hours/ })).toBeVisible();
  expect(await wider(page)).toBe(0);
  for (const [name, text] of [
    ["Services", "Oil, filters and shaft seal"],
    ["Papers", "Manual VS-250.pdf"],
    ["History", /reported a fault/],
  ] as const) {
    await tab(page, name).click();
    await expect(page.getByText(text).first()).toBeVisible();
    expect(await wider(page), name).toBe(0);
    // Its facts stand below the first page only.
    await expect(page.getByRole("region", { name: "Service contract" })).toBeHidden();
  }
  // A day and a sum have no alphabet.
  await tab(page, "Services").click();
  await expect(page.getByRole("combobox", { name: "Sort by" }).locator("option")).toHaveText([
    "Not sorted",
    "Day: Oldest first",
    "Day: Newest first",
    "By: A to Z",
    "By: Z to A",
    "Counter: Lowest first",
    "Counter: Highest first",
    "Cost: Lowest first",
    "Cost: Highest first",
  ]);
});

test("on paper stand the open tab and all facts, without the buttons", async ({ page }) => {
  await openPiece(page, show);
  await tab(page, "Services").click();
  await expect(page.getByText("Oil, filters and shaft seal").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("NC-2291")).toBeVisible();
  await expect(tab(page, "Papers")).toBeHidden();
  await expect(page.getByRole("link", { name: "Enter a service" })).toBeHidden();
  await expect(button(page, "Change: Machine")).toBeHidden();
});

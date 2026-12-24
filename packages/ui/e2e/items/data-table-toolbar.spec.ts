import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// The app's bar, as useEdgeInset would write it.
const open = fixture("../items/data-table-toolbar.fixture", ":root { --glowyx-inset-top: 60px }");

const bar = (page: Page) => page.locator("[data-slot=data-table-toolbar]").first();
const button = (page: Page, name: string) => bar(page).getByRole("button", { name, exact: true });
const top = async (page: Page, slot: string) =>
  Math.round((await page.locator(`[data-slot=${slot}]`).first().boundingBox())?.y ?? -1);

test("buttons without room are in the menu, and come back with it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await open(page);
  for (const name of ["Import", "Export", "Archive", "New room"]) {
    await expect(button(page, name)).toBeVisible();
  }
  await expect(button(page, "More actions")).toHaveCount(0);

  await button(page, "Export").focus();
  await page.setViewportSize({ width: 620, height: 700 });
  await expect(button(page, "More actions")).toBeFocused();
  await expect(button(page, "New room")).toBeVisible();
  await expect(button(page, "Refresh")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Archive" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.getByRole("menuitem", { name: "Export" }).click();
  await expect(page.locator("output")).toHaveText("Export");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await page.setViewportSize({ width: 1100, height: 700 });
  await expect(button(page, "Export")).toBeVisible();
  await expect(button(page, "More actions")).toHaveCount(0);
});

test("it sticks below the app's bar, and the table's header below it", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  for (const width of [1000, 400]) {
    await page.setViewportSize({ width, height: 600 });
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect.poll(() => top(page, "data-table-toolbar")).toBe(60);
    const height = Math.round((await bar(page).boundingBox())?.height ?? 0);
    expect(height).toBeGreaterThan(width === 400 ? 90 : 50);
    await expect.poll(() => top(page, "table-head")).toBe(60 + height);
  }
});

test("the shortcut goes to the search, but not from a text", async ({ page }) => {
  await open(page);
  const search = page.getByRole("searchbox", { name: "Search rooms" });
  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.pressSequentially("1/2");
  await expect(notes).toHaveValue("1/2");
  await notes.blur();
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await page.keyboard.type("Room 12");
  await expect(page.getByRole("cell")).toHaveCount(1);
  await expect(search).toHaveValue("Room 12");
});

test("what is pressed beside an open search is pressed", async ({ page }) => {
  await open(page);
  const folding = page.getByTestId("folding");
  await folding.getByRole("button", { name: "Search guests" }).click();
  await expect(folding.getByRole("searchbox")).toBeFocused();
  // The search folds up, and the button would move away under the pointer.
  await folding.getByRole("button", { name: "Beside" }).click({ delay: 150 });
  await expect(page.locator("output")).toHaveText("Beside");
  await expect(folding.getByRole("searchbox")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const dir of ["ltr", "rtl"] as const) {
    test(`the search has a line of its own, ${dir}`, async ({ page }) => {
      await open(page, { dir });
      const search = await bar(page).getByRole("search").boundingBox();
      const filter = await button(page, "Filter").boundingBox();
      const more = await button(page, "More actions").boundingBox();
      const whole = await bar(page).boundingBox();
      expect(search?.width).toBe(whole?.width);
      expect(filter?.y).toBeGreaterThanOrEqual((search?.y ?? 0) + (search?.height ?? 0));
      expect(more?.y).toBe(filter?.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  }

  test("a single button stands beside the search", async ({ page }) => {
    await open(page);
    const single = page.getByTestId("single");
    const search = await single.getByRole("search").boundingBox();
    const key = await single.getByRole("button", { name: "New key" }).boundingBox();
    expect(key?.y).toBe(search?.y);
    expect(search?.width).toBeGreaterThan(160);
  });
});

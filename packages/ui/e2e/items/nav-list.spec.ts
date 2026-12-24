import { expect, type Locator, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/nav-list.fixture");

const link = (page: Page, name: string | RegExp) => page.getByRole("link", { name });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

async function box(target: Locator) {
  const found = await target.boundingBox();
  if (!found) throw new Error("It isn't in the page.");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

test("Tab passes the links of a closed branch, and find in page opens it", async ({ page }) => {
  await open(page);
  await expect(link(page, "Apollo")).toHaveCount(0);
  await button(page, "Show projects").focus();
  await page.keyboard.press("Tab");
  await expect(link(page, "Help")).toBeFocused();

  // What the browser sends to the panel when somebody searches for a word in it.
  await page
    .locator("[data-slot=collapsible-content]")
    .evaluate((panel) => panel.dispatchEvent(new Event("beforematch", { bubbles: true })));
  await expect(link(page, "Apollo")).toBeVisible();
  await expect(button(page, "Show projects")).toHaveAttribute("aria-expanded", "true");
});

test("a branch pushes what is below it down, and takes no room once it is closed", async ({
  page,
}) => {
  await open(page);
  const before = await box(link(page, "Help"));
  await button(page, "Show projects").click();
  await expect.poll(async () => (await box(link(page, "Help"))).y).toBeGreaterThan(before.y + 70);
  await button(page, "Show projects").click();
  await expect.poll(async () => (await box(link(page, "Help"))).y).toBe(before.y);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a long name wraps beside its count and its buttons, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const row = link(page, /Projects/);
    const [name, count, action, arrow, whole] = await Promise.all([
      box(row.locator("[data-slot=nav-list-text]")),
      box(row.locator("[data-slot=nav-list-badge]")),
      box(button(page, "Actions")),
      box(button(page, "Show projects")),
      box(row),
    ]);
    expect(name.height).toBeGreaterThan(30);
    const inOrder = [name, count, action, arrow];
    if (dir === "rtl") inOrder.reverse();
    for (const [i, part] of inOrder.slice(1).entries()) {
      expect(part.x).toBeGreaterThanOrEqual((inOrder[i]?.right ?? 0) - 0.5);
    }
    // The row's fill reaches under the buttons, which stand on its first line.
    expect(whole.width).toBe(240);
    const middle = (part: { y: number; height: number }) => part.y + part.height / 2;
    expect(Math.abs(middle(action) - middle(count))).toBeLessThanOrEqual(1);
    expect(Math.abs(middle(arrow) - middle(count))).toBeLessThanOrEqual(1);
  });

  test(`a branch among icons opens its menu beside it, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    await page.keyboard.press("b");
    const trigger = button(page, /Projects/);
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveCount(3);
    await expect(menu.getByRole("menuitem", { name: /Projects/ })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Apollo" })).toBeFocused();
    await expect
      .poll(async () => {
        const [icon, popup] = [await box(trigger), await box(menu)];
        return dir === "ltr" ? popup.x - icon.right : icon.x - popup.right;
      })
      .toBeCloseTo(8, 0);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("an action for the pointer shows over its row, with the focus on it, and with its menu open", async ({
  page,
}) => {
  await open(page);
  await button(page, "Show projects").click();
  const action = button(page, "Actions");
  await page.mouse.move(0, 0);
  await expect(action).toHaveCSS("opacity", "0");
  await link(page, /Projects/).hover();
  await expect(action).toHaveCSS("opacity", "1");
  // The rows under it are others.
  await link(page, "Apollo").hover();
  await expect(action).toHaveCSS("opacity", "0");

  await link(page, "Home").focus();
  await page.keyboard.press("Tab");
  await expect(link(page, /Projects/)).toBeFocused();
  await expect(action).toHaveCSS("opacity", "1");
  await page.keyboard.press("Tab");
  await expect(action).toBeFocused();
  await expect(action).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await expect(action).toHaveCSS("opacity", "1");
});

test("a group without links takes no room", async ({ page }) => {
  await open(page);
  await expect(page.getByText("Nothing in here")).toBeHidden();
});

test("the focus stays on its entry when the list folds and unfolds", async ({ page }) => {
  await open(page);
  await link(page, "Help").focus();
  await page.keyboard.press("b");
  await expect(page.locator("[data-slot=nav-list][data-collapsed]")).toBeVisible();
  await expect(link(page, "Help")).toBeFocused();
  await page.keyboard.press("b");
  await expect(link(page, "Help")).toBeFocused();
  await expect(page.locator("[data-slot=nav-list-text]", { hasText: "Help" })).toBeVisible();
});

test("text from a component of the app's own takes no room among icons", async ({ page }) => {
  await open(page);
  await page.keyboard.press("b");
  const [news, help] = [await box(link(page, "Newsletter")), await box(link(page, "Help"))];
  expect([news.width, news.height]).toEqual([help.width, help.height]);
  // The icon stands in the middle, and isn't pushed aside by what can't be seen.
  const middle = await box(link(page, "Newsletter").locator("svg"));
  expect(middle.x + middle.width / 2).toBeCloseTo(news.x + news.width / 2, 0);
});

test("the menu of a branch is no wider than the room beside its icon", async ({ page }) => {
  await page.setViewportSize({ width: 460, height: 600 });
  await open(page);
  await page.keyboard.press("b");
  await button(page, /Projects/).click();
  const menu = page.getByRole("menu");
  await expect.poll(async () => (await box(menu)).right).toBeLessThanOrEqual(460);
  expect((await box(menu)).x).toBeGreaterThan((await box(button(page, /Projects/))).right);
});

test("a tooltip names an icon", async ({ page }) => {
  await open(page);
  await page.keyboard.press("b");
  await link(page, "Help").hover();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Help");
  const [icon, tip] = [
    await box(link(page, "Help")),
    await box(page.locator("[data-slot=tooltip-content]")),
  ];
  expect(tip.x).toBeGreaterThan(icon.right);
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("rows are 44px high, and every action shows", async ({ page }) => {
    await open(page);
    expect((await box(link(page, "Home"))).height).toBe(44);
    expect((await box(button(page, "Actions"))).height).toBeGreaterThanOrEqual(36);
    await expect(button(page, "Actions")).toHaveCSS("opacity", "1");
    await page.keyboard.press("b");
    const icon = await box(link(page, "Home"));
    expect([icon.width, icon.height]).toEqual([44, 44]);
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the current page is drawn as a selection", async ({ page }) => {
    await open(page);
    const home = link(page, "Home");
    await expect(home).toHaveCSS("background-color", await computedColor(page, "Highlight"));
    await expect(home).toHaveCSS("color", await computedColor(page, "HighlightText"));
  });
});

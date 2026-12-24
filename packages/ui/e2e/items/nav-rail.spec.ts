import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/nav-rail.fixture", "body{margin:0}");
const open = async (page: Page, scene: string, options?: Parameters<typeof openPage>[1]) => {
  await openPage(page, options);
  await page.getByRole("button", { name: `Scene ${scene}` }).click();
};
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const column = (page: Page) => page.locator("[data-slot=sidebar]");
const panel = (page: Page, name = "Mail") => page.getByRole("region", { name });
const item = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.describe("beside a page", () => {
  test.use({ viewport: { width: 1000, height: 600 } });

  for (const [side, dir] of [
    ["start", "ltr"],
    ["end", "ltr"],
    ["start", "rtl"],
  ] as const) {
    test(`the rail is at the outer edge and the panel beside it, ${side} ${dir}`, {
      tag: "@engines",
    }, async ({ page }) => {
      await open(page, side, { dir });
      await expect.poll(async () => (await boxOf(column(page))).width).toBe(304);
      const rail = await boxOf(page.getByRole("navigation"));
      const second = await boxOf(panel(page));
      expect(rail.width).toBe(64);
      expect(second.width).toBe(240);
      if (side === "end" || dir === "rtl") {
        expect(rail.right).toBe(1000);
        expect(second.right).toBe(rail.x);
      } else {
        expect(rail.x).toBe(0);
        expect(second.x).toBe(rail.right);
      }
    });
  }

  test("a folded panel can't be reached, and is back where it was scrolled to", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "start");
    const body = page.locator("[data-slot=nav-rail-panel-body]").first();
    await body.evaluate((element) => element.scrollTo(0, 400));
    await item(page, "Mail").click();
    await expect(panel(page)).toBeHidden();
    await expect.poll(async () => (await boxOf(column(page))).width).toBe(64);
    await item(page, "Files").click();
    await expect(panel(page, "Files")).toBeVisible();
    await expect(panel(page)).toBeHidden();
    await item(page, "Mail").click();
    await expect(panel(page)).toBeVisible();
    expect(await body.evaluate((element) => element.scrollTop)).toBe(400);
  });

  test("Tab goes through the rail and then into the panel that shows", async ({ page }) => {
    await open(page, "start");
    await item(page, "Files").click();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /^Correspondence/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Settings" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "A file" })).toBeFocused();
  });

  test("a link in a panel that leads to another area leaves the focus at its item", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "routed");
    await page.getByRole("link", { name: "Letter 1", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(panel(page, "Files")).toBeVisible();
    await expect(item(page, "Mail")).toBeFocused();
  });

  test("a long rail scrolls, and its header and footer stay", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "long");
    const footer = page.getByRole("link", { name: "Settings" });
    const before = await boxOf(footer);
    expect(before.bottom).toBeLessThanOrEqual(600);
    const last = page.getByRole("link", { name: "No. 20" });
    await last.focus();
    const now = await boxOf(last);
    expect(now.bottom).toBeLessThanOrEqual(before.y);
    expect(await boxOf(footer)).toEqual(before);
    expect((await boxOf(page.getByText("Logo"))).y).toBeGreaterThanOrEqual(0);
  });

  test("a name that is too long is cut after two lines, and whole in a tooltip", async ({
    page,
  }) => {
    await open(page, "start");
    const link = page.getByRole("link", { name: /^Correspondence/ });
    expect((await boxOf(link.locator("[data-slot=nav-rail-label]"))).height).toBe(28);
    await link.hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveText(/municipalities$/);
    await item(page, "Files").hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveCount(0);
  });

  test("the edge of the panel is dragged with the keys, and the rail keeps its width", async ({
    page,
  }) => {
    await open(page, "resizable");
    const edge = page.getByRole("separator", { name: "Resize panel" });
    await edge.focus();
    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => (await boxOf(column(page))).width).toBe(294);
    expect((await boxOf(page.getByRole("navigation"))).width).toBe(64);
    await expect.poll(async () => (await boxOf(panel(page))).width).toBe(230);
    await item(page, "Mail").click();
    await expect(edge).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test("the bar is at the bottom, and an area opens the drawer with its panel", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "bottom");
    const bar = page.locator("[data-slot=bottom-nav]");
    const box = await boxOf(bar);
    expect([box.x, box.width, box.bottom]).toEqual([0, 360, 640]);
    await expect(column(page).getByRole("navigation")).toBeHidden();

    const mail = bar.getByRole("button", { name: "Mail" });
    await mail.click();
    const drawer = page.getByRole("dialog", { name: "Main" });
    await expect(drawer.getByRole("region", { name: "Mail" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  test("the drawer lists the areas, each opening its panel, and nothing sticks out", async ({
    page,
  }) => {
    await open(page, "start");
    await page.getByRole("button", { name: "Toggle sidebar" }).click();
    await expect(panel(page)).toBeVisible();
    await item(page, "Mail").click();
    await expect(panel(page)).toBeHidden();
    const row = await boxOf(item(page, "Files"));
    expect(row.width).toBeGreaterThan(200);
    expect(row.height).toBeGreaterThanOrEqual(44);
    await item(page, "Files").click();
    const second = await boxOf(panel(page, "Files"));
    expect(second.right).toBeLessThanOrEqual(296);
  });
});

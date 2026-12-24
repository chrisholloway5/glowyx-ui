import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("app-shell");
test.use({ viewport: { width: 1000, height: 600 } });

const header = (page: Page) => page.getByRole("banner");
const footer = (page: Page) => page.getByRole("contentinfo");
const panel = (page: Page) => page.locator("[data-slot=sidebar-panel]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  const { x, y, width, height } = box;
  return { x, y, width, height, right: x + width, bottom: y + height };
};
const scrollTo = (page: Page, to: number) => page.evaluate((y) => window.scrollTo(0, y), to);

for (const scene of ["SidebarFirst", "HeaderFirst", "Panes"]) {
  test(`${scene}: all is in its place, and stays there when the page comes to life`, async ({
    page,
  }) => {
    const places = async () => ({
      header: await boxOf(header(page)),
      panel: await boxOf(panel(page)),
      main: await boxOf(page.getByRole("main")),
      footer: await boxOf(footer(page)),
    });
    await open(page, scene, { hydrate: "never" });
    const before = await places();
    expect(before.header.y).toBe(0);
    expect(before.header.height).toBe(56);
    expect(before.main.y).toBe(56);
    expect(before.main.x).toBe(200);
    expect(before.header.x).toBe(scene === "HeaderFirst" ? 0 : 200);
    expect(before.panel.y).toBe(scene === "HeaderFirst" ? 56 : 0);
    expect(before.footer.bottom).toBe(600);
    await open(page, scene);
    const after = await places();
    if (scene === "HeaderFirst") {
      // Its script knows of the footer, which the sidebar then ends at.
      after.panel = before.panel;
    }
    expect(after).toEqual(before);
  });
}

test("header, sidebar and footer stay in view while the page scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  for (const scene of ["SidebarFirst", "HeaderFirst"]) {
    await open(page, scene);
    await scrollTo(page, 1000);
    const top = scene === "HeaderFirst" ? 56 : 0;
    await expect.poll(async () => (await boxOf(header(page))).y).toBe(0);
    expect((await boxOf(panel(page))).y).toBe(top);
    expect((await boxOf(footer(page))).bottom).toBe(600);
    const end = scene === "HeaderFirst" ? (await boxOf(footer(page))).y : 600;
    expect((await boxOf(panel(page))).bottom).toBeCloseTo(end, 0);
  }
});

test("the sidebar starts under a header that became taller", async ({ page }) => {
  await open(page, "HeaderFirst");
  await page.getByRole("button", { name: "Banner" }).click();
  await scrollTo(page, 800);
  const { bottom } = await boxOf(header(page));
  expect(bottom).toBeGreaterThan(80);
  await expect.poll(async () => Math.round((await boxOf(panel(page))).y)).toBe(Math.round(bottom));
});

test("what gets the focus or is jumped to is clear of header and footer", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "SidebarFirst");
  const clear = async (name: string) => {
    const line = await boxOf(page.getByRole("link", { name, exact: true }));
    expect(line.y).toBeGreaterThanOrEqual((await boxOf(header(page))).bottom);
    expect(line.bottom).toBeLessThanOrEqual((await boxOf(footer(page))).y);
  };
  await scrollTo(page, 1000);
  await page.locator("#Line-10").focus();
  await clear("Line 10");
  await page.locator("#Line-40").focus();
  await clear("Line 40");
  await page.evaluate(() => {
    location.hash = "Line-30";
  });
  await clear("Line 30");
});

test("a low window has its header scroll away", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 150 });
  await open(page, "HeaderFirst");
  await expect(header(page)).not.toHaveAttribute("data-sticky", "");
  await scrollTo(page, 500);
  expect((await boxOf(header(page))).bottom).toBeLessThan(0);
  expect((await boxOf(panel(page))).y).toBe(0);
});

test("a header that leaves takes the sidebar's top with it, and comes back", async ({ page }) => {
  await open(page, "Leaving");
  await scrollTo(page, 600);
  await expect.poll(async () => (await boxOf(header(page))).bottom).toBeLessThanOrEqual(0);
  await expect.poll(async () => (await boxOf(panel(page))).y).toBe(0);
  await scrollTo(page, 500);
  await expect.poll(async () => (await boxOf(header(page))).y).toBe(0);
  await expect.poll(async () => (await boxOf(panel(page))).y).toBe(56);
});

test("the keys that scroll do so at once where the main part scrolls", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Panes");
  const main = page.getByRole("main");
  await expect(main).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(600);
});

test("Back returns to the place in the main part", async ({ page }) => {
  await open(page, "Panes");
  const main = page.getByRole("main");
  await main.evaluate((element) => {
    element.scrollTop = 700;
  });
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBe(700);
  await page.waitForTimeout(300);
  await open(page, "HeaderFirst");
  await page.goBack();
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBe(700);
});

test("the region key skips a folded sidebar", async ({ page }) => {
  await open(page, "SidebarFirst");
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await expect(panel(page)).toBeHidden();
  await page.keyboard.press("F6");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Shift+F6");
  await expect(page.getByRole("button", { name: "Toggle sidebar" })).toBeFocused();
});

test("print shows the main part alone, all of it", async ({ page }) => {
  await open(page, "Panes");
  await page.emulateMedia({ media: "print" });
  await expect(header(page)).toBeHidden();
  await expect(footer(page)).toBeHidden();
  await expect(panel(page)).toBeHidden();
  const main = await boxOf(page.getByRole("main"));
  expect(main.x).toBe(0);
  expect(main.width).toBeGreaterThan(980);
  expect(main.height).toBeGreaterThanOrEqual(2400);
});

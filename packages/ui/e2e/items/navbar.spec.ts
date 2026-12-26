import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/navbar.fixture", "body{margin:0}");
const open = async (page: Page, scene: string, options?: Parameters<typeof openPage>[1]) => {
  await openPage(page, options);
  await page.getByRole("button", { name: `Scene ${scene}` }).click();
  await page.mouse.move(0, 300);
};
const bar = (page: Page) => page.getByRole("banner");
const nav = (page: Page) => page.getByRole("navigation");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const scrollTo = (page: Page, y: number) =>
  page.evaluate(async (top) => {
    window.scrollTo(0, top);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, y);

test.describe("in a wide window", () => {
  test.use({ viewport: { width: 1000, height: 600 } });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`the links are in the middle of the bar beside unequal sides, ${dir}`, {
      tag: "@engines",
    }, async ({ page }) => {
      await open(page, "uneven", { dir });
      const links = await boxOf(nav(page));
      expect(Math.abs((links.x + links.right) / 2 - 500)).toBeLessThan(1);
    });
  }

  test("where a side would touch the links they give way, and nothing overlaps", {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await open(page, "tight");
    const brand = await boxOf(bar(page).getByRole("link", { name: /^Harbour/ }));
    const links = await boxOf(nav(page));
    const button = await boxOf(bar(page).getByRole("button"));
    expect(links.x).toBeGreaterThanOrEqual(brand.right);
    expect(button.x).toBeGreaterThanOrEqual(links.right);
    expect((links.x + links.right) / 2).toBeLessThan(400);
    expect(button.right).toBeLessThanOrEqual(800);
  });

  test("the brand can be pressed on its name, and not in the room beside it", async ({ page }) => {
    await open(page, "uneven");
    const brand = await boxOf(bar(page).getByRole("link", { name: /^Nord/ }));
    expect(brand.width).toBeLessThan(80);
  });

  test("the line is below the current link alone, also where the app says which one it is", async ({
    page,
  }) => {
    await open(page, "told");
    const lines = nav(page).locator("[data-slot=navbar-mark]");
    await expect(lines).toHaveCount(3);
    expect(await lines.evaluateAll((all) => all.map((el) => getComputedStyle(el).opacity))).toEqual(
      ["0", "1", "0"],
    );
  });

  test("it leaves on the way down and is back at the first turn", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "leaves");
    await scrollTo(page, 600);
    await expect.poll(async () => (await boxOf(bar(page))).bottom).toBeLessThanOrEqual(0);
    await scrollTo(page, 580);
    await expect.poll(async () => (await boxOf(bar(page))).y).toBe(0);
  });

  test("it stays for the focus and for an open menu", async ({ page }) => {
    await open(page, "leaves");
    await nav(page).getByRole("link", { name: "Events" }).focus();
    await page.keyboard.press("Shift+Tab");
    await scrollTo(page, 600);
    await expect(bar(page)).not.toHaveAttribute("data-away");
    expect((await boxOf(bar(page))).y).toBe(0);
    await scrollTo(page, 0);
    await page.getByRole("button", { name: "Language" }).click();
    await expect(page.getByRole("menuitem", { name: "Deutsch" })).toBeVisible();
    await scrollTo(page, 500);
    await expect(bar(page)).not.toHaveAttribute("data-away");
  });

  for (const [scene, top] of [
    ["leaves", 0],
    ["floating", 12],
  ] as const) {
    test(`it never lies on what gets the focus, also when it comes back for it, ${scene}`, {
      tag: "@engines",
    }, async ({ page }) => {
      await open(page, scene);
      const link = page.getByRole("link", { name: "In the middle" });
      await page.getByRole("link", { name: "At the end" }).focus();
      // Until it is gone: on its way out it is still where it is waited for below.
      await expect.poll(async () => (await boxOf(bar(page))).bottom).toBeLessThanOrEqual(0);
      // As the browser does for Shift + Tab, and WebKit only when asked.
      await link.evaluate((element) => {
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: "start" });
      });
      await expect.poll(async () => (await boxOf(bar(page))).y).toBe(top);
      expect((await boxOf(link)).y).toBeGreaterThanOrEqual((await boxOf(bar(page))).bottom);
    });
  }

  test("floating it keeps its gap at the top and leaves whole", async ({ page }) => {
    await open(page, "floating");
    const before = await boxOf(bar(page));
    expect(before.y).toBe(12);
    expect(before.width).toBe(896);
    await scrollTo(page, 600);
    await expect.poll(async () => (await boxOf(bar(page))).bottom).toBeLessThan(-12);
    await scrollTo(page, 500);
    await expect.poll(async () => (await boxOf(bar(page))).y).toBe(12);
  });

  test("clear it takes no room, and gets its ground once the page scrolls", async ({ page }) => {
    await open(page, "clear");
    expect((await boxOf(page.getByRole("main"))).y).toBe(0);
    await expect(bar(page)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const text = () =>
      nav(page)
        .getByRole("link", { name: "Shop" })
        .evaluate((link) => getComputedStyle(link).color);
    const onPicture = await text();
    await scrollTo(page, 100);
    await expect(bar(page)).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect.poll(text).not.toBe(onPicture);
  });
});

test.describe("in forced colours", () => {
  test.use({ viewport: { width: 1000, height: 600 }, forcedColors: "active" });

  test("the name of the current link stays in the middle of its fill", async ({ page }) => {
    await open(page, "current");
    const room = await nav(page)
      .getByRole("link", { name: "Events" })
      .evaluate((link) => {
        const name = document.createRange();
        name.selectNode(link.firstChild as Node);
        const [outer, inner] = [link.getBoundingClientRect(), name.getBoundingClientRect()];
        return { before: inner.left - outer.left, after: outer.right - inner.right };
      });
    expect(Math.abs(room.before - room.after)).toBeLessThan(1);
  });
});

test.describe("on a narrow phone", () => {
  test.use({ viewport: { width: 320, height: 600 } });

  test("a long name is cut, and the button stays on the screen", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "long");
    await expect(nav(page)).toBeHidden();
    const button = await boxOf(bar(page).getByRole("button"));
    expect(button.right).toBeLessThanOrEqual(320);
    const name = bar(page).locator("[data-slot=navbar-brand-name]");
    expect(await name.evaluate((each) => each.scrollWidth > each.clientWidth)).toBe(true);
    expect((await boxOf(name)).right).toBeLessThanOrEqual(button.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

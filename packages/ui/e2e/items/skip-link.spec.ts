import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./skip-link.fixture.js";

const openPage = fixture(
  "../items/skip-link.fixture",
  "html{scroll-padding-top:80px}body{margin:0}.room{height:1500px}" +
    "header{position:sticky;top:0;z-index:50;height:80px;background:#eee}",
);

const one = (page: Page) => page.getByRole("link", { name: "Skip to content" });

/** The element on top at the middle of the link. */
const covered = (page: Page) =>
  one(page).evaluate((link) => {
    const box = link.getBoundingClientRect();
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return top !== link;
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`takes no room while it is hidden, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await openPage(page, { dir });
    expect(await covered(page)).toBe(true);
    const [sideways, header] = await page.evaluate(
      (x) => {
        window.scrollTo(x, 0);
        return [window.scrollX, document.querySelector("header")?.getBoundingClientRect().top];
      },
      dir === "rtl" ? -100 : 100,
    );
    expect([sideways, header]).toEqual([0, 0]);

    await one(page).focus();
    expect(await covered(page)).toBe(false);
    const box = await one(page).boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box?.y).toBe(8);
    expect(dir === "ltr" ? box?.x : width - (box?.x ?? 0) - (box?.width ?? 0)).toBeCloseTo(8, 0);
  });
}

test("jumps below the sticky header and takes the focus along", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const address = page.url();
  await one(page).focus();
  await page.keyboard.press("Enter");
  const main = page.getByRole("main");
  await expect(main).toBeFocused();
  await expect(main).toHaveCSS("outline-style", "none");
  expect((await main.boundingBox())?.y).toBeCloseTo(80, 0);
  expect(page.url()).toBe(address);
  expect(await covered(page)).toBe(true);
  // Safari's Tab leaves links out, so the engines differ in where it goes, but not in this.
  await page.getByRole("link", { name: "First guide" }).focus();
  await expect(main).not.toHaveAttribute("tabindex");
  await expect(main).not.toHaveAttribute("style");
});

test("goes on from the content with Tab", async ({ page }) => {
  await openPage(page);
  await page.keyboard.press("Tab");
  await expect(one(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "First guide" })).toBeFocused();
});

test.describe("several", () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
      window.several = true;
    });
    await openPage(page);
  });

  // Safari takes the focus off a link while the pointer is down on another one.
  test("a pointer can press each of them", { tag: "@engines" }, async ({ page }) => {
    await one(page).focus();
    await page.getByRole("link", { name: "Skip to search" }).click();
    await expect(page.getByRole("textbox", { name: "Search" })).toBeFocused();
  });

  test("wrap on a narrow screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await one(page).focus();
    const links = page.getByRole("navigation", { name: "Skip links" }).getByRole("link");
    const boxes = await links.evaluateAll((all) =>
      all.map((link) => link.getBoundingClientRect().toJSON()),
    );
    expect(boxes).toHaveLength(3);
    for (const box of boxes) expect(box.right).toBeLessThanOrEqual(312);
    expect(boxes[2].top).toBeGreaterThan(boxes[0].bottom);
  });
});

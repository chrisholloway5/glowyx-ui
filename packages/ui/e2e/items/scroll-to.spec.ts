import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("scroll-to");

const top = (page: Page, id: string) =>
  page.evaluate((id) => document.getElementById(id)?.getBoundingClientRect().top ?? Number.NaN, id);
/** Within a pixel: Firefox may rest between two. */
const expectPlaces = async (page: Page, wanted: { page: number; own: number; fixed: number }) => {
  const found = await page.evaluate(() => {
    const at = (id: string) => document.getElementById(id)?.scrollTop ?? Number.NaN;
    return { page: scrollY, own: at("own-list"), fixed: at("fixed-list") };
  });
  for (const box of ["page", "own", "fixed"] as const) {
    expect(Math.abs(found[box] - wanted[box]), `${box} at ${found[box]}`).toBeLessThan(1);
  }
};

test("glides to a heading below the sticky header, and gives it the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Page");
  const seen = await page.evaluate(async () => {
    const places = new Set<number>();
    const note = () => places.add(scrollY);
    addEventListener("scroll", note);
    const arrived = await window.go("prices", { offset: 60, focus: true });
    return { arrived, steps: places.size };
  });
  expect(seen.arrived).toBe(true);
  expect(seen.steps).toBeGreaterThan(3);
  // Firefox scrolls by whole pixels to a heading that lies between two.
  expect(Math.abs((await top(page, "prices")) - 70)).toBeLessThan(1);
  await expect(page.locator("#prices")).toBeFocused();
  // Tab goes on from there.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Terms" })).toBeFocused();
  expect(await page.locator("#prices").getAttribute("tabindex")).toBeNull();
});

test("keeps a row in view and leaves the page where it is", async ({ page }) => {
  await open(page, "Page");
  await page.evaluate(() => scrollTo(0, 50));
  expect(await page.evaluate(() => window.go("own-20", { block: "nearest" }, "own-list"))).toBe(
    true,
  );
  await expectPlaces(page, { page: 50, own: 600, fixed: 0 });
  // A box that stands still while the page scrolls isn't followed by it.
  expect(await page.evaluate(() => window.go("fixed-20"))).toBe(true);
  await expectPlaces(page, { page: 50, own: 600, fixed: 760 });
});

test("moves the box and the page to bring a row to the middle", async ({ page }) => {
  await open(page, "Page");
  await page.evaluate(() => scrollTo(0, 900));
  expect(await page.evaluate(() => window.go("own-20", { block: "nearest", offset: 60 }))).toBe(
    true,
  );
  const row = await top(page, "own-20");
  expect(row).toBeGreaterThanOrEqual(59);
  expect(row).toBeLessThan(700);
});

test("a wheel on the way ends it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Page");
  await page.mouse.move(100, 500);
  await page.evaluate(() => {
    void window.go("terms", { focus: true }).then((arrived) => {
      document.title = `${arrived} ${Math.round(scrollY)}`;
    });
  });
  // By the frame: Safari's glide is over soon.
  await page.waitForFunction(() => scrollY > 0);
  await page.mouse.wheel(0, -40);
  await expect(page).toHaveTitle(/^false /);
  const ended = Number((await page.title()).split(" ")[1]);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  // It stays ended: Firefox used to glide on to the place all the same.
  await page.waitForTimeout(900);
  expect(Math.abs((await page.evaluate(() => scrollY)) - ended)).toBeLessThan(60);
  expect(await top(page, "terms")).toBeGreaterThan(700);
});

test("goes on when a picture above has pushed the heading off", async ({ page }) => {
  await open(page, "Page");
  const arrived = await page.evaluate(async () => {
    document.documentElement.style.overflowAnchor = "none";
    const way = window.go("prices");
    const picture = document.getElementById("picture");
    if (picture) setTimeout(() => (picture.style.height = "300px"), 50);
    return way;
  });
  expect(arrived).toBe(true);
  // By whole pixels, as above.
  expect(Math.abs((await top(page, "prices")) - 10)).toBeLessThan(1);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("is there in one step", async ({ page }) => {
    await open(page, "Page");
    const place = await page.evaluate(() => {
      void window.go("prices");
      return scrollY;
    });
    expect(place).toBeGreaterThan(500);
  });
});

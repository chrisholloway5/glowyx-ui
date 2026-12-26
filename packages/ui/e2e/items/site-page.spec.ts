import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("site-page");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, bottom: found.y + found.height };
};

/** A token as an element has it. */
const token = (locator: Locator, name: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), name);
/** The colour that a token gives an element inside it, in the browser's own form. */
const color = (locator: Locator, name: string) =>
  locator.evaluate((element, name) => {
    const probe = (element === document.documentElement ? document.body : element).appendChild(
      document.createElement("i"),
    );
    probe.style.color = `var(${name})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);
const root = (page: Page) => page.locator("html");

/** Presses a link and waits until the page has come to rest: it scrolls smoothly. */
async function jump(page: Page, link: Locator) {
  await link.click();
  let last = -1;
  await expect
    .poll(async () => {
      const now = await page.evaluate(() => window.scrollY);
      const rests = now > 0 && now === last;
      last = now;
      return rests;
    })
    .toBe(true);
}

test("a jump leaves the heading below the header, which still sticks", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "InTheWindow");
  await jump(page, page.getByRole("link", { name: "Prices" }));
  const header = await box(page.getByRole("banner"));
  expect(header.y).toBe(0);
  const section = await box(page.locator("#prices"));
  expect(section.y).toBeGreaterThanOrEqual(header.bottom - 1);
  expect(section.y).toBeLessThan(header.bottom + 16);
});

test("the skip link brings the page and the focus into main", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "InTheWindow");
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("a field at the foot is clear of the bar when it is focused", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await open(page, "InTheWindow");
  const field = page.getByRole("textbox");
  await field.focus();
  await expect
    .poll(async () => (await box(field)).bottom)
    .toBeLessThanOrEqual(
      // WebKit on Linux leaves the last 3 px of the field under the bar.
      (await box(page.getByTestId("bar"))).y + (browserName === "webkit" ? 4 : 0),
    );
  // At the very end too: the footer isn't under the bar.
  await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: "instant" }));
  expect((await box(page.getByRole("contentinfo"))).bottom).toBeLessThanOrEqual(
    (await box(page.getByTestId("bar"))).y + 1,
  );
});

for (const dark of [false, true]) {
  test(`popups, dark sections and headings have the look, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    await open(page, "InTheWindow", { dark });
    await page.getByRole("button", { name: "Hours" }).click();
    const popup = page.getByRole("dialog");
    const primary = dark ? "oklch(0.78 0.11 50)" : "oklch(0.46 0.13 35)";
    expect(await color(popup, "--primary")).toBe(primary);
    expect(await color(page.getByTestId("inverse"), "--primary")).toBe("oklch(0.78 0.11 50)");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("font-family", /Iowan/);
  });
}

test("leaving the page takes its rules away", async ({ page }) => {
  await open(page, "InTheWindow");
  expect(await token(root(page), "--radius")).toBe("0.25rem");
  await page.getByRole("button", { name: "Leave" }).click();
  expect(await token(root(page), "--radius")).toBe("1rem");
  expect(await token(root(page), "--glowyx-inset-top")).toBe("");
  await expect(root(page)).toHaveCSS("scroll-padding-top", "auto");
  await expect(root(page)).toHaveCSS("scroll-behavior", "auto");
});

test("the wireframe mode stays grey", async ({ page }) => {
  await open(page, "InTheWindow");
  await page.evaluate(() => document.documentElement.classList.add("wireframe"));
  expect(await color(root(page), "--primary")).toBe("oklch(0.42 0 0)");
  expect(await color(page.getByTestId("inverse"), "--primary")).toBe("oklch(0.74 0 0)");
});

test("a header that measures itself is counted once", async ({ page }) => {
  await open(page, "MeasuredHeader");
  await expect(root(page)).toHaveCSS("scroll-padding-top", "100px");
  await jump(page, page.getByRole("link", { name: "Prices" }));
  expect((await box(page.getByRole("heading", { level: 2 }))).y).toBeCloseTo(100, 0);
});

test("two frames have two looks, and the page around them none", async ({ page }) => {
  await open(page, "SideBySide");
  expect(await color(page.getByTestId("paper"), "--primary")).toBe("oklch(0.46 0.13 35)");
  expect(await color(page.getByTestId("harbour"), "--primary")).toBe("oklch(0.45 0.09 200)");
  await expect(page.getByTestId("harbour")).toHaveCSS("font-family", "Verdana, sans-serif");
  expect(await color(root(page), "--primary")).toBe("oklch(0.5 0.22 265)");
  await expect(root(page)).toHaveCSS("scroll-padding-top", "auto");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("a jump is at once", async ({ page }) => {
    await open(page, "InTheWindow");
    await expect(root(page)).toHaveCSS("scroll-behavior", "auto");
  });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("theme-toggle");
const everywhere = { tag: "@engines" };

const toggle = (page: Page) => page.getByRole("button", { name: "Dark theme", exact: true });
const menuButton = (page: Page) => page.getByRole("button", { name: "Theme", exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitemradio", { name });
const html = (page: Page) => page.locator("html");
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

/** 0 for the sun and 1 for the moon, as the icon is drawn. */
const moon = (button: Locator) =>
  button
    .locator("[data-slot=theme-icon]")
    .evaluate((icon) => Number(getComputedStyle(icon).getPropertyValue("--glowyx-icon-on")));

const boxes = (page: Page, button: Locator) =>
  Promise.all(
    [button, page.getByTestId("header"), page.getByTestId("below")].map((each) =>
      each.boundingBox(),
    ),
  );

const stored = (page: Page, theme: string) =>
  page.addInitScript((theme) => localStorage.setItem("theme", theme), theme);

for (const [scene, width] of [
  ["Toggle", 320],
  ["WithWord", 320],
  ["WithWord", 1000],
] as const) {
  test(
    `${scene} has the right icon from the first picture on, and nothing jumps when the theme is known, ${width}px`,
    everywhere,
    async ({ page }) => {
      await stored(page, "dark");
      await page.setViewportSize({ width, height: 600 });
      await open(page, scene, { hydrate: "never", dark: true });
      expect(await moon(toggle(page))).toBe(1);
      await expect(toggle(page)).not.toHaveAttribute("aria-pressed");
      const before = await boxes(page, toggle(page));

      await page.addScriptTag({ url: `${page.url()}.js` });
      await awake(page);
      await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
      expect(await moon(toggle(page))).toBe(1);
      expect(await boxes(page, toggle(page))).toEqual(before);

      await toggle(page).click();
      await expect(html(page)).not.toHaveClass(/dark/);
      await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
      expect(await moon(toggle(page))).toBe(0);
      expect(await boxes(page, toggle(page))).toEqual(before);
    },
  );
}

test(
  "the menu's button takes the stored choice over, and keeps its place",
  everywhere,
  async ({ page }) => {
    await stored(page, "system");
    await open(page, "Three", { hydrate: "never", dark: true });
    expect(await moon(menuButton(page))).toBe(1);
    await expect(page.locator("[data-slot=theme-icon-system]")).toHaveCount(0);
    const before = await boxes(page, menuButton(page));

    await page.addScriptTag({ url: `${page.url()}.js` });
    await awake(page);
    await expect(page.locator("[data-slot=theme-icon-system]")).toBeVisible();
    expect(await boxes(page, menuButton(page))).toEqual(before);
  },
);

test(
  "without a value a press asks for the opposite of what the page shows",
  everywhere,
  async ({ page }) => {
    await open(page, "Unknown", { dark: true });
    await toggle(page).click();
    await expect(html(page)).not.toHaveClass(/dark/);
    await expect.poll(() => moon(toggle(page))).toBe(0);
    await toggle(page).click();
    await expect(html(page)).toHaveClass(/dark/);
    await expect(toggle(page)).not.toHaveAttribute("aria-pressed");
  },
);

test("the menu works by the keys alone, and gives the focus back", everywhere, async ({ page }) => {
  await open(page, "Three");
  await menuButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu", { name: "Theme" })).toBeVisible();
  await expect(item(page, "System")).toBeChecked();
  await page.keyboard.press("d");
  await expect(item(page, "Dark")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();
  await expect(html(page)).toHaveClass(/dark/);

  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Dark")).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();
  await expect(html(page)).toHaveClass(/dark/);
});

test("the tooltip says the name, and leaves an open menu alone", async ({ page }) => {
  await open(page, "Three");
  const tooltip = page.locator("[data-slot=tooltip-content]");
  await menuButton(page).hover();
  await expect(tooltip).toHaveText("Theme");
  await menuButton(page).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(tooltip).toHaveCount(0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the menu opens under the button and stays in the window, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await open(page, "Three", { dir });
    await menuButton(page).click();
    const [button, menu] = await Promise.all([
      menuButton(page).boundingBox(),
      page.getByRole("menu").boundingBox(),
    ]);
    if (!button || !menu) throw new Error("not drawn");
    expect(menu.y).toBeGreaterThanOrEqual(button.y + button.height);
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(320);
  });
}

test("a reveal opens from the button, also when the theme was chosen in the menu", async ({
  page,
}) => {
  /** Where the circle of the new page has its middle. */
  const middle = () =>
    page.evaluate(() => {
      const run = document
        .getAnimations()
        .map(({ effect }) => effect as KeyframeEffect)
        .find(({ pseudoElement }) => pseudoElement === "::view-transition-new(root)");
      return /at (.+)px (.+)px/
        .exec(String(run?.getKeyframes()[0]?.clipPath))
        ?.slice(1)
        .map((each) => Math.round(Number(each)));
    });
  const center = async (button: Locator) => {
    const box = await button.boundingBox();
    return box && [box.x + box.width / 2, box.y + box.height / 2].map(Math.round);
  };
  await open(page, "Reveal");
  const [one, other] = [await center(toggle(page)), await center(menuButton(page))];
  await toggle(page).click();
  await expect.poll(middle).toEqual(one);
  await expect(html(page)).toHaveClass(/dark/);

  await open(page, "Reveal");
  await menuButton(page).click();
  await item(page, "Dark").click();
  await expect.poll(middle).toEqual(other);
  await expect(html(page)).toHaveClass(/dark/);
});

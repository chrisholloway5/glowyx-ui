import { expect, test } from "@playwright/test";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";
import { itemHref, themeSort } from "../src/content/kinds";
import { items } from "../src/lists/items";
import { axeProblems } from "./axe-problems";

const themes = items.filter((item) => item.kind === "theme");

test("the gallery leads to the page of every theme, preset, mode and style", async ({ page }) => {
  await page.goto("/docs/themes/");
  const main = page.getByRole("main");
  for (const item of themes) {
    const link = main.getByRole("link", { name: item.title, exact: true });
    expect(new URL((await link.getAttribute("href")) ?? "", page.url()).pathname).toBe(
      itemHref(item),
    );
  }
  await expect(
    main.getByRole("button", { name: "Use on this site: Glowyx theme" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("the first theme can be put on without a scroll, and the maker is in sight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/docs/themes/");
  const main = page.getByRole("main");
  await expect(main.getByRole("button", { name: "Use on this site: Glowyx theme" })).toBeInViewport(
    {
      ratio: 1,
    },
  );
  await expect(main.getByRole("link", { name: "Make your own" })).toBeInViewport();
});

test("a theme's picture keeps its colours where the system sets those of a page", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  const colours = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate(
        (picture) =>
          new Set(
            [...picture.querySelectorAll("*")].map(
              (part) => getComputedStyle(part).backgroundColor,
            ),
          ).size,
      );
  await page.goto("/docs/themes/");
  expect(await colours('[data-wears="theme"] [aria-hidden="true"]')).toBeGreaterThan(8);
  await page.goto("/docs/themes/theme/");
  expect(await colours('main [role="group"][aria-label="Light"]')).toBeGreaterThan(8);
});

test("a theme's page draws it in both modes, whatever the page wears", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/docs/themes/theme/");
  const ground = (name: string) =>
    page
      .getByRole("group", { name, exact: true })
      .evaluate((scene) => getComputedStyle(scene).backgroundColor);
  const before = [await ground("Light"), await ground("Dark")];
  expect(before[0]).not.toBe(before[1]);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect([await ground("Light"), await ground("Dark")]).toEqual(before);
});

test("a mode can be tried before the long list of its variables", async ({ page }) => {
  await page.goto("/docs/themes/mode-contrast/");
  const heads = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
  expect(heads).toContain("Examples");
  expect(heads.at(-1)).toBe("Its variables");
});

withClipboard(
  "a click on a variable's name copies it as CSS reads it",
  async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/themes/theme/");
    await page.getByRole("button", { name: "Copy --primary", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("var(--primary)");
  },
);

for (const path of ["/docs/themes/", ...themes.map(itemHref)]) {
  test(`${path} fits a phone and a small window with text at 200%`, async ({ page }) => {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    // In the units that grow with the text, 640 px are as wide as a phone of 320 px.
    for (const width of [640, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

/** One page of each sort that there is. */
const some = [...new Map(themes.map((item) => [themeSort(item.id), itemHref(item)])).values()];
for (const path of ["/docs/themes/", ...some]) {
  test(`${path} fits a phone, and has nothing in the way of anybody`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    // On a busy computer the script that names our sliders runs after the last file has come.
    await expect.poll(() => axeProblems(page)).toEqual([]);
  });
}

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { settingsFromCookie, themeScript } from "../../src/lib/theme-script.js";
import { themeClasses } from "../../src/lib/theme-settings.js";
import { itemPage, picture } from "./page.js";

const { open } = itemPage("theme-provider");
const styles = readFileSync(join(import.meta.dirname, "..", "..", "dist", "styles.css"), "utf8");

const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
const says = (page: Page) => page.getByRole("status");
const html = (page: Page) => page.locator("html");

/** Whether the page is dark on a picture, at a place where nothing stands. */
const looksDark = async (page: Page) =>
  Math.max(...(await picture(page, { x: 600, y: 400, width: 4, height: 4 })).at(2, 2)) < 80;

/** A page with the script in its head. Its first line of text says what a browser could paint first. */
async function openStatic(
  page: Page,
  { script = themeScript(), policy = "", nonce = "", classes = "" } = {},
) {
  const url = "http://127.0.0.1:4320/items-fixture/static";
  await page.route(url, (route) =>
    route.fulfill({
      contentType: "text/html",
      headers: policy ? { "content-security-policy": policy } : {},
      body: `<!doctype html><html lang="en" class="${classes}"><head><meta charset="utf-8"><title>Static</title><link rel="icon" href="data:,"><style>${styles}</style><style>body{margin:0;background:var(--background)}</style><script${nonce && ` nonce="${nonce}"`}>${script}</script></head><body>Text</body></html>`,
    }),
  );
  await page.goto(url);
}

test("a dark reload has no light frame, before React runs and while it takes over @engines", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await open(page, "Page");
  await press(page, "Switch");
  await press(page, "Wireframe");
  await expect(html(page)).toHaveClass("dark wireframe");

  // Every colour that is painted, from the first frame on.
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    const look = () => {
      if (document.body) seen.add(getComputedStyle(document.body).backgroundColor);
      requestAnimationFrame(look);
    };
    look();
  });
  // In the head, as in an app: on its way to a script in the body a slow machine paints a light frame.
  await open(page, "WithScript", { hydrate: "never", head: "Script" });
  expect(await looksDark(page)).toBe(true);
  await expect(says(page)).toHaveText("undefined undefined plain");
  // React comes only now: a picture can take a slow machine longer than any wait set beforehand.
  await page.addScriptTag({ url: `${page.url()}.js` });
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(says(page)).toHaveText("dark dark wireframe");
  expect(await looksDark(page)).toBe(true);
  const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
  expect(seen).toHaveLength(1);
});

test("all colours change in one frame, or as slowly as the page wants", async ({ page }) => {
  const color = () => page.locator(".box").evaluate((el) => getComputedStyle(el).backgroundColor);
  const moving = () => page.locator(".box").evaluate((el) => el.getAnimations().length);
  await open(page, "WithTransition");
  await press(page, "Switch");
  expect(await moving()).toBe(1);
  await press(page, "Reset");

  await open(page, "Page");
  const light = await color();
  await press(page, "Switch");
  expect(await moving()).toBe(0);
  expect(await color()).not.toBe(light);
  // Afterwards the page has its transitions again.
  await expect.poll(() => page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0);
});

test("another tab follows, mode and settings @engines", async ({ page, context }) => {
  await open(page, "Page");
  const other = await context.newPage();
  await open(other, "Page");
  await press(page, "Switch");
  await press(page, "Wireframe");
  await expect(says(other)).toHaveText("dark dark wireframe");
  await expect(html(other)).toHaveClass("dark wireframe");
  await press(other, "Reset");
  await expect(says(page)).toHaveText("system light plain");
});

test("follows the device while the page is open, and a phone's bar goes along", async ({
  page,
}) => {
  await open(page, "Page");
  const bar = page.locator('meta[name="theme-color"]');
  const light = await bar.getAttribute("content");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html(page)).toHaveClass("dark");
  await expect(html(page)).toHaveCSS("color-scheme", "dark");
  expect(await bar.getAttribute("content")).not.toBe(light);
});

test("a cookie gives the server the same classes", async ({ page, context }) => {
  await open(page, "WithCookie");
  await press(page, "Switch");
  await press(page, "Wireframe");
  const header = (await context.cookies()).map(({ name, value }) => `${name}=${value}`).join("; ");
  const { mode, settings } = settingsFromCookie(header, { storage: "cookie", storageKey: "look" });
  expect(mode).toBe("dark");
  expect(themeClasses({ mode: "dark", ...settings })).toBe("dark wireframe");
  await openStatic(page, { script: themeScript({ storage: "cookie", storageKey: "look" }) });
  await expect(html(page)).toHaveClass("dark wireframe");
});

test("runs under a strict policy, by its number or by its hash", async ({ page }) => {
  const script = themeScript({ defaultMode: "dark" });
  const hash = createHash("sha256").update(script).digest("base64");
  await openStatic(page, { script, policy: "script-src 'nonce-abc'", nonce: "abc" });
  await expect(html(page)).toHaveClass("dark");
  await openStatic(page, { script, policy: `script-src 'sha256-${hash}'` });
  await expect(html(page)).toHaveClass("dark");
});

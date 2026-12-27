import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import type { run } from "axe-core";
import { withBasePath } from "../src/site/base-path";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

/** What a page asks for under /fonts/, in bytes by address, and every other host it turns to. */
function watchFonts(page: Page) {
  const files = new Map<string, number>();
  const hosts = new Set<string>();
  page.on("response", async (response) => {
    const { host, pathname } = new URL(response.url());
    hosts.add(host);
    if (!pathname.endsWith(".woff2") || !pathname.includes("/fonts/")) return;
    files.set(pathname, (await response.body().catch(() => Buffer.alloc(0))).length);
  });
  return { files, hosts };
}

const line = (page: Page, name: string) =>
  page
    .locator("main li")
    .filter({ has: page.getByRole("link", { name, exact: true }) })
    .filter({ has: page.locator("[data-sample]") });
const sample = (page: Page, name: string) => line(page, name).locator("[data-sample]");
/** Whether a font's file is there for this text. */
const isLoaded = (page: Page, family: string, text: string) =>
  page.evaluate(
    ([name, words]) =>
      [...document.fonts].some((face) => face.family.includes(name) && face.status === "loaded") &&
      document.fonts.check(`16px "${name}"`, words),
    [family, text] as const,
  );
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("the gallery sets each line in its font as it comes near, from no host but ours", async ({
  page,
}) => {
  const { files, hosts } = watchFonts(page);
  await page.goto("/docs/fonts/");
  const first = await page.locator("main li a").first().textContent();
  await expect.poll(() => isLoaded(page, first ?? "", "Quay")).toBe(true);
  await expect.poll(() => files.size).toBeGreaterThan(3);
  // The network can have been idle once already, before the first line asked for its font.
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  const bytes = [...files.values()].reduce((sum, size) => sum + size, 0);
  expect(bytes).toBeLessThan(400 * 1024);
  // The fonts may stand at an address of their own.
  const ours = [page.url(), new URL(withBasePath("/fonts/"), page.url()).href];
  expect([...hosts].sort()).toEqual([...new Set(ours.map((url) => new URL(url).host))].sort());

  expect(await isLoaded(page, "Noto Sans Thai Variable", "ม")).toBe(false);
  await line(page, "Noto Sans Thai").scrollIntoViewIfNeeded();
  await expect.poll(() => isLoaded(page, "Noto Sans Thai Variable", "ม")).toBe(true);
});

test("words typed once stand in every line, in the address and on the font's own page", async ({
  page,
}) => {
  await page.goto("/docs/fonts/");
  const field = page.getByLabel("Your words");
  await field.fill("Łódź, piętro 3");
  await expect(sample(page, "Inter")).toHaveText("Łódź, piętro 3");
  await expect(line(page, "Limelight")).not.toContainText("Has no");
  await field.fill("Кава, 3 €");
  await expect(line(page, "Anton")).toContainText("Has no К а в");
  await expect(page).toHaveURL(/text=/);
  // It stays in view while the list goes by.
  await line(page, "Noto Sans Thai").scrollIntoViewIfNeeded();
  await expect(field).toBeInViewport();

  await line(page, "Inter").getByRole("link").click();
  await expect(page).toHaveURL(/\/docs\/fonts\/font-inter\/\?text=/);
  await expect(page.getByLabel("Your words")).toHaveValue("Кава, 3 €");
  await page.goBack();
  await expect(page.getByLabel("Your words")).toHaveValue("Кава, 3 €");
});

test("a line keeps its height when its font comes, and wide fonts fit their line", async ({
  page,
}) => {
  await page.goto("/docs/fonts/");
  const place = sample(page, "Unbounded");
  const height = () => place.evaluate((element) => element.getBoundingClientRect().height);
  const before = await height();
  await place.scrollIntoViewIfNeeded();
  await expect.poll(() => isLoaded(page, "Unbounded Variable", "Quay")).toBe(true);
  expect(await height()).toBe(before);
  await expect
    .poll(() => place.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBeLessThanOrEqual(1);
});

test("filters narrow the list, and the address brings them back", async ({ page }) => {
  await page.goto("/docs/fonts/?script=Greek");
  await page.getByRole("button", { name: "Mono", exact: true }).click();
  const status = page.getByRole("status").filter({ hasText: "fonts" });
  await expect(status).toHaveText(/^\d+ of \d+ fonts$/);
  await expect(line(page, "JetBrains Mono")).toBeVisible();
  await expect(line(page, "Inter")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Pairings" })).toBeHidden();
  await expect(page).toHaveURL(/class=mono/);
  await page.reload();
  await expect(status).toHaveText(/^\d+ of \d+ fonts$/);
  await page.getByLabel("Name or use").fill("no such font");
  await expect(page.getByText("No font here fits that.")).toBeVisible();
});

for (const path of [
  "/docs/fonts/",
  "/docs/fonts/font-recursive/",
  "/docs/fonts/font-noto-nastaliq-urdu/",
  "/docs/fonts/font-pairing-launch/",
]) {
  test(`${path} fits a phone, with the longest text and with text at 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${path}?text=${encodeURIComponent("Wide words ".repeat(8).trim())}`);
    await expect.poll(() => sideways(page)).toBeLessThanOrEqual(0);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await page.setViewportSize({ width: 640, height: 640 });
    await expect.poll(() => sideways(page)).toBeLessThanOrEqual(0);
    // What is typed can still be read in its field.
    const field = await page.getByLabel("Your words").boundingBox();
    expect(field?.width).toBeGreaterThan(300);
  });

  test(`${path} has nothing that axe finds, by day and by night`, async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.addScriptTag({ path: axe });
      const found = await page.evaluate(async () => {
        const { axe } = window as unknown as { axe: { run: typeof run } };
        const { violations } = await axe.run("main", {
          runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
        });
        return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
      });
      expect(found, colorScheme).toEqual([]);
    }
  });
}

test("an axis brings the file that has it, and the CSS to copy", async ({ page }) => {
  const { files } = watchFonts(page);
  await page.goto("/docs/fonts/font-fraunces/");
  await page.waitForLoadState("networkidle");
  expect([...files.keys()].some((path) => path.includes("-full-"))).toBe(false);
  await page.getByRole("slider", { name: "Softness" }).focus();
  await page.keyboard.press("End");
  await expect(page.getByText('font-variation-settings: "SOFT" 100;')).toBeVisible();
  await expect.poll(() => [...files.keys()].some((path) => path.includes("-full-"))).toBe(true);
  await page.getByRole("slider", { name: "Weight" }).focus();
  await page.keyboard.press("End");
  await expect(page.getByText("font-weight: 900; font-variation-settings")).toBeVisible();
});

test("italics are the font's own, and come when somebody asks for them", async ({ page }) => {
  const { files } = watchFonts(page);
  await page.goto("/docs/fonts/font-fraunces/");
  await page.waitForLoadState("networkidle");
  const italics = () => [...files.keys()].filter((path) => path.includes("italic"));
  expect(italics()).toEqual([]);
  await page.getByRole("button", { name: "Italic" }).click();
  await expect(page.getByText("font-style: italic;")).toBeVisible();
  await expect.poll(italics).toHaveLength(1);
  await expect(page.getByRole("slider", { name: "Softness" })).toBeDisabled();
});

test("a font's page and a pairing's say the visitor's words in every place for them", async ({
  page,
}) => {
  await page.goto("/docs/fonts/font-lato/?text=Autumn%20menu");
  await expect(page.locator("main li").filter({ hasText: "Autumn menu" })).toHaveCount(2);
  await page.goto("/docs/fonts/?text=Autumn%20menu");
  const link = page.getByRole("link", { name: "Bookish Pairing" });
  await expect(link).toHaveAttribute("href", /text=/);
  await link.click();
  await expect(page).toHaveURL(/pairing-bookish\/\?text=/);
  await expect(page.locator("main p").filter({ hasText: /^Autumn menu$/ })).toBeVisible();
  await page.getByLabel("Your words").fill("Winter menu");
  await expect(page.locator("main p").filter({ hasText: /^Winter menu$/ })).toBeVisible();
});

test("a font or a pairing is put on the whole site, stays on, and is taken off again", async ({
  page,
}) => {
  await page.goto("/docs/fonts/font-dm-sans/");
  const button = page.getByRole("button", { name: "Use on this site: DM Sans" });
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveCSS("font-family", /^"DM Sans Variable"/);
  await page.goto("/docs/fonts/font-pairing-bookish/");
  await expect(title).toHaveCSS("font-family", /^"DM Sans Variable"/);
  const pairing = page.getByRole("button", { name: "Use on this site: Bookish Pairing" });
  await pairing.click();
  await expect(title).toHaveCSS("font-family", /^"Fraunces Variable"/);
  await expect(pairing).toHaveAttribute("aria-pressed", "true");
  await pairing.click();
  await expect(title).not.toHaveCSS("font-family", /Fraunces|DM Sans/);
});

test("on a phone the menu has the way back to our fonts in sight, on whatever page it opens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/fonts/font-pairing-elegant/");
  await page.getByRole("button", { name: /^Use on this site/ }).click();
  await expect(
    page.getByText("Back to ours is in the header, or on a phone in the menu."),
  ).toBeVisible();
  // Far down in the list of the menu, which opens there.
  await page.goto("/docs/hooks/use-toggle/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.locator("[aria-current=page]")).toBeFocused();
  await expect(menu.getByText("Back to ours")).toBeInViewport({ ratio: 1 });
  await menu.getByRole("button", { name: "Back to ours" }).click();
  await expect(menu.getByRole("status")).toHaveText("The site wears the Glowyx theme again.");
  await expect(menu.getByText("Back to ours")).toBeHidden();
});

test("a font for Thai stands in Thai beside its partner for Latin letters", async ({ page }) => {
  await page.goto("/docs/fonts/font-noto-sans-thai/");
  const part = page.locator("section").filter({ has: page.locator("#goes-with") });
  await expect(part.locator("[lang=th]")).toHaveCount(2);
  await expect(part.getByText("Platform 4 has changed")).toHaveCSS("font-family", /^"Noto Sans/);
});

test("the field for words hides neither what a link leads to nor what has the focus", async ({
  page,
}) => {
  await page.goto("/docs/fonts/");
  const bar = page.locator("[data-words-bar]");
  const isClear = (place: ReturnType<typeof line>) =>
    expect
      .poll(async () => {
        const [above, box] = await Promise.all([bar.boundingBox(), place.boundingBox()]);
        return above && box ? box.y - (above.y + above.height) : -1;
      })
      .toBeGreaterThanOrEqual(0);
  await page.getByRole("link", { name: /^\d+ pairings$/ }).click();
  const heading = page.getByRole("heading", { name: "Pairings" });
  await expect(heading).toBeInViewport();
  await isClear(heading);
  // Up again with the keyboard, further than the window is high.
  await page.getByRole("link", { name: "Academic Pairing" }).focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("Shift+Tab");
  const focused = page.locator("main li").filter({ has: page.locator("a:focus") });
  await expect(focused).toBeInViewport();
  await isClear(focused);
});

test("bold sets each line in the font's own bold", async ({ page }) => {
  const { files } = watchFonts(page);
  await page.goto("/docs/fonts/?class=sans&q=poppins");
  await expect.poll(() => isLoaded(page, "Poppins", "Quay")).toBe(true);
  expect([...files.keys()].some((path) => path.includes("-700-"))).toBe(false);
  await page.getByRole("button", { name: "Bold" }).click();
  await expect(sample(page, "Poppins")).toHaveCSS("font-weight", "700");
  await expect.poll(() => [...files.keys()].some((path) => path.includes("-700-"))).toBe(true);
});

test("on a phone the font stands above what sets it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/docs/fonts/font-inter/");
  const words = await page
    .locator("main p")
    .filter({ hasText: /^Quay 7/ })
    .boundingBox();
  const field = await page.getByLabel("Your words").boundingBox();
  expect(words?.y).toBeLessThan(field?.y ?? 0);
});

test("a font with weights of its own offers those and no slider", async ({ page }) => {
  await page.goto("/docs/fonts/font-poppins/");
  const weights = page.getByRole("group", { name: "Weight" });
  await expect(weights.getByRole("button")).toHaveText(["Regular", "Medium", "Semibold", "Bold"]);
  await weights.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(page.locator("main p").filter({ hasText: /^Quay 7/ })).toHaveCSS(
    "font-weight",
    "700",
  );
  await expect(page.getByRole("slider", { name: "Weight" })).toHaveCount(0);
});

test("without script a font's page still stands in its font, with its licence", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  const { files } = watchFonts(page);
  await page.goto("/docs/fonts/font-amiri/");
  await expect.poll(() => files.size).toBeGreaterThan(0);
  await expect(page.locator("main blockquote")).toContainText("Copyright");
  await expect(page.locator("main")).toContainText("يولد جميع الناس");
  await page.goto("/docs/fonts/");
  await expect(line(page, "Inter")).toBeVisible();
  await page.close();
});

import { expect, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { openPiece } from "./page.js";

const tag = "@engines";
/** The bar with a long page of lines under it. */
async function open(page: Page, width: number, props?: Readonly<Record<string, unknown>>) {
  await page.setViewportSize({ width, height: 700 });
  await openPiece(page, { id: "site-header-floating", show: "block" }, { props });
  await page.evaluate(() => {
    const below = document.createElement("button");
    below.id = "below";
    below.style.cssText = "display:block;width:100%;height:3000px;border:0";
    document.querySelector("header")?.after(below);
  });
}
const scrollTo = (page: Page, y: number) => page.evaluate((to) => window.scrollTo(0, to), y);
const row = (page: Page) => page.locator("[data-slot=navbar-row]");
const widthOf = async (page: Page) => Math.round((await row(page).boundingBox())?.width ?? 0);
const menu = (page: Page) => page.getByRole("button", { name: "Menu" });

test("draws together as the page scrolls, and nothing in the page moves", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  expect(await widthOf(page)).toBe(960);
  const top = () =>
    page.locator("#below").evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const before = await top();
  await scrollTo(page, 300);
  await expect.poll(() => widthOf(page)).toBe(640);
  await expect(page.getByRole("link", { name: /^Tolverby\s?, Home$/ })).toBeVisible();
  expect(await top()).toBe(before);
  // Between the two lines it stays as it is, from either side.
  await scrollTo(page, 60);
  await page.waitForTimeout(400);
  expect(await widthOf(page)).toBe(640);
  await scrollTo(page, 0);
  await expect.poll(() => widthOf(page)).toBe(960);
});

test("lets presses beside it through to the page", { tag }, async ({ page }) => {
  await open(page, 1280);
  await scrollTo(page, 300);
  await expect.poll(() => widthOf(page)).toBe(640);
  const at = (x: number) =>
    page.evaluate((x) => document.elementFromPoint(x, 40)?.closest("header, button")?.tagName, x);
  expect(await at(640)).toBe("HEADER");
  expect(await at(100)).toBe("BUTTON");
  expect(await at(1180)).toBe("BUTTON");
});

test("unrolls its links on a phone over the page, and closes behind them", { tag }, async ({
  page,
  browserName,
}) => {
  await open(page, 390);
  const link = page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Docs" });
  const top = () => page.locator("#below").evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  await expect(link).toBeHidden();
  await menu(page).click();
  await expect(link).toBeVisible();
  expect(await top()).toBe(before);
  // Safari's Tab leaves links out unless people set it otherwise.
  if (browserName !== "webkit") {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Payments" })).toBeFocused();
  }
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(menu(page)).toBeFocused();
  await menu(page).click();
  await page.mouse.click(200, 600);
  await expect(link).toBeHidden();
});

test("leaves the page where it is when somebody goes into it with the keys", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  await scrollTo(page, 300);
  await expect.poll(() => widthOf(page)).toBe(640);
  await page.getByRole("link", { name: "Docs" }).focus();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(300);
});

test("lies on the first section when it is told to", async ({ page }) => {
  await open(page, 1280, { over: true });
  const box = await row(page).boundingBox();
  expect(box).toMatchObject({ x: 160, y: 12, width: 960 });
  expect(await page.locator("#below").evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  // What a link leads to still stops below it.
  const kept = await page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
  );
  expect(kept).toBeGreaterThanOrEqual(76);
});

test("stands wider rather than cutting many links, and inside the window", async ({ page }) => {
  const links = ["Payments", "Payouts", "Documentation", "Pricing", "Customers", "Company"].map(
    (label) => ({ label, href: `#${label}` }),
  );
  for (const width of [768, 1024, 1280]) {
    await open(page, width, { links });
    // Of the fonts that are on most computers, the one with the widest letters.
    await page.addStyleTag({ content: "body{font-family:Verdana,'DejaVu Sans',sans-serif}" });
    await scrollTo(page, 300);
    await page.waitForTimeout(400);
    const bar = await row(page).boundingBox();
    expect(bar?.x, `${width} px`).toBeGreaterThanOrEqual(0);
    expect((bar?.x ?? 0) + (bar?.width ?? 0), `${width} px`).toBeLessThanOrEqual(width);
    const cut = await row(page).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(cut, `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("has no glass for people who ask for less of it", async ({ page, browserName }) => {
  needs("less transparency", browserName);
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await open(page, 1280);
  const alpha = await row(page).evaluate((el) => {
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas) return 0;
    canvas.fillStyle = getComputedStyle(el).backgroundColor;
    canvas.fillRect(0, 0, 1, 1);
    return canvas.getImageData(0, 0, 1, 1).data[3];
  });
  expect(alpha).toBe(255);
});

test("keeps its button beside the logo, or in the menu where there is no room for it", {
  tag,
}, async ({ page }) => {
  for (const [width, percent, label] of [
    [320, 100, "Start for free, today and tomorrow"],
    [390, 200, "Start"],
    [320, 200, "Start"],
  ] as const) {
    const name = `${width} px, text at ${percent}%`;
    await open(page, width, { action: { label, href: "#start" } });
    await page.addStyleTag({ content: `html{font-size:${percent}%}` });
    const boxOf = async (part: string) => {
      const box = await page.locator(part).boundingBox();
      if (!box) throw new Error(`${part} isn't drawn`);
      return { start: box.x, end: box.x + box.width };
    };
    const bar = await boxOf("[data-slot=navbar-row]");
    const logo = await boxOf("[data-slot=navbar-brand] svg");
    expect((await boxOf("[data-slot=navbar-actions] button")).end, name).toBeLessThan(bar.end);
    const start = page.locator("[data-slot=navbar-actions] a");
    if (await start.isVisible()) {
      expect((await start.boundingBox())?.x, name).toBeGreaterThan(logo.end);
    } else {
      await menu(page).click();
      await expect(page.getByRole("link", { name: label }), name).toBeVisible();
    }
  }
});

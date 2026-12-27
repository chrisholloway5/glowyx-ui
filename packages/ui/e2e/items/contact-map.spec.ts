import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "contact-map", show: "block" };
const service = { src: "https://maps.example/embed?place=26+Tern+Street" };

const pin = (page: Page) => page.getByRole("button", { name: /Wexcombe Joinery/ });
const way = (page: Page) => page.getByRole("link", { name: "Show the way" });
const hours = (page: Page) => page.getByRole("table", { name: "Opening hours" });

async function box(of: ReturnType<Page["locator"]>) {
  const found = await of.boundingBox();
  if (!found) throw new Error("nothing there");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

test("asks nobody for anything, and has the address in its way there", { tag }, async ({
  page,
}) => {
  const asked: string[] = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { onForeign: (url) => asked.push(url) });
  await pin(page).click();
  await expect(page.getByText("Here we are")).toBeVisible();
  expect(asked).toEqual([]);
  const href = decodeURIComponent((await way(page).getAttribute("href")) ?? "");
  expect(href).toContain("26 Tern Street");
  expect(href).toContain("ZZ4 7TN");
  await expect(page.getByRole("link", { name: "Call +44 1632 960 172" })).toHaveAttribute(
    "href",
    "tel:+441632960172",
  );
});

for (const dir of [undefined, "rtl"] as const) {
  test(`the pin is never under the card${dir ? ", from right to left either" : ""}`, {
    tag,
  }, async ({ page }) => {
    await openPiece(page, show, dir && { dir });
    for (const width of [320, 390, 600, 700, 768, 900, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const door = await box(pin(page));
      // The press goes to the pin itself: nothing lies over it, and the frame doesn't cut it.
      await pin(page).click({ timeout: 5000 });
      await page.keyboard.press("Escape");
      const map = await box(page.locator(".isolate", { has: pin(page) }).last());
      expect(door.x, `${width}`).toBeGreaterThan(map.x);
      expect(door.right, `${width}`).toBeLessThan(map.right);
      expect(door.y, `${width}`).toBeGreaterThan(map.y);
      expect(door.bottom, `${width}`).toBeLessThan(map.bottom);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide, `${width}`).toBe(width);
    }
  });
}

for (const dir of [undefined, "rtl"] as const) {
  test(`cuts no name on the map in two${dir ? ", from right to left either" : ""}`, {
    tag,
  }, async ({ page }) => {
    await openPiece(page, show, dir && { dir });
    // As wide as the font that many a Linux has: a fifth wider than ours.
    await page.addStyleTag({
      content: 'body, body * { font-family: Verdana, "DejaVu Sans", sans-serif !important }',
    });
    for (const width of [
      320, 345, 360, 390, 412, 430, 480, 540, 640, 700, 768, 900, 1024, 1280, 1920,
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const whole = await page.evaluate(() => {
        const names = [...document.querySelectorAll("svg text")];
        const frame = names[0]?.closest(".overflow-hidden")?.getBoundingClientRect();
        // The card that lies on the map. On a phone its box is gone.
        const card = document.querySelector("table")?.parentElement?.parentElement;
        const under = card?.getBoundingClientRect();
        if (!frame || !under) throw new Error("no map");
        const meets = (one: DOMRect, other: DOMRect) =>
          one.right > other.left + 1 &&
          one.left < other.right - 1 &&
          one.bottom > other.top + 1 &&
          one.top < other.bottom - 1;
        const seen = names.flatMap((name) => {
          const box = name.getBoundingClientRect();
          const isPast =
            box.left < frame.left - 1 ||
            box.right > frame.right + 1 ||
            box.top < frame.top - 1 ||
            box.bottom > frame.bottom + 1;
          return Number.parseFloat(getComputedStyle(name).fontSize) > 0 && meets(box, frame)
            ? [{ name: name.textContent, isCut: isPast || meets(box, under) }]
            : [];
        });
        return {
          cut: seen.filter(({ isCut }) => isCut).map(({ name }) => name),
          names: seen.map(({ name }) => name),
        };
      });
      expect(whole.cut, `${width}`).toEqual([]);
      expect(whole.names, `${width}`).toContain("Tern Street");
    }
  });
}

test("on a phone the two buttons come first, then the map, then the hours", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await openPiece(page, show);
  await expect(way(page)).toBeInViewport({ ratio: 1 });
  const [buttons, map, table] = [
    await box(way(page)),
    await box(pin(page)),
    await box(hours(page)),
  ];
  expect(buttons.bottom).toBeLessThan(map.y);
  expect(map.bottom).toBeLessThan(table.y);
  expect(buttons.height).toBeGreaterThanOrEqual(44);
});

test.describe(() => {
  test.use({ timezoneId: "Asia/Tokyo" });
  test("says by the clock of the place whether it is open", { tag }, async ({ page }) => {
    await openPiece(page, show);
    // And says to a reader in Tokyo whose clock is meant.
    await expect(page.getByText("Open, closes at 19:00 (local time)")).toBeVisible();
    await openPiece(page, show, { props: { at: "2027-03-11T19:30:00Z" } });
    await expect(page.getByText(/^Closed, opens tomorrow at 08:00/)).toBeVisible();
  });
});

test("the map of a service hears of nobody before the press", { tag }, async ({ page }) => {
  const asked: string[] = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show, { props: { service }, onForeign: (url) => asked.push(url) });
  const load = page.getByRole("button", { name: "Load the map: Wexcombe Joinery" });
  await expect(load).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(asked).toEqual([]);
  const [card, map] = [await box(hours(page)), await box(load)];
  expect(card.right).toBeLessThanOrEqual(map.x);
  await load.click();
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect.poll(() => asked.some((url) => url.startsWith("https://maps.example/"))).toBe(true);
});

test("has all of it without scripts", { tag }, async ({ browser, page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByRole("link", { name: "Show the way" })).toBeVisible();
  await expect(
    plain
      .getByRole("img", { name: /^Map\./ })
      .or(pin(plain))
      .first(),
  ).toBeVisible();
  await expect(hours(plain)).toBeVisible();
  await plain.context().close();
});

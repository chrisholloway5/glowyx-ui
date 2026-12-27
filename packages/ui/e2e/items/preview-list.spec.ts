import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("preview-list");
testEffectPage("preview-list", open, { scene: "Plain" });

/** Where the frame is, and whether it shows. */
const look = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector("[data-preview-list-frame] [data-preview-list-box]");
    if (!box) throw new Error("no frame");
    const { left, right, top, bottom } = box.getBoundingClientRect();
    const { opacity, visibility } = getComputedStyle(box);
    const at = document.querySelector("[data-preview-list-frame] [data-at=active] [data-picture]");
    return {
      left,
      right,
      top,
      bottom,
      middle: (top + bottom) / 2,
      shows: visibility === "visible" && Number(opacity) === 1,
      gone: visibility === "hidden",
      picture: at?.getAttribute("data-picture"),
      over: document.documentElement.scrollWidth - innerWidth,
    };
  });
const row = (page: Page, at: number) => page.getByRole("link", { name: `Work ${at} ` });
const middleOf = async (page: Page, at: number) => {
  const box = await row(page, at).boundingBox();
  if (!box) throw new Error(`no row ${at}`);
  return { ...box, middle: box.y + box.height / 2 };
};
const gapTo = (x: number, { left, right }: { left: number; right: number }) =>
  Math.round(Math.max(left - x, x - right));
/** Until the frame has come to rest beside the pointer, 20 px from it and level with it. */
const settled = async (page: Page, x: number, y: number) => {
  await expect
    .poll(async () => {
      const at = await look(page);
      return { shows: at.shows, gap: gapTo(x, at), off: Math.round(at.middle - y) };
    })
    .toEqual({ shows: true, gap: 20, off: 0 });
  return look(page);
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`stands beside the pointer, and turns over where the window ends, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, "Plain", { dir });
    const { middle } = await middleOf(page, 3);
    await page.mouse.move(500, middle);
    const first = await settled(page, 500, middle);
    expect(first.picture).toBe("3");
    expect(first.left > 500).toBe(dir === "ltr");
    // 280 and two gaps don't fit there any more.
    const edge = dir === "ltr" ? 900 : 100;
    await page.mouse.move(edge, middle, { steps: 5 });
    await expect.poll(async () => (await look(page)).left > edge).toBe(dir === "rtl");
    const second = await settled(page, edge, middle);
    expect(second.left > edge).toBe(dir === "rtl");
    expect(second.over).toBe(0);
  });
}

test("lets a press through to the row, which is a link over its whole width", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Plain");
  const { x, width, middle } = await middleOf(page, 2);
  await page.mouse.move(x + 200, middle);
  const { left } = await settled(page, x + 200, middle);
  // At a place that the frame covers.
  expect(left).toBeLessThan(x + 300);
  await page.mouse.click(x + 300, middle);
  await expect(page.locator("output")).toHaveText("2");
  await page.mouse.click(x + width - 3, middle);
  expect(new URL(page.url()).hash).toBe("#row-2");
});

test("goes when the list is scrolled away from under a pointer that lies still", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Plain");
  const { middle } = await middleOf(page, 1);
  await page.mouse.move(400, middle);
  await settled(page, 400, middle);
  await page.evaluate(() => scrollTo(0, 900));
  await expect.poll(async () => (await look(page)).gone).toBe(true);
});

test("never covers its row when the focus is there before its frame", { tag: "@engines" }, async ({
  page,
}) => {
  // The browser says late that the list is near, as it does while a page is still busy.
  await page.addInitScript(() => {
    const Real = IntersectionObserver;
    window.IntersectionObserver = class extends Real {
      constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super((...all) => setTimeout(() => tell(...all), 800), options);
      }
    };
  });
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page, "Plain");
  await page.keyboard.press("Tab");
  await row(page, 4).focus();
  await expect.poll(async () => (await look(page)).right).toBeGreaterThan(0);
  const box = await row(page, 4).boundingBox();
  const { top, bottom } = await look(page);
  if (!box) throw new Error("no row");
  expect(top >= box.y + box.height || bottom <= box.y, `${top} to ${bottom}`).toBe(true);
});

test("for the keyboard it stands under the row, or above it, and never over its words", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 560 });
  await open(page, "Plain");
  // Safari's Tab passes links by, so a script goes from row to row. After a key its focus is a visible one.
  await page.keyboard.press("Tab");
  for (let at = 0; at < 7; at++) {
    await row(page, at).focus();
    await expect.poll(async () => (await look(page)).picture).toBe(`${at}`);
    await expect.poll(async () => (await look(page)).shows).toBe(true);
    const box = await row(page, at).boundingBox();
    const frame = await look(page);
    if (!box) throw new Error("no row");
    expect(frame.right).toBeCloseTo(box.x + box.width, 0);
    expect(frame.top >= box.y + box.height || frame.bottom <= box.y, `row ${at}`).toBe(true);
    expect(frame.top).toBeGreaterThanOrEqual(0);
    expect(frame.bottom).toBeLessThanOrEqual(560);
  }
  // It goes along with its row, and away with it.
  const before = await row(page, 6).boundingBox();
  await page.evaluate(() => scrollBy(0, 100));
  await expect.poll(async () => (await row(page, 6).boundingBox())?.y).not.toBe(before?.y);
  const box = await row(page, 6).boundingBox();
  await expect
    .poll(async () => {
      const { top, bottom } = await look(page);
      return Math.min(
        Math.abs(top - (box?.y ?? 0) - (box?.height ?? 0)),
        Math.abs(bottom - (box?.y ?? 0)),
      );
    })
    .toBeLessThan(10);
  await page.evaluate(() => scrollTo(0, 1200));
  await expect.poll(async () => (await look(page)).gone).toBe(true);
});

test("is not cut off by a box around the list, nor moved by it", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Boxed");
  const { middle } = await middleOf(page, 0);
  await page.mouse.move(400, middle);
  await expect.poll(async () => (await look(page)).shows).toBe(true);
  const { left, top, bottom } = await look(page);
  expect(left).toBeCloseTo(420, 0);
  // The box begins under the frame's upper edge.
  expect(top).toBeLessThan(20);
  const cut = await page.evaluate(
    () => !document.querySelector("[data-preview-list-frame]")?.matches(":popover-open"),
  );
  expect(cut).toBe(false);
  expect(bottom - top).toBeCloseTo(210, 0);
});

test("a row whose picture isn't there yet covers the last row's", async ({ page }) => {
  await page.route("**/never.png", () => {});
  await page.setViewportSize({ width: 1000, height: 500 });
  await open(page, "Slow");
  await page.getByRole("link", { name: "There" }).hover();
  await expect.poll(async () => (await look(page)).picture).toBe("0");
  await page.getByRole("link", { name: "Slow" }).hover();
  await expect.poll(async () => (await look(page)).picture).toBe(undefined);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const old = document.querySelector("[data-at=before]") as Element;
        const box = old.parentElement as Element;
        const active = box.querySelector("[data-at=active]") as Element;
        return {
          out: old.getBoundingClientRect().bottom <= box.getBoundingClientRect().top + 2,
          seen: getComputedStyle(old).visibility,
          bare: getComputedStyle(active).backgroundColor === "rgba(0, 0, 0, 0)",
        };
      }),
    )
    .toEqual({ out: true, seen: "hidden", bare: false });
});

test("beside the list it looks the same before and after the script, and stays in the window", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  const read = () =>
    page.evaluate(() => {
      const box = (el: Element | null) => JSON.stringify(el?.getBoundingClientRect());
      return {
        row: box(document.querySelector("[data-preview-list-row]")),
        picture: box(document.querySelector("[data-preview-list-side] [data-picture]")),
        height: document.documentElement.scrollHeight,
      };
    });
  await open(page, "Side", { hydrate: "never" });
  const before = await read();
  await open(page, "Side");
  expect(await read()).toEqual(before);
  const top = () =>
    page.evaluate(
      () =>
        document
          .querySelector("[data-preview-list-stand] [data-preview-list-box]")
          ?.getBoundingClientRect().top,
    );
  await page.evaluate(() => scrollTo(0, 200));
  // In the middle: (600 - 210) / 2.
  await expect.poll(top).toBeCloseTo(195, 0);
  await page.evaluate(() => scrollTo(0, 300));
  await expect.poll(top).toBeCloseTo(195, 0);
});

test("a row that opens leaves the pointer on it, and the list as high as it was", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Row");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const whole = await height();
  const first = await middleOf(page, 1);
  await page.mouse.move(300, first.y + 4);
  for (const wait of [80, 120, 200, 300]) {
    await page.waitForTimeout(wait);
    expect(Math.abs((await height()) - whole)).toBeLessThanOrEqual(1);
    await expect(page.locator("[data-active]")).toHaveText(/^Work 1/);
  }
  const { y, height: tall } = await middleOf(page, 1);
  expect(first.y + 4).toBeGreaterThan(y);
  expect(first.y + 4).toBeLessThan(y + tall);
});

test("a narrow list has a small picture in each row, and no frame", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 700 });
  await open(page, "Side");
  const thumbs = page.locator("[data-preview-list-thumb]");
  await expect(thumbs.first()).toBeVisible();
  await expect(page.locator("[data-preview-list-box]").first()).toBeHidden();
  const { x, width } = await middleOf(page, 0);
  expect({ x, width }).toEqual({ x: 40, width: 520 });
  expect(await page.locator("[data-picture]").count()).toBe(16);
  // Turned round, it gets its frame, and the small ones go.
  await page.setViewportSize({ width: 1000, height: 700 });
  await expect(page.locator("[data-preview-list-box]").first()).toBeVisible();
  await expect(page.locator("[data-preview-list-thumb] [data-picture]")).toHaveCount(0);
});

test("on a touch screen every list has the small pictures", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 1000, height: 700 },
  });
  const page = await context.newPage();
  await open(page, "Plain");
  await expect(page.locator("[data-preview-list-thumb]").first()).toBeVisible();
  await context.close();
});

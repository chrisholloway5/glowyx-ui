import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/log-viewer.fixture");
const everywhere = { tag: "@engines" };

const box = (page: Page) => page.getByRole("region", { name: "Server" });
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 6; frame += 1) {
      await new Promise((done) => requestAnimationFrame(done));
      await new Promise((done) => setTimeout(done));
    }
  });
/** How far the box is from its end. */
const rest = (page: Page) =>
  box(page).evaluate((element) =>
    Math.round(element.scrollHeight - element.clientHeight - element.scrollTop),
  );
/** The first line in view, and where it stands in the box. */
const top = (page: Page) =>
  box(page).evaluate((element) => {
    const from = element.getBoundingClientRect().top;
    const row = [...element.querySelectorAll("[data-slot=log-viewer-line]")].find(
      (one) => one.getBoundingClientRect().bottom > from + 2,
    );
    return {
      text: row?.querySelector("[data-slot=log-viewer-text]")?.textContent,
      at: Math.round((row?.getBoundingClientRect().top ?? 0) - from),
    };
  });

test(
  "follows the end, lets go on scrolling up and End starts again",
  everywhere,
  async ({ page }) => {
    await open(page);
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
    await page.getByRole("button", { name: "Add ten" }).click();
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
    await box(page).focus();
    await page.keyboard.press("ArrowUp");
    await settled(page);
    await page.getByRole("button", { name: "Add ten" }).click();
    await settled(page);
    expect(await rest(page)).toBeGreaterThan(8);
    await expect(page.getByRole("button", { name: "10 new lines" })).toBeVisible();
    await box(page).focus();
    await page.keyboard.press("End");
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
  },
);

test("lets go by the wheel too", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await box(page).hover();
  await page.mouse.wheel(0, -200);
  await expect(page.getByRole("button", { name: "Follow" })).toBeVisible();
});

test("keeps the lines in view when older ones are dropped", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await box(page).focus();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press("PageUp");
  // Some engines glide there, and the lines are compared only once they stand still.
  await box(page).evaluate(async (element) => {
    let last = -1;
    for (let still = 0; still < 10; still = element.scrollTop === last ? still + 1 : 0) {
      last = element.scrollTop;
      await new Promise((done) => requestAnimationFrame(done));
    }
  });
  await settled(page);
  const before = await top(page);
  await page.getByRole("button", { name: "Drop and add" }).click();
  await settled(page);
  expect(await top(page)).toEqual(before);
});

test("goes to a hit that was never drawn", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await page.getByRole("searchbox", { name: "Search the log" }).fill("line 453");
  await page.keyboard.press("Enter");
  await settled(page);
  await expect(box(page).locator("mark[data-current]")).toBeInViewport();
});

test("stays within 320 px, long lines scroll in the box", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test.describe("a live log", () => {
  /** A log with so many lines, at its end. */
  async function live(page: Page, count: number, dir: "ltr" | "rtl" = "ltr") {
    await open(page, { dir });
    await page.getByRole("button", { name: "Live log" }).click();
    await page.waitForFunction(() => "add" in window);
    await page.evaluate((to) => window.add(0, to), count);
    await expect(line(page, count - 1)).toBeVisible();
    await settled(page);
  }
  const line = (page: Page, n: number) =>
    box(page)
      .locator("[data-slot=log-viewer-text]")
      .filter({ hasText: new RegExp(`^line ${n}(?: |$)`) });
  /** Ten more lines, five times. */
  async function more(page: Page, from: number) {
    for (let at = from; at < from + 50; at += 10) {
      await page.evaluate((at) => window.add(at, at + 10), at);
      await settled(page);
    }
  }
  /** Marks from the beginning of one line to the end of another. */
  const mark = (page: Page, from: number, to: number) =>
    box(page).evaluate(
      (element, ends) => {
        const [start, end] = ends.map(
          (text) =>
            [...element.querySelectorAll("[data-slot=log-viewer-text]")].find((one) =>
              one.textContent?.startsWith(text),
            ) as Element,
        );
        getSelection()?.setBaseAndExtent(start as Element, 0, end as Element, 1);
      },
      [`line ${from}`, `line ${to}`],
    );
  /** What the page puts on the clipboard, or what is marked where the browser does it by itself. */
  const copied = (page: Page) =>
    page.evaluate(() => {
      let text = "";
      const listen = (event: ClipboardEvent) => {
        text = event.clipboardData?.getData("text/plain") || String(getSelection());
      };
      document.addEventListener("copy", listen);
      document.execCommand("copy");
      document.removeEventListener("copy", listen);
      return text;
    });
  async function search(page: Page, text: string) {
    await page.getByRole("searchbox", { name: "Search the log" }).fill(text);
    await page.keyboard.press("Enter");
    await settled(page);
  }
  const hit = (page: Page) => box(page).locator("mark[data-current]");

  // Below the limit of 1,000 lines, where all are drawn or not, and at it, where each new line drops an old one.
  for (const count of [200, 900, 1200]) {
    test(`holds marked text still among ${count} lines`, everywhere, async ({ page }) => {
      await live(page, count);
      await mark(page, count - 5, count - 3);
      await settled(page);
      const before = await line(page, count - 4).boundingBox();
      await more(page, count);
      expect((await line(page, count - 4).boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0);
      expect(await copied(page)).toContain(`INFO line ${count - 4}`);
      await page.getByRole("button", { name: "50 new lines" }).click();
      await settled(page);
      expect(await rest(page)).toBeLessThanOrEqual(8);
      await more(page, count + 50);
      expect(await rest(page)).toBeLessThanOrEqual(8);
    });
  }

  test("copies the lines between a press and one with Shift", everywhere, async ({ page }) => {
    await live(page, 900);
    await box(page).evaluate((element) => {
      element.scrollTop = 0;
    });
    await settled(page);
    await line(page, 2).click({ position: { x: 1, y: 8 } });
    // The browser tells of the mark a moment later. Nobody scrolls that fast.
    await settled(page);
    await box(page).evaluate((element) => {
      element.scrollTop = 12_000;
    });
    await settled(page);
    const view = await box(page).boundingBox();
    await page.keyboard.down("Shift");
    await page.mouse.click((view?.x ?? 0) + 150, (view?.y ?? 0) + 150);
    await page.keyboard.up("Shift");
    const lines = (await copied(page)).split("\n");
    expect(lines[0]).toBe("line 2");
    expect(lines.length).toBeGreaterThan(400);
    expect(lines[300]).toMatch(/^INFO line 302(?: |$)/);
  });

  test("Ctrl and A marks the log alone", everywhere, async ({ page }) => {
    await live(page, 900);
    await box(page).focus();
    await page.keyboard.press("ControlOrMeta+a");
    await settled(page);
    expect((await copied(page)).split("\n")).toHaveLength(900);
  });

  test("shows a hit far along a line, and one deep in a trace", everywhere, async ({ page }) => {
    await live(page, 30);
    const trace = Array.from({ length: 300 }, (_, n) => ` at frame ${n}.`).join("\n");
    await page.evaluate(
      (lines) => window.push(lines),
      [`INFO ${"x".repeat(1500)} needle`, `ERROR it broke\n${trace}`],
    );
    await settled(page);
    await search(page, "needle");
    await expect(hit(page)).toBeInViewport();
    await search(page, "frame 250.");
    await expect(hit(page)).toBeInViewport();
  });

  test("stays at a hit near the end while lines come", everywhere, async ({ page }) => {
    await live(page, 900);
    await box(page).evaluate((element) => {
      element.scrollTop = 0;
    });
    await settled(page);
    await search(page, "line 898");
    await more(page, 900);
    await expect(hit(page)).toBeInViewport();
  });

  test("shows what is opened at the end, and keeps it there", everywhere, async ({ page }) => {
    await live(page, 900);
    await page.evaluate(() => window.push(["ERROR it broke\n at one\n at two\n at three"]));
    await settled(page);
    await page.getByRole("button", { name: "Show 3 more lines" }).click();
    await settled(page);
    await more(page, 900);
    await expect(page.getByRole("button", { name: "Show less" })).toBeInViewport({ ratio: 1 });
    const bottom = (await box(page).boundingBox())?.y ?? 0;
    const trace = await page.getByText("at three").boundingBox();
    expect((trace?.y ?? 0) + (trace?.height ?? 0)).toBeLessThanOrEqual(bottom + 300);
  });

  test("has the button of a long line in view, also right to left", async ({ page }) => {
    await live(page, 5, "rtl");
    await page.evaluate(() => window.push([`INFO ${"x".repeat(5000)}`]));
    await settled(page);
    await expect(page.getByRole("button", { name: /^Show all/ })).toBeInViewport({ ratio: 1 });
    // The lines begin below each other, at the left, and a long one shows its beginning.
    const lefts = await box(page).evaluate((element) =>
      [...element.querySelectorAll("[data-slot=log-viewer-level]")].map((one) =>
        Math.round(one.getBoundingClientRect().left - element.getBoundingClientRect().left),
      ),
    );
    expect(new Set(lefts).size).toBe(1);
    expect(lefts[0]).toBeLessThan(20);
  });
});

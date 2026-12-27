import { expect, type Page, test } from "@playwright/test";
import { fingersOn } from "./fingers.js";
import { itemPage } from "./page.js";

const { open } = itemPage("wheel-picker");

const column = (page: Page, name: string) => page.getByRole("listbox", { name });
const told = (page: Page) => page.locator("output");
/** What stands in the middle of a column by its place on the page. */
const inTheMiddle = (page: Page, name: string) =>
  column(page, name).evaluate((box) => {
    const { top, height } = box.getBoundingClientRect();
    return [...box.querySelectorAll("[role=option]")].find((row) => {
      const at = row.getBoundingClientRect();
      return Math.abs(at.top + at.height / 2 - top - height / 2) < 1;
    })?.textContent;
  });

test("the mouse wheel rolls it to a row, and tells once", { tag: "@engines" }, async ({ page }) => {
  await open(page, "OnAPage");
  await column(page, "Letter").hover();
  await page.mouse.wheel(0, 80);
  await expect(told(page)).toHaveText(/^[B-D]$/);
  expect(await inTheMiddle(page, "Letter")).toBe(await told(page).textContent());
});

test("the page stays where it is when the wheel is at its end", async ({ page, browserName }) => {
  test.skip(
    browserName === "webkit",
    "the page scrolls under the wheel that Playwright turns there",
  );
  await open(page, "OnAPage");
  await column(page, "Letter").hover();
  for (let i = 0; i < 4; i += 1) await page.mouse.wheel(0, 600);
  await expect(told(page)).toHaveText("H");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("the keys and a press roll it, and quick keys tell once", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "OnAPage");
  await column(page, "Letter").focus();
  // All in one go. A roll takes Safari 50 ms, and Playwright's own keys can come further apart than that.
  await column(page, "Letter").evaluate((box) => {
    const press = { key: "ArrowDown", bubbles: true, cancelable: true };
    for (let i = 0; i < 4; i += 1) box.dispatchEvent(new KeyboardEvent("keydown", press));
  });
  await expect(told(page)).toHaveText("E");
  expect(await inTheMiddle(page, "Letter")).toBe("E");
  await column(page, "Letter").getByText("G").click();
  await expect(told(page)).toHaveText("E G");
  expect(await inTheMiddle(page, "Letter")).toBe("G");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a key back before the wheel has moved leaves it on its row, and tells nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "OnAPage");
  const letters = column(page, "Letter");
  await letters.focus();
  // A roll that has only been sent off: Firefox may be on its way already and still say the old place.
  for (const wait of [0, 0, 5, 10, 15]) {
    await letters.evaluate(async (box, wait) => {
      const press = (key: string) =>
        box.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      press("ArrowDown");
      if (wait) await new Promise((done) => setTimeout(done, wait));
      press("ArrowUp");
    }, wait);
    await page.waitForTimeout(700);
    expect(await inTheMiddle(page, "Letter")).toBe("A");
    await expect(told(page)).toBeEmpty();
  }
});

test("goes round, and stands in the middle copy again at rest", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "OnAPage");
  const round = column(page, "Round");
  const start = await round.evaluate((box) => box.scrollTop);
  await round.focus();
  await page.keyboard.press("ArrowDown");
  await expect(told(page)).toHaveText("A");
  expect(await inTheMiddle(page, "Round")).toBe("A");
  await expect.poll(() => round.evaluate((box) => box.scrollTop)).toBe(start - 7 * 36);
});

test("a held key rolls it on for as long as it is held", { tag: "@engines" }, async ({ page }) => {
  await open(page, "OnAPage");
  const letters = column(page, "Letter");
  const hold = (name: string, times: number) =>
    column(page, name).evaluate(async (box, times) => {
      const places: number[] = [];
      for (let i = 0; i < times; i += 1) {
        const press = { key: "ArrowDown", bubbles: true, cancelable: true, repeat: i > 0 };
        box.dispatchEvent(new KeyboardEvent("keydown", press));
        await new Promise((done) => setTimeout(done, 30));
        places.push(box.scrollTop / 36);
      }
      return places;
    }, times);
  await letters.focus();
  // The seventh press asks for the last letter, and the wheel is a row behind it at most.
  expect((await hold("Letter", 7))[6]).toBeGreaterThanOrEqual(5.9);
  await expect(told(page)).toHaveText("H");
  expect(await inTheMiddle(page, "Letter")).toBe("H");
  // Nothing comes after it, and the wheel stays.
  for (const place of await hold("Letter", 4)) expect(place).toBeCloseTo(7, 1);

  // One that goes round has no end: from H a hundred on is D.
  await column(page, "Round").focus();
  await hold("Round", 100);
  // On a slow machine the presses come further apart than a row takes, and then it tells of some on its way.
  await expect(told(page)).toHaveText(/^H .*\bD$/);
  await expect.poll(() => inTheMiddle(page, "Round")).toBe("D");
});

test("the 31st rolls back to the 28th", async ({ page }) => {
  await open(page, "OnAPage");
  await column(page, "month").focus();
  await page.keyboard.press("f");
  await expect(told(page)).toHaveText("2026-02-28");
  await expect.poll(() => inTheMiddle(page, "day")).toBe("28");
  // The roll that followed told nothing of its own.
  await page.waitForTimeout(300);
  await expect(told(page)).toHaveText("2026-02-28");
});

test("a roll stops under a finger, and tells nothing before it is lifted", async ({ page }) => {
  await open(page, "OnAPage");
  const glass = await fingersOn(page);
  const box = await column(page, "Letter").boundingBox();
  if (!box) throw new Error("no column");
  const x = box.x + box.width / 2;
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    glass(type, y === undefined ? [] : [{ x, y }]);
  const y = box.y + 120;
  await touch("touchStart", y);
  for (let by = 10; by <= 90; by += 10) await touch("touchMove", y - by);
  await page.waitForTimeout(400);
  await expect(told(page)).toHaveText("");
  await touch("touchEnd");
  await expect(told(page)).toHaveText(/^[CD]$/);
  expect(await inTheMiddle(page, "Letter")).toBe(await told(page).textContent());
});

test("a finger on a wheel at its end doesn't pull the drawer around it", async ({ page }) => {
  await open(page, "InADrawer");
  const drawer = page.getByRole("dialog");
  const top = () => drawer.evaluate((panel) => Math.round(panel.getBoundingClientRect().top));
  // It has come in.
  await expect
    .poll(() => drawer.evaluate((panel) => panel.getAnimations({ subtree: true }).length))
    .toBe(0);
  const start = await top();
  const box = await column(page, "Letter").boundingBox();
  if (!box) throw new Error("no column");
  const glass = await fingersOn(page);
  const x = box.x + box.width / 2;
  for (let by = 0; by <= 80; by += 10) {
    await glass(by === 0 ? "touchStart" : "touchMove", [{ x, y: box.y + 60 + by }]);
  }
  expect(await top()).toBe(start);
  await glass("touchEnd", []);
  await expect(drawer).toBeVisible();
});

test("stands where the server drew it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "FromAServer", { hydrate: "never" });
  const names = ["hour", "minute"];
  const drawn = await Promise.all(names.map((name) => inTheMiddle(page, name)));
  expect(drawn).toEqual(["17", "42"]);
  await open(page, "FromAServer");
  expect(await Promise.all(names.map((name) => inTheMiddle(page, name)))).toEqual(["17", "42"]);
});

test("finds its place when it is shown later", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Hidden");
  await page.getByRole("button", { name: "Open" }).click();
  await expect.poll(() => inTheMiddle(page, "minute")).toBe("42");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a key jumps to the row at once", async ({ page }) => {
    await open(page, "OnAPage");
    await column(page, "Letter").focus();
    // In one go, so that nothing could scroll between the two.
    const scrollTop = await page.evaluate(() => {
      const box = document.activeElement as HTMLElement;
      box.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      return box.scrollTop;
    });
    expect(scrollTop).toBe(7 * 36);
    await expect(told(page)).toHaveText("H");
  });
});

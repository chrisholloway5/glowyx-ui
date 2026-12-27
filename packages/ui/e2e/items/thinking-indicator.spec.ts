import { expect, type Locator, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("thinking-indicator");

const indicator = (page: Page) => page.locator("[data-slot=thinking-indicator]");
const part = (scope: Page | Locator, name: string) =>
  scope.locator(`[data-slot=thinking-indicator-${name}]`);
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return { ...box, right: box.x + box.width };
}
/** What moves on the page right now, by the names of its keyframes. */
const moving = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running")
      .map((animation) => (animation instanceof CSSAnimation ? animation.animationName : "other")),
  );

test("its line is as high while it waits, while it shows and when the answer takes its place @engines", async ({
  page,
}) => {
  await open(page, "Room");
  await expect(part(page.getByTestId("waits"), "room")).toBeHidden();
  await expect(part(page.getByTestId("shows"), "room")).toBeVisible();
  const { height } = await boxOf(page.getByTestId("text"));
  for (const name of ["waits", "shows", "stops", "dots"]) {
    expect((await boxOf(page.getByTestId(name))).height, name).toBeCloseTo(height, 1);
  }
});

test("a label that is too long is cut, and the time and Stop stay in the line @engines", async ({
  page,
}) => {
  await open(page, "Narrow");
  const rows = await indicator(page).all();
  expect(rows).toHaveLength(5);
  for (const row of rows) {
    const box = await boxOf(row);
    expect(box.width).toBeLessThanOrEqual(220);
    const words = await part(row, "words").evaluate((element) => ({
      isCut: element.scrollWidth > element.clientWidth,
      lines: Math.round(element.getBoundingClientRect().height / 20),
      overflow: getComputedStyle(element).textOverflow,
    }));
    expect(words).toEqual({ isCut: true, lines: 1, overflow: "ellipsis" });
    await expect(part(row, "label")).toHaveAttribute("title", /^Comparing .* covers$/);
  }
  for (const row of rows.slice(0, 4)) {
    const { right } = await boxOf(row);
    const label = await boxOf(part(row, "label"));
    const time = await boxOf(part(row, "time"));
    const stop = await boxOf(row.getByRole("button", { name: "Stop" }));
    expect(label.width).toBeGreaterThan(40);
    expect(time.x).toBeGreaterThanOrEqual(label.right);
    expect(stop.x).toBeGreaterThanOrEqual(time.right);
    expect(stop.right).toBeLessThanOrEqual(right + 0.5);
    expect(stop.height).toBeGreaterThanOrEqual(24);
    expect((await boxOf(part(row, "detail"))).right).toBeLessThanOrEqual(right + 0.5);
  }
});

test("a new label fades in where the old one fades out @engines", async ({ page }) => {
  await open(page, "Changes");
  const first = indicator(page).first();
  await expect(part(first, "words")).toHaveText("Reading page 1");
  // More than the time for which one label is kept.
  await page.waitForTimeout(700);
  const places = await page.evaluate(async () => {
    (document.querySelector("button") as HTMLButtonElement).click();
    // React has drawn by then, and no timer of the label has run out.
    await new Promise((resolve) => setTimeout(resolve));
    const at = (name: string) => {
      const box = document
        .querySelector(`[data-slot=thinking-indicator-${name}]`)
        ?.getBoundingClientRect();
      return box && [Math.round(box.x), Math.round(box.y)];
    };
    return { before: at("before"), words: at("words") };
  });
  expect(places.before).toBeDefined();
  expect(places.before).toEqual(places.words);
  await expect(part(first, "words")).toHaveText("Reading page 2");
  await expect(part(first, "before")).toHaveCount(0);
});

test("what moves stands still with reduced motion, and a new label is there at once @engines", async ({
  page,
}) => {
  await open(page, "Changes");
  await expect.poll(async () => new Set(await moving(page)).size).toBeGreaterThanOrEqual(4);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => moving(page)).toEqual([]);
  await page.waitForTimeout(700);
  const hidden = await page.evaluate(async () => {
    (document.querySelector("button") as HTMLButtonElement).click();
    // React has drawn by then, and no timer of the label has run out.
    await new Promise((resolve) => setTimeout(resolve));
    const before = document.querySelector("[data-slot=thinking-indicator-before]");
    return before && getComputedStyle(before).display;
  });
  expect(hidden).toBe("none");
  expect(await moving(page)).toEqual([]);
});

test("Stop isn't there for the keyboard before the line shows @engines", async ({ page }) => {
  await open(page, "Waits");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("when it goes by a key on Stop, the focus goes on to what follows @engines", async ({
  page,
}) => {
  await open(page, "Stops");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Stop" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(indicator(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("comes from a server unseen, and shows itself with its time once the page is alive @engines", async ({
  page,
}) => {
  await open(page, "FromServer");
  await expect(part(page, "room")).toBeVisible();
  await expect(part(page, "spoken")).toHaveText(/^1 minute \d+ seconds?$/);
  await expect(page.getByRole("status")).toHaveText("Thinking");
});

test("in forced colours the orb is a plain dot", async ({ page, browserName }) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Changes");
  const orb = page.locator("[data-slot=thinking-indicator-orb]");
  const look = await orb.evaluate((element) => {
    const { backgroundColor, backgroundImage, color } = getComputedStyle(element);
    return { backgroundColor, backgroundImage, color };
  });
  expect(look.backgroundImage).toBe("none");
  expect(look.backgroundColor).toBe(look.color);
});

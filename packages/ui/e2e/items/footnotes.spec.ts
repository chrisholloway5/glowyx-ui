import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("footnotes");
test.use({ viewport: { width: 700, height: 600 } });

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.removeAllListeners("console");
  page.on("console", (message) => {
    // Firefox says so of anything that moves with the page: here a note that closes on the way to the list.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

// Playwright knows nothing of the roles for books, and calls them links as the browsers do.
const mark = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const note = (page: Page, name: string) => page.getByRole("dialog", { name });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
/** Where a press still reaches the mark, from its middle up and down. */
const reach = (part: Locator) =>
  part.evaluate((el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const hits = (dx: number, dy: number) => el.contains(document.elementFromPoint(x + dx, y + dy));
    return [hits(0, -11), hits(0, 11), hits(-11, 0), hits(11, 0)];
  });

for (const scene of ["Plain", "Symbols"]) {
  test(`a mark pushes no lines apart and is 24 px to press, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene, { host: scene === "Plain" ? "none" : "reset" });
    const [withMarks, plain] = await Promise.all([
      boxOf(page.locator("#first")),
      boxOf(page.locator("#plain")),
    ]);
    expect(withMarks.height).toBeCloseTo(plain.height, 1);
    expect(await reach(mark(page, "Note 2"))).toEqual([true, true, true, true]);
    // Not so high that it leaves its line, and not on the line either.
    const own = await boxOf(mark(page, "Note 2"));
    expect(own.y).toBeGreaterThan(withMarks.y - 4);
    expect(own.y).toBeLessThan(withMarks.y + 6);
  });
}

test("no line begins with a mark", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Lines");
  for (const width of [300, 340, 390, 460, 530]) {
    await page.setViewportSize({ width, height: 900 });
    const alone = await page.locator("[data-slot=footnote-ref]").evaluateAll(
      (all) =>
        all.filter((sup) => {
          const before = document.createRange();
          const words = sup.previousSibling;
          if (!words) return true;
          before.selectNodeContents(words);
          const rects = [...before.getClientRects()];
          const last = rects.at(-1);
          const own = sup.querySelector("a")?.getBoundingClientRect();
          return !last || !own || Math.abs(own.left - last.right) > 3;
        }).length,
    );
    expect(alone, `at ${width} px`).toBe(0);
  }
});

test("a press shows the note above its mark, and a second one closes it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await mark(page, "Note 2").click();
  await expect(note(page, "Note 2")).toBeVisible();
  await expect(note(page, "Note 2")).toContainText("Twelve miles.");
  expect(await page.evaluate(() => [location.hash, scrollY])).toEqual(["", 0]);
  await mark(page, "Note 2").click();
  await expect(note(page, "Note 2")).toBeHidden();
  await page.waitForTimeout(100);
  await expect(note(page, "Note 2")).toBeHidden();
  await expect(mark(page, "Note 2")).toHaveAttribute("aria-expanded", "false");
  // From one to the next with one press.
  await mark(page, "Note 2").click();
  await expect(note(page, "Note 2")).toBeVisible();
  await mark(page, "Note 1").first().click();
  await expect(note(page, "Note 1")).toBeVisible();
  await expect(note(page, "Note 2")).toBeHidden();
});

test("with the keyboard the note has the focus, then its links, then the text again", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Plain");
  await mark(page, "Note 1").first().focus();
  await page.keyboard.press("Enter");
  await expect(note(page, "Note 1")).toBeFocused();
  if (browserName !== "webkit") {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("dialog").getByRole("link", { name: "the almanac" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "All notes" })).toBeFocused();
  }
  await page.keyboard.press("Escape");
  await expect(mark(page, "Note 1").first()).toBeFocused();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("a press elsewhere closes it and leaves the focus there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await page.evaluate(() => document.querySelector("#later")?.scrollIntoView());
  await mark(page, "Note 1").last().click();
  await expect(note(page, "Note 1")).toBeVisible();
  await page.getByLabel("Search").click();
  await expect(note(page, "Note 1")).toBeHidden();
  await page.waitForTimeout(100);
  await expect(page.getByLabel("Search")).toBeFocused();
});

test("from the note to the list, and back to the place one came from", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await page.evaluate(() => document.querySelector("#later")?.scrollIntoView());
  await mark(page, "Note 1").last().click();
  await page.getByRole("link", { name: "All notes" }).click();
  const item = page.locator("#lamp-oil");
  await expect(item).toBeFocused();
  await expect(item).toBeInViewport();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.waitForTimeout(100);
  await expect(item).toBeFocused();
  await page.getByRole("link", { name: "Back to reference 1, place 2" }).click();
  await expect(mark(page, "Note 1").last()).toBeFocused();
  await expect(mark(page, "Note 1").last()).toBeInViewport();
  // The browser's own Back knows the way too.
  await page.goBack();
  await expect(item).toBeInViewport();
});

test("below a bar that sticks the place can be seen", { tag: "@engines" }, async ({ page }) => {
  await open(page, "BelowABar");
  await mark(page, "Note 2").click();
  const item = page.locator("#lamp-far");
  await expect(item).toBeFocused();
  expect((await boxOf(item)).y).toBeGreaterThan(80);
  expect((await boxOf(item)).y).toBeLessThan(140);
  await page.getByRole("link", { name: "Back to reference 1, place 2" }).click();
  await expect(mark(page, "Note 1").last()).toBeFocused();
  // With some lines above it, since one goes on reading there.
  expect((await boxOf(mark(page, "Note 1").last())).y).toBeGreaterThan(200);
});

test("without a script a mark is a link to the list, which lights up", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await open(page, "Plain", { hydrate: "never" });
  await mark(page, "Note 2").click();
  const item = page.locator("#lamp-far");
  await expect(item).toBeInViewport();
  await expect(item).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await context.close();
});

test("with less motion a place is marked for as long as it has the focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Jumps");
  await mark(page, "Note 2").click();
  const item = page.locator("#lamp-far");
  await expect(item).toBeFocused();
  await expect(item).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Tab");
  await expect(item).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("a page that wakes up late changes nothing", async ({ page }) => {
  const root = await open(page, "Plain", { hydrate: 600 });
  const before = await root.evaluate((el) => [el.clientHeight, el.textContent]);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  expect(await root.evaluate((el) => [el.clientHeight, el.textContent])).toEqual(before);
});

test("on a small screen the note stays inside", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 500 });
  await open(page, "Plain");
  await mark(page, "Note 1").first().click();
  await expect(note(page, "Note 1")).toBeVisible();
  const box = await boxOf(note(page, "Note 1"));
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(280);
});

test("on paper the list has no ways back", async ({ page }) => {
  await open(page, "Plain");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-slot=footnote-list]")).toBeVisible();
  await expect(page.locator("[data-slot=footnote-back]").first()).toBeHidden();
});

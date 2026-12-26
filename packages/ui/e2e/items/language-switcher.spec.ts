import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("language-switcher");
test.use({ viewport: { width: 700, height: 600 }, locale: "en-US" });

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.removeAllListeners("console");
  page.on("console", (message) => {
    // Firefox says so of anything that moves with the page: here the offer, which stays at its button.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page) => page.locator("[data-slot=language-switcher-trigger]");
const offer = (page: Page) => page.locator("[data-slot=language-switcher-offer]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const atRest = (part: Locator) =>
  part.evaluate((el) => Promise.all(el.getAnimations().map((each) => each.finished)));

test("the keyboard chooses a language, and the button says it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await button(page).focus();
  await page.keyboard.press("Enter");
  const items = page.getByRole("menuitemradio");
  await expect(items).toHaveCount(8);
  await expect(items.first()).toBeFocused();
  await page.keyboard.press("f");
  await expect(page.getByRole("menuitemradio", { name: "Français" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(button(page)).toBeFocused();
  await expect(button(page)).toHaveAccessibleName("Language: Français");
});

test("a link of the menu is followed", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Links");
  await button(page).click();
  const german = page.getByRole("menuitem", { name: "Deutsch" });
  await expect(page.getByRole("menuitem", { name: "English" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await german.click();
  await expect(page).toHaveURL(/#de$/);
  await expect(page.getByRole("menu")).toBeHidden();
});

test("a name from right to left begins at its own side, and every code at the end", {
  tag: "@engines",
}, async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "Links", { dir });
    await button(page).click();
    const menu = page.getByRole("menu");
    await atRest(menu);
    const inside = async (name: string) => {
      const item = menu.getByRole("menuitem", { name });
      const [text, code] = await Promise.all([
        item.locator("[data-slot=language-switcher-name]").evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const { left, right } = range.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          return { left: left - box.left, right: box.right - right };
        }),
        boxOf(item.locator("[data-slot=language-switcher-code]")),
      ]);
      return { ...text, code: dir === "ltr" ? code.right : code.x };
    };
    const german = await inside("Deutsch");
    const arabic = await inside("العربية");
    expect(german.left).toBeLessThan(1);
    expect(german.right).toBeGreaterThan(10);
    expect(arabic.right).toBeLessThan(1);
    expect(arabic.left).toBeGreaterThan(10);
    expect(Math.abs(german.code - arabic.code)).toBeLessThan(1);
    const box = await boxOf(menu);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(700);
  }
});

test("many have a search, and Enter takes the best", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Many");
  await button(page).click();
  const search = page.getByPlaceholder("Search");
  await expect(search).toBeFocused();
  await page.keyboard.type("japanese");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(search).toBeHidden();
  await expect(button(page)).toBeFocused();
  await expect(button(page)).toContainText("日本語");
});

test("many links, by Enter and by a click", { tag: "@engines" }, async ({ page }) => {
  await open(page, "ManyLinks");
  await button(page).click();
  await page.keyboard.type("polski");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#pl$/);
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(button(page)).toBeFocused();

  await button(page).click();
  await page.getByRole("option", { name: "Čeština" }).click();
  await expect(page).toHaveURL(/#cs$/);
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("many links, by a press that began on the button", { tag: "@engines" }, async ({ page }) => {
  await open(page, "ManyLinks");
  const from = await boxOf(button(page));
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  const danish = page.getByRole("option", { name: "Dansk" });
  await expect(danish).toBeVisible();
  await atRest(page.locator("[data-slot=combobox-content]"));
  // Longer than a click takes: only then a release counts as a choice.
  await page.waitForTimeout(500);
  const to = await boxOf(danish);
  await page.mouse.move(to.x + 20, to.y + 8, { steps: 4 });
  await expect(danish).toHaveAttribute("data-highlighted", "");
  await page.mouse.up();
  await expect(page).toHaveURL(/#da$/);
});

test("a row wraps, and each link is large enough to press", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "Row");
  const links = page.getByRole("link");
  await expect(links).toHaveCount(8);
  const boxes = await Promise.all((await links.all()).map(boxOf));
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(24);
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.right).toBeLessThanOrEqual(320);
  }
  expect(boxes.at(-1)?.y).toBeGreaterThan(boxes[0]?.y ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("without a script the links stand where the button would", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await open(page, "Links", { hydrate: "never" });
  await expect(button(page)).toBeHidden();
  const links = page.getByRole("list", { name: "Language" }).getByRole("link");
  await expect(links).toHaveCount(8);
  await links.nth(1).click();
  await expect(page).toHaveURL(/#de$/);
  await context.close();
});

test("the fields are as high as each other, and as wide as their place", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields");
  const fields = page.getByRole("combobox", { name: "Language" });
  await expect(fields).toHaveCount(2);
  const [few, many] = await Promise.all(
    (await page.locator("[data-slot=language-switcher]").all()).map(boxOf),
  );
  expect(few?.width).toBe(260);
  expect(many?.width).toBe(260);
  expect(many?.height).toBe(few?.height);
  await expect(fields.first()).toContainText("English");
  await expect(fields.last()).toContainText("English");
});

test.describe("the offer", () => {
  test.use({ locale: "de-DE" });

  test("moves nothing, stays at its button, and Tab leads from the one to the other", {
    tag: "@engines",
  }, async ({ page, browserName }) => {
    await open(page, "Offer", { hydrate: 1000 });
    const before = await boxOf(page.getByRole("button", { name: "In the page" }));
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await expect(offer(page)).toBeVisible();
    await atRest(offer(page));
    expect(await boxOf(page.getByRole("button", { name: "In the page" }))).toEqual(before);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    const [bar, line] = [await boxOf(button(page)), await boxOf(offer(page))];
    expect(line.y).toBeGreaterThanOrEqual(bar.bottom);
    expect(line.y - bar.bottom).toBeLessThan(12);
    expect(line.right).toBeLessThanOrEqual(700);

    // A press beside it, and an Escape elsewhere, say nothing about it.
    await page.getByText("Tickets are sold").click();
    await page.keyboard.press("Escape");
    await expect(offer(page)).toBeVisible();

    await button(page).focus();
    const Tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(Tab);
    await expect(page.getByRole("button", { name: /auch auf Deutsch/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(offer(page)).toBeHidden();
    await expect(button(page)).toBeFocused();
    await expect(button(page)).toHaveAccessibleName("Language: Deutsch");
  });

  test("a no holds on the next page, and the focus is on the button", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Offer");
    await page.getByRole("button", { name: "Close" }).click();
    await expect(offer(page)).toBeHidden();
    await expect(button(page)).toBeFocused();
    await open(page, "Offer");
    await expect(button(page)).toBeVisible();
    await page.waitForTimeout(200);
    await expect(offer(page)).toBeHidden();
  });

  test("it is out of sight as long as its switcher is", { tag: "@engines" }, async ({ page }) => {
    await open(page, "OfferBelow");
    await expect(offer(page)).toBeAttached();
    await expect(offer(page)).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(offer(page)).toBeVisible();
    await page.getByRole("link", { name: /auch auf Deutsch/ }).click();
    await expect(page).toHaveURL(/#de$/);
    await expect(offer(page)).toBeHidden();
  });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tour");
test.use({ viewport: { width: 800, height: 600 } });

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.removeAllListeners("console");
  page.on("console", (message) => {
    // Firefox says so of anything that moves with the page: here the light, which stays on its target.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const card = (page: Page, name: string) => page.getByRole("dialog", { name });
const next = (page: Page) => page.getByRole("button", { name: "Next" });
const light = (page: Page) => page.locator("[data-slot=tour-spotlight]");
const boxOf = (part: Locator) =>
  part.evaluate((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { left, top, right, bottom };
  });

/** Waits until the light is where it belongs: round the target, 6px from it. */
const isLit = (page: Page, target: string) =>
  expect
    .poll(async () => {
      const [lit, own] = await Promise.all([boxOf(light(page)), boxOf(page.locator(target))]);
      return [
        Math.round(own.left - lit.left),
        Math.round(own.top - lit.top),
        Math.round(lit.right - own.right),
        Math.round(lit.bottom - own.bottom),
      ];
    })
    .toEqual([6, 6, 6, 6]);

/** The card is whole in the window. */
async function isWhole(page: Page, name: string) {
  await expect(card(page, name)).toBeVisible();
  await expect
    .poll(() =>
      card(page, name).evaluate((el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        return (
          left >= 0 &&
          top >= 0 &&
          right <= innerWidth &&
          bottom <= innerHeight &&
          el.scrollHeight <= el.clientHeight + 1
        );
      }),
    )
    .toBe(true);
}

for (const scene of ["Plain", "RightToLeft"]) {
  test(`the light goes along, clear of a bar that sticks, ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene, { host: "reset" });
    await page.getByRole("button", { name: "Begin" }).click();
    await isWhole(page, "The first");
    await isLit(page, "#one");
    // Below the target, and not on it.
    const [own, dialog] = await Promise.all([
      boxOf(page.locator("#one")),
      boxOf(card(page, "The first")),
    ]);
    expect(dialog.top).toBeGreaterThan(own.bottom + 6);

    await next(page).click();
    await isWhole(page, "Far down");
    await isLit(page, "#two");
    expect((await boxOf(page.locator("#two"))).top).toBeGreaterThan(68);

    await next(page).click();
    await isWhole(page, "In a box");
    await isLit(page, "#three");

    await next(page).click();
    // There is no room beside it, so the card stands on it.
    await isWhole(page, "A large one");

    await next(page).click();
    await isWhole(page, "In the centre");
    const middle = await boxOf(card(page, "In the centre"));
    expect((middle.left + middle.right) / 2).toBeCloseTo(400, 0);
    expect((middle.top + middle.bottom) / 2).toBeCloseTo(300, 0);
    await expect(light(page)).not.toHaveAttribute("data-lit");
  });
}

test("it stays on its target while a box and the page scroll", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await page.getByRole("button", { name: "Begin" }).click();
  for (const name of ["The first", "Far down"]) {
    await expect(card(page, name)).toBeVisible();
    await next(page).click();
  }
  await expect(card(page, "In a box")).toBeVisible();
  await isLit(page, "#three");
  await page.locator("[data-box]").evaluate((el) => el.scrollBy(0, 40));
  await isLit(page, "#three");
  await page.evaluate(() => scrollBy(0, 60));
  await isLit(page, "#three");
  // Scrolled out of its box, there is nothing to light.
  await page.locator("[data-box]").evaluate((el) => el.scrollTo(0, 0));
  await expect(light(page)).not.toHaveAttribute("data-lit");
  await expect(card(page, "In a box")).toBeVisible();
});

test("with the veil the page is closed off, and a press on it does nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await page.getByRole("button", { name: "Begin" }).click();
  await isWhole(page, "The first");
  await isLit(page, "#one");
  const { left, top } = await boxOf(page.locator("#one"));
  await page.mouse.click(left + 10, top + 10);
  await page.mouse.click(700, 500);
  await expect(card(page, "The first")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("");
});

test("a target that is to be used takes the press, and the tour goes on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "ToUse");
  await page.getByRole("button", { name: "Begin" }).click();
  await isWhole(page, "The first");
  await isLit(page, "#one");
  await page.locator("#one").click();
  await isWhole(page, "In the centre");
  await expect(page.locator("output")).toHaveText("one");
});

test("without the veil the page can be used beside it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "WithoutVeil");
  await page.getByRole("button", { name: "Begin" }).click();
  await isWhole(page, "The first");
  await page.locator("#one").click();
  await expect(page.locator("output")).toHaveText("one");
  await expect(card(page, "The first")).toBeVisible();
});

test("Tab stays in the card and in a target that can be used, and Escape gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "ToUse");
  await page.getByRole("button", { name: "Begin" }).focus();
  await page.keyboard.press("Enter");
  await isWhole(page, "The first");
  await expect(page.getByRole("heading", { name: "The first" })).toBeFocused();
  const seen = new Set<string>();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    seen.add(
      await page.evaluate(() => {
        const { activeElement: el, body } = document;
        // Between the last and the first the browser's own buttons have it.
        return !el || el === body ? "" : el.getAttribute("aria-label") || el.textContent || "?";
      }),
    );
  }
  seen.delete("");
  expect([...seen].sort()).toEqual(["Next", "Skip the tour", "one"]);
  await page.getByRole("button", { name: "Next" }).focus();
  await page.keyboard.press("Escape");
  await expect(card(page, "The first")).toBeHidden();
  await expect(page.getByRole("button", { name: "Begin" })).toBeFocused();
  await expect(light(page)).toHaveCount(0);
});

test("the page stays where it was scrolled to when it begins and ends", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await page.evaluate(() => scrollTo(0, 5));
  // Neither press is one of a locator, for which the page would be scrolled first.
  await page.getByRole("button", { name: "Begin" }).evaluate((el) => (el as HTMLElement).click());
  await isWhole(page, "The first");
  await isLit(page, "#one");
  expect(await page.evaluate(() => scrollY)).toBe(5);
  const skip = await boxOf(page.getByRole("button", { name: "Skip the tour" }));
  await page.mouse.click((skip.left + skip.right) / 2, (skip.top + skip.bottom) / 2);
  await expect(light(page)).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(5);
});

test("it waits for a dialog to close", { tag: "@engines" }, async ({ page }) => {
  await open(page, "AfterADialog");
  await expect(card(page, "Cookies")).toBeVisible();
  await expect(light(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await isWhole(page, "The first");
  await expect(card(page, "Cookies")).toHaveCount(0);
});

test("in a dialog it runs there, and Escape closes the one and then the other", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InADialog");
  await isWhole(page, "The first");
  await isLit(page, "#one");
  await expect(page.getByRole("heading", { name: /^The first/ })).toBeFocused();
  // In front of the dialog, and what is to be used can be pressed.
  await page.getByRole("button", { name: "Flour" }).click({ trial: true });
  await page.keyboard.press("Escape");
  await expect(card(page, "The first")).toHaveCount(0);
  await expect(card(page, "New order")).toBeVisible();
  expect(await card(page, "New order").evaluate((el) => el.contains(document.activeElement))).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(card(page, "New order")).toHaveCount(0);
});

test("one that has been seen doesn't come again", async ({ page }) => {
  await open(page, "AtOnce", { hydrate: 400 });
  await isWhole(page, "The first");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(light(page)).toHaveCount(0);
  await open(page, "AtOnce");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("on a small screen the card is whole at every step", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 480 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Plain");
  await page.getByRole("button", { name: "Begin" }).click();
  for (const name of ["The first", "Far down", "In a box", "A large one"]) {
    await isWhole(page, name);
    await next(page).click();
  }
  await isWhole(page, "In the centre");
  await expect(light(page)).toHaveCSS("transition-property", "none");
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("citation");

const link = (page: Page) => page.getByRole("link", { name: /^Source 1: / });
const several = (page: Page) => page.getByRole("button", { name: "Sources 2–4" });
const card = (page: Page) => page.locator("[data-slot=citation-card]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};

// Of the context, as the source opens in another tab.
test.beforeEach(({ context }) =>
  context.route("https://garden.example/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Garden</title>" }),
  ),
);

test("the pointer shows the card, may cross to it, and closes it by leaving", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Text");
  await link(page).hover();
  await expect(card(page)).toContainText("Lemon trees in winter");
  const [from, to] = [await boxOf(link(page)), await boxOf(card(page))];
  // It stands above, and what comes next can be read.
  expect(to.y + to.height).toBeLessThanOrEqual(from.y + 1);
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 20, { steps: 8 });
  await page.waitForTimeout(400);
  await expect(card(page)).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(card(page)).toBeHidden();
});

test("a press of the mouse opens the source in a new tab", async ({ page, context }) => {
  await open(page, "Text");
  const other = context.waitForEvent("page");
  await link(page).click();
  expect((await other).url()).toBe("https://garden.example/lemon");
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true });

  test("the first tap shows the card and stays on the page, and its title opens the source", {
    tag: "@engines",
  }, async ({ page, context }) => {
    await open(page, "Text");
    await link(page).tap();
    await expect(card(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(card(page)).toBeVisible();
    expect(context.pages()).toHaveLength(1);
    const other = context.waitForEvent("page");
    await card(page).getByRole("link").tap();
    expect((await other).url()).toBe("https://garden.example/lemon");
  });

  test("a tap elsewhere closes the card", async ({ page }) => {
    await open(page, "Text");
    await link(page).tap();
    await expect(card(page)).toBeVisible();
    await page.getByRole("button", { name: "Elsewhere" }).tap();
    await expect(card(page)).toBeHidden();
  });

  test("the small mark can be hit with a finger", { tag: "@engines" }, async ({ page }) => {
    await open(page, "Text");
    const { x, y, width, height } = await boxOf(link(page));
    await page.touchscreen.tap(x + width / 2, y + height / 2 + 11);
    await expect(card(page)).toBeVisible();
  });
});

test("goes through several without the buttons moving, and gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Text");
  await several(page).focus();
  await page.keyboard.press("Enter");
  const next = page.getByRole("button", { name: "Next source" });
  await expect(page.getByRole("status")).toHaveText("1 of 3: Lemon trees in winter");
  await expect(card(page)).toHaveCSS("scale", /^(none|1)$/);
  const before = await boxOf(next);
  await next.click();
  await expect(page.getByRole("status")).toHaveText(/^2 of 3: The orangery/);
  await expect(card(page).getByRole("link")).toHaveCount(0);
  expect(await boxOf(next)).toEqual(before);
  await page.keyboard.press("Escape");
  await expect(card(page)).toBeHidden();
  await expect(several(page)).toBeFocused();
});

test("never begins a line, at any width", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Breaks");
  const alone = await page.evaluate(() => {
    const box = document.getElementById("box") as HTMLElement;
    const found: string[] = [];
    let lines = 0;
    for (let width = 400; width >= 100; width -= 3) {
      box.style.width = `${width}px`;
      const ends = [...box.querySelectorAll(".end")];
      [...box.querySelectorAll("[data-slot=citation]")].forEach((mark, i) => {
        const word = [...(ends[i] as Element).getClientRects()].at(-1) as DOMRect;
        const { top, bottom } = mark.getBoundingClientRect();
        if ((top + bottom) / 2 > word.bottom) found.push(`${i} at ${width}`);
      });
      lines = Math.max(lines, box.offsetHeight / 28);
    }
    return { found, lines };
  });
  expect(alone.found).toEqual([]);
  // It did wrap.
  expect(alone.lines).toBeGreaterThan(4);
});

test("makes no line higher, and keeps its place until the source is there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Text");
  const height = (await boxOf(page.locator("#with"))).height;
  expect(height % 28).toBe(0);

  await open(page, "Late");
  await expect(page.getByRole("link")).toHaveCount(0);
  const before = await boxOf(page.locator("#after"));
  await page.getByRole("button", { name: "It arrives" }).click();
  await expect(link(page)).toBeVisible();
  expect(await boxOf(page.locator("#after"))).toEqual(before);
});

test("a triple click takes the whole paragraph, and what is copied has no numbers", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Text");
  await page.locator("#with").click({ clickCount: 3, position: { x: 30, y: 14 } });
  const selected = await page.evaluate(() => String(getSelection()).trim());
  expect(selected).toBe("It wants a cool room. Water it rarely, and wait until March.");
});

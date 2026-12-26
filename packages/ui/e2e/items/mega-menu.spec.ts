import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("mega-menu");
test.use({ viewport: { width: 1200, height: 700 } });

/** Higher than its place, to see whether that stays as it is. */
const picture = {
  contentType: "image/svg+xml",
  body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600"/>',
};
test.beforeEach(({ page }) => page.route("**/oven.png", (route) => route.fulfill(picture)));

const word = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("button", { name, exact: true });
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const popup = (page: Page) => page.locator("[data-slot=navigation-menu-popup]");
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
/** The box once it no longer moves: the same one twice, with all that glides at its end. */
const boxAtRest = async (page: Page) => {
  await expect
    .poll(() =>
      popup(page).evaluate((el) =>
        [el, el.parentElement, ...el.querySelectorAll("*")].every(
          (part) => !part?.getAnimations().length,
        ),
      ),
    )
    .toBe(true);
  return boxOf(popup(page));
};
const openPanel = async (page: Page, name: string) => {
  await word(page, name).click();
  await expect(word(page, name)).toHaveAttribute("aria-expanded", "true");
  return boxAtRest(page);
};
const room = (page: Page) =>
  page.evaluate(() => {
    const { clientWidth, scrollWidth } = document.documentElement;
    return { clientWidth, over: scrollWidth - clientWidth };
  });
/** How many columns stand beside each other. */
const columns = async (page: Page, names: string[]) => {
  const lefts = await Promise.all(
    names.map(async (name) => Math.round((await boxOf(heading(page, name))).x)),
  );
  return new Set(lefts).size;
};
const breads = ["Bread", "Rolls", "Cakes", "Tarts"];

/** On to a link with Tab. Safari's passes by links, unless one has set it otherwise. */
const tabTo = async (page: Page, target: Locator, browserName: string) => {
  if (browserName === "webkit") await target.focus();
  else await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
};

test("Tab runs down one column and then the next, and on along the bar", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Its Tab passes by links");
  await open(page, "Plain");
  await word(page, "Bar").focus();
  await page.keyboard.press("Enter");
  await expect(link(page, "Bread 1")).toBeVisible();
  expect(await columns(page, breads)).toBe(4);
  for (const name of breads) {
    for (const count of [1, 2, 3]) {
      await page.keyboard.press("Tab");
      await expect(link(page, `${name} ${count}`)).toBeFocused();
    }
  }
  await page.keyboard.press("Tab");
  await expect(word(page, "Screen")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(link(page, "Tarts 3")).toBeFocused();
});

test("reaches from edge to edge under the header, and makes no scrolling sideways", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  let box = await openPanel(page, "Screen");
  const header = await boxOf(page.locator("header"));
  let { clientWidth, over } = await room(page);
  expect(over).toBe(0);
  expect(box.x).toBe(0);
  expect(box.width).toBeCloseTo(clientWidth, 0);
  expect(Math.abs(box.y - header.bottom)).toBeLessThanOrEqual(1);

  // The window gets narrower while it is open.
  await page.setViewportSize({ width: 820, height: 700 });
  await expect.poll(async () => (await boxOf(popup(page))).width).toBeLessThanOrEqual(820);
  box = await boxAtRest(page);
  ({ clientWidth, over } = await room(page));
  expect(over).toBe(0);
  expect(box.x).toBe(0);
  expect(box.width).toBeCloseTo(clientWidth, 0);
});

test("is as wide as the row of the bar, and glides there from a narrow one and back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  const row = await boxOf(page.locator("[data-slot=navbar-row]"));
  const narrow = await openPanel(page, "Plain");
  expect(narrow.width).toBe(322);
  expect(Math.abs(narrow.x - (await boxOf(word(page, "Plain"))).x)).toBeLessThanOrEqual(1);

  const wide = await openPanel(page, "Bar");
  expect(Math.abs(wide.x - row.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(wide.width - row.width)).toBeLessThanOrEqual(1);
  expect((await room(page)).over).toBe(0);

  const screen = await openPanel(page, "Screen");
  expect(screen.x).toBe(0);
  expect(await openPanel(page, "Plain")).toEqual(narrow);

  // It fades where it is, and doesn't jump back under its word.
  await openPanel(page, "Bar");
  await popup(page).evaluate((el) => {
    const positioner = el.parentElement as HTMLElement;
    const seen = new Set<number>();
    const look = () => {
      if (!positioner.hidden) seen.add(Math.round(positioner.getBoundingClientRect().left));
      document.body.dataset.seen = [...seen].join();
      requestAnimationFrame(look);
    };
    look();
  });
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  expect(await page.locator("body").getAttribute("data-seen")).toBe(String(Math.round(wide.x)));
});

test("a panel that is open from the start is as wide as the window", async ({ page }) => {
  await open(page, "Open");
  await expect(link(page, "Tarts 3")).toBeVisible();
  const box = await boxAtRest(page);
  expect(box.x).toBe(0);
  expect(box.width).toBe((await room(page)).clientWidth);
});

test("too tall a panel scrolls inside, down to its last row", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 300 });
  await open(page, "Plain");
  const box = await openPanel(page, "Screen");
  expect(box.bottom).toBeLessThanOrEqual(300);
  await page.mouse.move(600, 200);
  await page.mouse.wheel(0, 2000);
  await expect(link(page, "See all")).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("has fewer columns where there is less room, and never one that is cut", async ({ page }) => {
  await open(page, "Plain");
  await openPanel(page, "Screen");
  expect(await columns(page, breads)).toBe(4);
  for (const [width, count] of [
    [700, 3],
    [480, 2],
  ] as const) {
    await page.setViewportSize({ width, height: 700 });
    await expect.poll(() => columns(page, breads)).toBe(count);
    expect((await room(page)).over).toBe(0);
  }
  await word(page, "Screen").press("Escape");
});

test("fetches its pictures when it opens first, and keeps their place", {
  tag: "@engines",
}, async ({ page }) => {
  let asked = 0;
  let answer = () => {};
  const held = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route("**/oven.png", async (route) => {
    asked++;
    await held;
    await route.fulfill(picture);
  });
  await open(page, "Plain");
  await openPanel(page, "Bar");
  expect(asked).toBe(0);
  const before = await openPanel(page, "Screen");
  await expect.poll(() => asked).toBe(1);
  answer();
  await expect
    .poll(() =>
      page
        .locator("[data-slot=mega-menu-picture] img")
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(await boxAtRest(page)).toEqual(before);
});

test("the whole card of a feature can be pressed", async ({ page }) => {
  await open(page, "Plain");
  await openPanel(page, "Screen");
  const card = await boxOf(page.locator("[data-slot=mega-menu-feature]"));
  await page.mouse.click(card.right - 5, card.y + 5);
  await expect(page).toHaveURL(/#course$/);
  await expect(popup(page)).toBeHidden();
});

const tab = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const [story, dir] of [
  ["Plain", "left to right"],
  ["RightToLeft", "right to left"],
] as const) {
  test(`the mouse gets to a section's links past other sections, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.clock.install();
    await open(page, story);
    await openPanel(page, "Shop");
    const target = link(page, "Garden lamps 7");
    const [from, to] = [await boxOf(tab(page, "Garden")), await boxOf(target)];
    const start = { x: from.x + from.width / 2, y: from.bottom - 4 };
    const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
    // The page's time stands still between the steps, or a slow computer would seem to rest on a section.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    await page.mouse.move(start.x, start.y);
    // Straight from one to the other, slower than a section waits: over the sections in between.
    for (let step = 1; step <= 12; step++) {
      await page.mouse.move(
        start.x + ((end.x - start.x) * step) / 12,
        start.y + ((end.y - start.y) * step) / 12,
      );
      await page.clock.runFor(25);
    }
    await page.clock.resume();
    await expect(target).toBeVisible();
    await expect(tab(page, "Garden")).toHaveAttribute("aria-expanded", "true");

    // One on which it rests opens.
    await tab(page, "Cellar").hover();
    await expect(link(page, "Cellar lamps 1")).toBeVisible();
    await expect(target).toBeHidden();
    expect((await room(page)).over).toBe(0);
  });
}

test("the keys go through the sections and the links of the open one", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Plain");
  await word(page, "Shop").focus();
  await page.keyboard.press("Enter");
  await expect(tab(page, "Garden")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(tab(page, "Garden")).toBeFocused();
  await tabTo(page, link(page, "Garden lamps 1"), browserName);
  // The links of closed sections are in the page, and no key stops at them.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(tab(page, "Attic")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(link(page, "Attic lamps 1")).toBeVisible();
  await expect(tab(page, "Attic")).toBeFocused();
  await tabTo(page, link(page, "Attic lamps 1"), browserName);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  await expect(word(page, "Shop")).toBeFocused();
});

test("a link with the focus hands it to its section when the mouse opens another", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await openPanel(page, "Shop");
  await link(page, "Garden lamps 2").focus();
  await tab(page, "Cellar").hover();
  await expect(link(page, "Cellar lamps 1")).toBeVisible();
  await expect(tab(page, "Garden")).toBeFocused();
});

test("the panel grows with the section that opens", async ({ page }) => {
  await open(page, "Plain");
  await openPanel(page, "Shop");
  await tab(page, "Kitchen").click();
  const box = await boxAtRest(page);
  const last = await boxOf(link(page, "Kitchen lamps 8"));
  expect(last.bottom).toBeLessThanOrEqual(box.bottom);
  // The sections stand close, however long the links beside them are.
  const [first, second] = [await boxOf(tab(page, "Garden")), await boxOf(tab(page, "Kitchen"))];
  expect(second.y - first.bottom).toBeLessThan(6);
});

test("in a narrow window the links stand below their section, and hovering opens nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 560, height: 800 });
  await open(page, "Plain");
  await openPanel(page, "Shop");
  const [section, links] = [
    await boxOf(tab(page, "Garden")),
    await boxOf(link(page, "Garden lamps 1")),
  ];
  expect(links.y).toBeGreaterThan(section.bottom);
  await tab(page, "Cellar").hover();
  await page.waitForTimeout(300);
  await expect(link(page, "Cellar lamps 1")).toBeHidden();
  await tab(page, "Cellar").click();
  await expect(link(page, "Cellar lamps 1")).toBeVisible();
  await expect(link(page, "Garden lamps 1")).toBeHidden();
});

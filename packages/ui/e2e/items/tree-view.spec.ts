import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tree-view");

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.removeAllListeners("console");
  page.on("console", (message) => {
    // Firefox says so of anything that changes the page while it scrolls, as rows that are drawn on the way do.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const everywhere = { tag: "@engines" };

const rows = (page: Page) => page.getByRole("treeitem");
const row = (page: Page, id: string) => page.locator(`[data-tree-row="${id}"]`);
const part = (page: Page, id: string, slot: string) =>
  row(page, id).locator(`[data-slot=tree-item-${slot}]`);
const tree = (page: Page) => page.locator("[data-slot=tree-view]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
const isInside = async (inner: Locator, outer: Locator) => {
  const [a, b] = [await inner.boundingBox(), await outer.boundingBox()];
  return a !== null && b !== null && a.y >= b.y && a.y + a.height <= b.y + b.height;
};

test("moves nothing when it hydrates", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const places = () =>
    rows(page).evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
  for (const scene of ["Basic", "Deep", "Many"]) {
    await open(page, scene, { hydrate: "never" });
    const sent = await places();
    expect(sent.length).toBeGreaterThan(4);
    await open(page, scene);
    expect((await places()).slice(0, 10)).toEqual(sent.slice(0, 10));
  }
});

test(
  "rows are 28, 32 and 40 px high, and the arrow is 24 px wide",
  everywhere,
  async ({ page }) => {
    await open(page, "Sizes");
    const heights = await rows(page).evaluateAll((all) =>
      all.map((one) => one.getBoundingClientRect().height),
    );
    expect(heights).toEqual([28, 28, 28, 32, 32, 32, 40, 40, 40]);
    const arrow = await boxOf(page.locator("[data-slot=tree-item-toggle]").first());
    expect(arrow.width).toBe(24);
    // A press at the very edge of the row still counts for the arrow.
    const first = await boxOf(rows(page).first());
    await page.mouse.click(arrow.x + arrow.width / 2, first.y + 1);
    await expect(rows(page).first()).toHaveAttribute("aria-expanded", "true");
  },
);

test("a level stands in by 20 px, with its line below the arrow", everywhere, async ({ page }) => {
  await open(page, "Basic");
  const at = async (id: string) => (await boxOf(part(page, id, "arrow"))).x;
  expect((await at("pans")) - (await at("kitchen"))).toBeCloseTo(20, 1);
  // The line that lights up is in the middle of the arrow of its branch.
  await row(page, "pans").focus();
  await page.keyboard.press("ArrowUp");
  const line = await row(page, "knives").evaluate((one) => {
    const { insetInlineStart, opacity } = getComputedStyle(one, "::after");
    return { x: one.getBoundingClientRect().x + Number.parseFloat(insetInlineStart), opacity };
  });
  const arrow = await boxOf(part(page, "kitchen", "arrow"));
  expect(Math.abs(line.x + 0.5 - (arrow.x + arrow.width / 2))).toBeLessThanOrEqual(1);
  expect(line.opacity).toBe("1");
});

test("long names and twelve levels stay in 220 px", everywhere, async ({ page }) => {
  await open(page, "Deep");
  const spills = await tree(page).evaluate((box) => box.scrollWidth - box.clientWidth);
  expect(spills).toBe(0);
  // From the ninth level on they stand in no further, and each name has room.
  const starts = await Promise.all(
    [8, 9, 10, 12].map(async (level) => (await boxOf(part(page, `level-${level}`, "label"))).x),
  );
  expect(starts[2]).toBe(starts[1]);
  expect(starts[3]).toBe(starts[1]);
  const widths = await page
    .locator("[data-slot=tree-item-label]")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().width));
  expect(Math.min(...widths)).toBeGreaterThan(50);
});

test("from right to left it is the other way round", everywhere, async ({ page }) => {
  await open(page, "Basic", { dir: "rtl" });
  const [kitchen, pans] = [
    await boxOf(part(page, "kitchen", "arrow")),
    await boxOf(part(page, "pans", "arrow")),
  ];
  expect(kitchen.x - pans.x).toBeCloseTo(20, 1);
  const label = await boxOf(part(page, "kitchen", "label"));
  expect(label.x + label.width).toBeLessThan(kitchen.x);
  await row(page, "pans").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(row(page, "crepe")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(row(page, "crepe")).toHaveCount(0);
});

test(
  "10,000 open rows are a few in the page, and the keys reach all",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    await expect(rows(page).first()).toHaveAttribute("aria-setsize", "100");
    expect(await rows(page).count()).toBeLessThan(60);
    await rows(page).first().focus();
    await page.keyboard.press("End");
    await expect(row(page, "box-99-98")).toBeFocused();
    await expect.poll(() => isInside(row(page, "box-99-98"), tree(page))).toBe(true);
    // The row with the focus is still there when somebody scrolls far away from it.
    await tree(page).evaluate((box) => box.scrollTo({ top: 0, behavior: "instant" }));
    await expect(row(page, "shelf-0")).toBeVisible();
    await page.keyboard.press("ArrowUp");
    await expect(row(page, "box-99-97")).toBeFocused();
  },
);

test(
  "shows a row from outside that isn't drawn, and leaves the focus",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    await page.getByRole("button", { name: "Show box 70.50" }).click();
    await expect.poll(() => isInside(row(page, "box-70-50"), tree(page))).toBe(true);
    await expect(row(page, "box-70-50")).not.toBeFocused();
    // A search begins at its top, and what was open comes back.
    await page.getByRole("textbox", { name: "Search" }).fill("9.7");
    await expect(rows(page).first()).toHaveAttribute("data-tree-row", "shelf-9");
    await expect.poll(() => tree(page).evaluate((box) => box.scrollTop)).toBe(0);
    await expect(page.locator("mark").first()).toHaveText("9.7");
    await page.getByRole("textbox", { name: "Search" }).fill("");
    await expect(row(page, "box-0-0")).toBeVisible();
  },
);

test("without a height it scrolls with the page", everywhere, async ({ page }) => {
  await open(page, "Page");
  expect(await rows(page).count()).toBeLessThan(80);
  await page.evaluate(() => scrollTo({ top: 100_000, behavior: "instant" }));
  await expect
    .poll(() =>
      rows(page).evaluateAll(
        (all) =>
          all.filter((one) => {
            const { top, bottom } = one.getBoundingClientRect();
            return bottom > 0 && top < innerHeight;
          }).length,
      ),
    )
    .toBeGreaterThan(15);
  expect(await rows(page).count()).toBeLessThan(80);
});

test("finds its rows when it is shown later", everywhere, async ({ page }) => {
  await open(page, "InDialog");
  await page.getByRole("button", { name: "Choose a box" }).click();
  await expect(row(page, "box-0-3")).toBeVisible();
  expect(await rows(page).count()).toBeLessThan(60);
  await tree(page).evaluate((box) => box.scrollTo({ top: 50_000, behavior: "instant" }));
  await expect(row(page, "box-15-61")).toBeAttached();
});

test(
  "the menu opens by the right button and by keys, and the focus comes back",
  everywhere,
  async ({ page }) => {
    await open(page, "Menu");
    await part(page, "knives", "label").click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: "About Knives" })).toBeVisible();
    await expect(row(page, "knives")).toHaveAttribute("aria-selected", "false");
    await page.keyboard.press("Escape");
    await expect(row(page, "knives")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    const menu = page.getByRole("menu");
    await expect(menu).toHaveCount(1);
    const [label, list] = [await boxOf(part(page, "knives", "label")), await boxOf(menu)];
    expect(Math.abs(list.x - label.x)).toBeLessThan(12);
    expect(list.y).toBeGreaterThanOrEqual(label.y);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(menu).toHaveCount(0);
    await expect(row(page, "knives")).toBeFocused();
  },
);

test(
  "the dots come with the pointer, and open the menu below them",
  everywhere,
  async ({ page }) => {
    await open(page, "Menu");
    const dots = part(page, "kitchen", "menu");
    await expect(dots).toHaveCSS("opacity", "0");
    await row(page, "kitchen").hover();
    await expect(dots).toHaveCSS("opacity", "1");
    await dots.click();
    await expect(page.getByRole("menuitem", { name: "About Kitchen" })).toBeVisible();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    // The next row has taken its place.
    await expect(row(page, "garden")).toBeFocused();
    await expect(part(page, "garden", "menu")).toHaveCount(0);
  },
);

test("leaves the browser's own menu where a row has none", everywhere, async ({ page }) => {
  await open(page, "Menu");
  const isLeft = (id: string) =>
    row(page, id).evaluate((one) =>
      one.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
    );
  expect(await isLeft("garden")).toBe(true);
  expect(await isLeft("gifts")).toBe(true);
  expect(await isLeft("knives")).toBe(false);
});

test("a branch that loads has a spinner and a row that says so", everywhere, async ({ page }) => {
  await open(page, "Loading");
  await part(page, "coast", "toggle").click();
  await expect(row(page, "coast").locator("[data-slot=spinner]")).toBeVisible();
  const [coast, loading, hills] = [
    await boxOf(row(page, "coast")),
    await boxOf(page.locator("[data-slot=tree-view-loading]")),
    await boxOf(row(page, "hills")),
  ];
  expect(loading.y).toBeCloseTo(coast.y + 32, 0);
  expect(hills.y).toBeCloseTo(coast.y + 64, 0);
});

test("one that failed says so below its name", everywhere, async ({ page }) => {
  await open(page, "Failing");
  await part(page, "coast", "toggle").click();
  await expect(part(page, "coast", "error")).toBeVisible();
  await expect(row(page, "coast")).toHaveAccessibleName("Coast Couldn't be loaded Try again");
  await expect(row(page, "coast")).toHaveAttribute("aria-expanded", "false");
});

test.describe("with a finger", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Only Chromium has touch by CDP");
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

  test("rows are 44 px high, and a long press opens the menu", async ({ page }) => {
    await open(page, "Menu");
    const box = await boxOf(row(page, "knives"));
    expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(part(page, "knives", "menu")).toHaveCSS("opacity", "1");
    const client = await page.context().newCDPSession(page);
    const at = [{ x: box.x + 90, y: box.y + 20 }];
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at });
    await expect(page.getByRole("menuitem", { name: "About Knives" })).toBeVisible();
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(page.getByRole("menuitem", { name: "About Knives" })).toBeVisible();
    await expect(row(page, "knives")).toHaveAttribute("aria-selected", "false");
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the chosen row has an edge", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    await open(page, "Basic");
    await part(page, "knives", "label").click();
    await expect(row(page, "knives")).toHaveCSS("outline-style", "solid");
    await expect(row(page, "knives")).toHaveCSS("outline-width", "2px");
  });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tree-select");
const everywhere = { tag: "@engines" };

const field = (page: Page, name = "Plant") => page.getByRole("combobox", { name, exact: true });
const popup = (page: Page) => page.getByRole("dialog");
const search = (page: Page) => popup(page).getByRole("searchbox");
const row = (page: Page, name: string) => page.getByRole("treeitem", { name, exact: true });
const scroller = (page: Page) => page.locator("[data-slot=tree-select-scroller]");
const read = async (page: Page, id: string) =>
  JSON.parse((await page.getByTestId(id).textContent()) ?? "null");
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** The popup has faded in: from then on it has its place and its size. */
async function drawn(page: Page) {
  const moves = (element: Element) =>
    element.matches("[data-starting-style]") || element.getAnimations().length > 0;
  await expect(popup(page)).toBeVisible();
  await expect.poll(() => popup(page).evaluate(moves)).toBe(false);
}

/** Opens the popup beside the cross that empties the field. */
async function press(page: Page, name?: string) {
  await field(page, name).click({ position: { x: 12, y: 12 } });
  await drawn(page);
}

/** The row lies wholly in the part of the tree that can be seen. */
const inSight = async (page: Page, name: string) => {
  const [one, frame] = [await box(row(page, name)), await box(scroller(page))];
  return one.y >= frame.y - 1 && one.y + one.height <= frame.y + frame.height + 1;
};

test("an entry is found and chosen by the keyboard alone", everywhere, async ({ page }) => {
  await open(page, "Plants");
  await field(page).focus();
  await page.keyboard.press("Enter");
  await expect(search(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "Trees")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(row(page, "Needles")).toBeFocused();
  // Typing goes on in the search, with the first letter too.
  await page.keyboard.type("oa");
  await expect(search(page)).toHaveValue("oa");
  await expect(row(page, "Oak")).toBeVisible();
  // To the first that was found, not to the branch above it.
  await page.keyboard.press("Enter");
  await expect(row(page, "Oak")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(popup(page)).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toContainText("Oak");
  expect(await read(page, "told")).toBe("Oak");
  expect(await read(page, "sent")).toEqual([]);
});

test("the way to what is chosen is open the next time", everywhere, async ({ page }) => {
  await open(page, "Plants");
  await press(page);
  await search(page).fill("yew");
  await row(page, "Yew").click();
  await expect(popup(page)).toHaveCount(0);
  await press(page);
  await expect(row(page, "Yew")).toHaveAttribute("aria-selected", "true");
  await expect(row(page, "Ash")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "Yew")).toBeFocused();
  // Escape changes nothing and gives the focus back.
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  expect(await read(page, "told")).toBe("Yew");
});

test("ticks go up and down the tree, and into the form", everywhere, async ({ page }) => {
  await open(page, "Several");
  await press(page);
  await expect(row(page, "Needles")).toHaveAttribute("aria-checked", "mixed");
  await expect(row(page, "Trees")).toHaveAttribute("aria-checked", "mixed");
  await row(page, "Yew").click();
  await expect(row(page, "Needles")).toHaveAttribute("aria-checked", "true");
  await row(page, "Herbs").click();
  await expect(row(page, "Thyme")).toHaveAttribute("aria-checked", "true");
  await row(page, "Mint").click();
  await expect(row(page, "Herbs")).toHaveAttribute("aria-checked", "mixed");
  // It stays open for the next.
  await expect(popup(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Save" }).click();
  expect(await read(page, "sent")).toEqual(["Fir+Pine+Yew+Sage+Thyme"]);
});

test("each row has its box, chosen or not, and all stand in line", everywhere, async ({ page }) => {
  await open(page, "Rows");
  await press(page);
  const boxes = page.locator("[data-slot=tree-select-box]");
  await expect(boxes).toHaveCount(13);
  for (const one of await boxes.all()) {
    const { width, height } = await box(one);
    expect([width, height]).toEqual([16, 16]);
    expect(await one.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe("1px");
  }
  const edge = async (name: string) =>
    (await box(row(page, name).locator("[data-slot=tree-select-label]"))).x;
  expect(await edge("Fir")).toBe(await edge("Oak"));
  expect(await edge("Trees")).toBe(await edge("Moss"));
  expect(await edge("Fir")).toBeGreaterThan(await edge("Mint"));
});

test("it opens at what is chosen, and the page stays where it is", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await open(page, "FarDown");
  await field(page).evaluate((element) => element.scrollIntoView({ block: "center" }));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(100);
  await press(page);
  await expect.poll(() => inSight(page, "Bed 34")).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "Bed 34")).toBeFocused();
  await page.keyboard.press("End");
  await expect(row(page, "Bed 40")).toBeFocused();
  await expect.poll(() => inSight(page, "Bed 40")).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("ten thousand options are only drawn where they are seen", everywhere, async ({ page }) => {
  await open(page, "Thousands");
  await press(page);
  await expect(row(page, "Seed 7777")).toBeVisible();
  await expect.poll(() => inSight(page, "Seed 7777")).toBe(true);
  expect(await page.getByRole("treeitem").count()).toBeLessThan(60);
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "Seed 7777")).toBeFocused();
  for (let step = 0; step < 15; step++) await page.keyboard.press("ArrowDown");
  await expect(row(page, "Seed 7792")).toBeFocused();
  await expect.poll(() => inSight(page, "Seed 7792")).toBe(true);
  await page.keyboard.press("Home");
  await expect(row(page, "Drawer 1")).toBeFocused();
  await expect(row(page, "Drawer 1")).toHaveAttribute("aria-setsize", "100");
  await page.keyboard.press("End");
  await expect(row(page, "Seed 10000")).toBeFocused();
  await expect.poll(() => inSight(page, "Seed 10000")).toBe(true);
  // A search shows what is worth reading, and says that there is more.
  await page.keyboard.type("seed");
  await expect(popup(page)).toContainText("100 of 10,000 shown");
  await search(page).fill("seed 9999");
  await expect(page.getByRole("treeitem")).toHaveText(["Drawer 100", "Seed 9999"]);
});

test(
  "a branch is fetched when it opens, and again after a failure",
  everywhere,
  async ({ page }) => {
    await open(page, "Remote");
    await expect(field(page)).toHaveText("Harbour");
    const answer = (name: string, detail: string[] | null) =>
      page.evaluate(
        ([type, what]) => {
          window.dispatchEvent(new CustomEvent(type as string, { detail: what }));
        },
        [`answer-${name}`, detail] as const,
      );
    await press(page);
    // Pressing a branch that can't be chosen opens it.
    await row(page, "South").click();
    await expect(row(page, "South")).toHaveAttribute("aria-busy", "true");
    await answer("South", null);
    await popup(page).getByText("Not loaded. Try again").click();
    await expect(row(page, "South")).toHaveAttribute("aria-busy", "true");
    await answer("South", ["Harbour", "Market"]);
    await expect(row(page, "Harbour")).toHaveAttribute("aria-selected", "true");
    await row(page, "Market").click();
    await expect(popup(page)).toHaveCount(0);
    await expect(field(page)).toHaveText("Market");
  },
);

test("the popup keeps inside a narrow window", everywhere, async ({ page }) => {
  for (const [width, text] of [
    [320, 100],
    [320, 200],
    [240, 100],
  ] as const) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "Awkward");
    // Of the fonts that are on most computers, the one with the widest letters.
    const font = "body{font-family:Verdana,'DejaVu Sans',sans-serif}";
    await page.addStyleTag({ content: `html{font-size:${text}%}${font}` });
    const name = `${width}px, ${text}%`;
    for (const one of ["Plant", "Plants"]) {
      const { x, width: wide } = await box(field(page, one));
      expect(x, name).toBeGreaterThanOrEqual(0);
      expect(x + wide, name).toBeLessThanOrEqual(width);
    }
    await press(page);
    const frame = await box(popup(page));
    expect(frame.x, name).toBeGreaterThanOrEqual(0);
    expect(frame.x + frame.width, name).toBeLessThanOrEqual(width);
    // The names go on in the next line and not out of the tree, however deep it is.
    const room = await scroller(page).evaluate((one) => one.scrollWidth - one.clientWidth);
    expect(room, name).toBeLessThanOrEqual(0);
    const label = row(page, "The end of a long way down").locator("[data-slot=tree-select-label]");
    expect((await box(label)).width, name).toBeGreaterThan(80);
    const page2 = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(page2, name).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
  }
});

test("beside a button it takes the room that is left", everywhere, async ({ page }) => {
  await open(page, "BesideAButton");
  const other = await box(page.getByRole("button", { name: "Export" }));
  const { x, width, height } = await box(field(page));
  expect(x + width).toBeLessThanOrEqual(other.x);
  expect(width).toBeGreaterThan(200);
  expect(height).toBeLessThan(48);
});

test("from right to left the tree is the other way round", everywhere, async ({ page }) => {
  await open(page, "Several", { dir: "rtl" });
  await press(page);
  const right = async (name: string) => {
    const { x, width } = await box(row(page, name).locator("[data-slot=tree-select-label]"));
    return x + width;
  };
  expect(await right("Fir")).toBeLessThan(await right("Trees"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Home");
  await expect(row(page, "Trees")).toBeFocused();
  // The key that points to the start closes.
  await page.keyboard.press("ArrowRight");
  await expect(row(page, "Trees")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowLeft");
  await expect(row(page, "Trees")).toHaveAttribute("aria-expanded", "true");
});

for (const width of [320, 1000]) {
  test(`nothing moves when React wakes the page, at ${width}px`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const scene of ["Plants", "Several", "Awkward", "Remote"]) {
      await open(page, scene, { hydrate: "never" });
      // How many chips have room is only known in the browser. The field keeps its size all the same.
      const parts = scene === "Awkward" ? "" : ", [role=combobox] *";
      const places = () =>
        page.locator(`[role=combobox], [data-testid=below]${parts}`).evaluateAll((all) =>
          all.map((one) => {
            const { x, y, width, height } = one.getBoundingClientRect();
            return [x, y, width, height].map((side) => Math.round(side * 10) / 10).join(" ");
          }),
        );
      const asleep = await places();
      expect(asleep.length).toBeGreaterThan(3);
      await page.addScriptTag({ url: `${page.url()}.js` });
      await awake(page);
      expect(await places(), scene).toEqual(asleep);
    }
  });
}

test.describe("under a finger", () => {
  test.use({ hasTouch: true });

  test("the search waits until it is wanted", async ({ page }) => {
    await open(page, "Plants");
    await field(page).tap();
    await drawn(page);
    await expect(search(page)).not.toBeFocused();
    await expect(popup(page)).toBeFocused();
    await row(page, "Moss").tap();
    await expect(popup(page)).toHaveCount(0);
    await expect(field(page)).toHaveText("Moss");
  });
});

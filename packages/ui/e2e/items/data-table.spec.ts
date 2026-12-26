import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-table.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const table = (page: Page, name: string) => page.getByRole("table", { name });
const row = (page: Page, name: string, text: string) =>
  table(page, name).locator("tbody tr").filter({ hasText: text });
const hash = (page: Page) => page.evaluate(() => location.hash);
/** Presses in the middle of an element, whatever lies there. */
const pressAt = async (page: Page, locator: Locator, x = 0.5) => {
  await locator.scrollIntoViewIfNeeded();
  const { x: left, y, width, height } = await box(locator);
  await page.mouse.click(left + width * x, y + height / 2);
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`a row with a link opens it from every cell, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    await pressAt(page, row(page, "Links", "Ada").locator("td").nth(2));
    expect(await hash(page)).toBe("#row-2");
    // The name's cell lies above the link's surface, since it stays while the others scroll.
    await pressAt(page, row(page, "Links", "Lin").locator("th"), dir === "ltr" ? 0.95 : 0.05);
    expect(await hash(page)).toBe("#row-3");
    const container = table(page, "Links").locator("..");
    await container.evaluate((el, rtl) => el.scrollBy(rtl ? -300 : 300, 0), dir === "rtl");
    const [name, around] = [
      await box(row(page, "Links", "Tom").locator("th")),
      await box(container),
    ];
    const start =
      dir === "ltr" ? name.x - around.x : around.x + around.width - (name.x + name.width);
    // After the checkboxes, which stay with it.
    expect(start).toBeGreaterThan(20);
    expect(start).toBeLessThan(60);
    await pressAt(page, row(page, "Links", "Tom").locator("th"));
    expect(await hash(page)).toBe("#row-4");
  });
}

test("the surface of a link ends with its row", async ({ page }) => {
  await open(page);
  for (const [name, id] of [
    ["Mei", 5],
    ["Rue", 1],
    ["Lin", 3],
  ] as const) {
    await pressAt(page, row(page, "Plain", name).locator("td").first());
    expect(await hash(page)).toBe(`#plain-${id}`);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`columns stay under their names in a header of two rows, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const grouped = table(page, "Grouped");
    const heads = grouped.locator("thead th[data-pin]");
    const cells = grouped.locator("tbody tr").first().locator("[data-pin]");
    const name = (text: string) => grouped.getByRole("columnheader", { name: text, exact: true });
    const check = async () => {
      const places = await Promise.all((await cells.all()).map(box));
      expect(places).toHaveLength(5);
      const [tick, first, town, amount, menu] = places;
      for (const [head, cell] of [
        [heads.first(), tick],
        [name("Name"), first],
        [name("Town"), town],
        // The shared name is parted, so that the part above what stays does so, too.
        [name("Place").first(), town],
        [name("Amount"), amount],
        [name("Actions"), menu],
      ] as const) {
        const own = await box(head);
        expect(own.x).toBeCloseTo(cell?.x ?? 0, 0);
        expect(own.width).toBeCloseTo(cell?.width ?? 0, 0);
      }
      return places;
    };
    const before = await check();
    await grouped
      .locator("..")
      .evaluate((el, by) => el.scrollBy(by, 0), dir === "ltr" ? 300 : -300);
    await page.waitForTimeout(100);
    const after = await check();
    // Each lies a pixel over the one further out, so that no gap shows, and the widths are rounded: a pixel
    // and a half for each that is further out. Here these are none, one and two at the start, and one and
    // none at the end.
    const moved = after.map(({ x }, i) => Math.abs(x - (before[i]?.x ?? 0)));
    for (const [i, further] of [0, 1, 2, 1, 0].entries())
      expect(moved[i], moved.join(" ")).toBeLessThanOrEqual(further * 1.5 + 0.05);
  });
}

test("a link's row leaves presses on its own buttons and checkboxes alone", async ({ page }) => {
  await open(page);
  await table(page, "Links").getByRole("checkbox", { name: "Select Ada" }).click();
  await expect(table(page, "Links").getByRole("checkbox", { name: "Select Ada" })).toBeChecked();
  const edit = table(page, "Links").getByRole("button", { name: "Edit Ada" });
  await edit.scrollIntoViewIfNeeded();
  await edit.click();
  expect(await hash(page)).toBe("");
});

test("a pinned cell takes the fill of a row under the pointer", async ({ page }) => {
  await open(page);
  const pinned = row(page, "Links", "Ada").locator("th");
  const fill = () =>
    pinned.evaluate((el) => {
      const { backgroundColor, backgroundImage } = getComputedStyle(el);
      return backgroundColor + backgroundImage;
    });
  const before = await fill();
  await row(page, "Links", "Ada").locator("td").nth(2).hover();
  await expect.poll(fill).not.toBe(before);
});

test("ticks a run of rows with Shift, without marking their text", async ({ page }) => {
  await open(page);
  await table(page, "Links").getByRole("checkbox", { name: "Select Rue" }).click();
  await table(page, "Links")
    .getByRole("checkbox", { name: "Select Tom" })
    .click({ modifiers: ["Shift"] });
  await expect(table(page, "Links").locator("tbody [role=checkbox][data-checked]")).toHaveCount(4);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
});

test("a press on a row runs its action, one on its menu doesn't", async ({ page }) => {
  await open(page);
  const pressed = page.locator("#pressed");
  await pressAt(page, row(page, "Actions", "Ada").locator("td").nth(1));
  await expect(pressed).toHaveText("Ada");
  await page.getByRole("button", { name: "Menu of Lin" }).click();
  await expect(pressed).toHaveText("Ada");
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(pressed).toHaveText("deleted Lin");
  await table(page, "Actions").getByRole("button", { name: "Mei", exact: true }).press("Enter");
  await expect(pressed).toHaveText("Mei");
});

test("the head of a column of figures ends where they do, its arrow before it", async ({
  page,
}) => {
  await open(page);
  const head = table(page, "Actions").getByRole("columnheader", { name: "Amount" });
  await head.getByRole("button").click();
  await expect(head).toHaveAttribute("aria-sort", "ascending");
  const name = await box(head.locator("[data-slot=data-table-name]"));
  const arrow = await box(head.locator("svg"));
  expect(arrow.x + arrow.width).toBeLessThanOrEqual(name.x);
  const end = await row(page, "Actions", "Ada")
    .locator("td")
    .nth(1)
    .evaluate((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getBoundingClientRect().right;
    });
  expect(Math.abs(name.x + name.width - end)).toBeLessThan(1.5);
});

test("one row of a table with radio buttons is chosen by arrow keys", async ({ page }) => {
  await open(page);
  await table(page, "Single").getByRole("radio", { name: "Select Ada" }).click();
  await page.keyboard.press("ArrowDown");
  await expect(table(page, "Single").getByRole("radio", { name: "Select Lin" })).toBeChecked();
  await expect(row(page, "Single", "Lin")).toHaveAttribute("data-selected", "true");
  // With the focus on the box that scrolls, they scroll it and choose nothing.
  const scroller = table(page, "Single").locator("..");
  await scroller.focus();
  await expect(scroller).toBeFocused();
  const before = await scroller.evaluate((el) => el.scrollTop);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  await expect(table(page, "Single").getByRole("radio", { name: "Select Lin" })).toBeChecked();
});

test("keeps its place while it loads", async ({ page }) => {
  await open(page);
  const states = page.locator("#states");
  const body = table(page, "States").locator("tbody");
  const press = (name: string) => states.getByRole("button", { name, exact: true }).click();
  /** Where the rows stand in the table's own box, however far the page has scrolled. */
  const place = async () => {
    const [rows, around] = [await box(body), await box(table(page, "States").locator(".."))];
    return { top: rows.y - around.y, height: rows.height, width: rows.width };
  };
  const ready = await place();
  await press("first");
  // Five grey rows, as high as the five that come.
  await expect(body.locator("tr[data-loading]")).toHaveCount(5);
  expect(Math.abs((await place()).height - ready.height)).toBeLessThan(1);
  await press("ready");
  await press("again");
  await expect(body).toHaveCSS("opacity", "0.6");
  const again = await place();
  expect(again.top).toBeCloseTo(ready.top, 1);
  expect(again.height).toBeCloseTo(ready.height, 1);
  const light = await table(page, "States")
    .locator("thead")
    .evaluate((el) => {
      const { height, animationName, width } = getComputedStyle(el, "::after");
      return { height, animationName, width: Number.parseFloat(width) };
    });
  expect(light).toMatchObject({ height: "2px", animationName: "glowyx-data-table" });
  expect(light.width).toBeCloseTo(ready.width, 0);
});

test("a message is as wide as what can be seen of a wide table", async ({ page }) => {
  await open(page);
  const states = page.locator("#states");
  await states.getByRole("button", { name: "empty", exact: true }).click();
  const message = states.locator("[data-slot=data-table-message]");
  await expect(message).toHaveText("Nothing here yet");
  const container = table(page, "States").locator("..");
  const [around, own] = [await box(container), await box(message)];
  expect(own.x).toBeCloseTo(around.x, 0);
  expect(own.width).toBeCloseTo(around.width, 0);
  await container.evaluate((el) => el.scrollBy(200, 0));
  expect((await box(message)).x).toBeCloseTo(around.x, 0);
});

test("the focus stays near when the button it was on goes", async ({ page }) => {
  await open(page);
  const states = page.locator("#states");
  const isIn = () => states.evaluate((el) => el.contains(document.activeElement));
  // All by keyboard: after a click Firefox shows no focus, and one that doesn't show isn't handed on.
  await states.getByRole("button", { name: "search", exact: true }).press("Enter");
  await states.getByRole("button", { name: "Clear filters" }).press("Enter");
  await expect(table(page, "States").locator("tbody tr")).toHaveCount(5);
  expect(await isIn()).toBe(true);
  await states.getByRole("button", { name: "error", exact: true }).press("Enter");
  await states.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(states.getByRole("alert")).toHaveCount(0);
  expect(await isIn()).toBe(true);
});

test("a row that its own menu deletes leaves the focus in the row after it", async ({ page }) => {
  await open(page);
  for (const [name, next] of [
    ["Lin", "Tom"],
    ["Mei", "Tom"],
  ] as const) {
    await page.getByRole("button", { name: `Menu of ${name}` }).press("Enter");
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(row(page, "Actions", name)).toHaveCount(0);
    await expect(page.getByRole("button", { name: `Menu of ${next}` })).toBeFocused();
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the light stands still", async ({ page }) => {
    await open(page);
    await page.locator("#states").getByRole("button", { name: "again", exact: true }).click();
    const name = await table(page, "States")
      .locator("thead")
      .evaluate((el) => getComputedStyle(el, "::after").animationName);
    expect(name).toBe("none");
  });
});

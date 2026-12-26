import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("filter-bar");
const everywhere = { tag: "@engines" };

const bar = (page: Page) => page.getByTestId("bar");
const chips = (page: Page) => page.locator("[data-slot=filter-chip]");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const option = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const popup = (page: Page) => page.getByRole("dialog");
const told = async (page: Page) =>
  JSON.parse((await page.getByTestId("told").textContent()) ?? "null");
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

/** What reaches out of the row, by its slot. */
const sticksOut = (page: Page) =>
  bar(page).evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return [...element.querySelectorAll("[data-slot]")]
      .filter((one) => {
        const at = one.getBoundingClientRect();
        // What is only for screen readers has a place of 1px.
        return at.width > 1 && (at.left < left - 0.5 || at.right > right + 0.5);
      })
      .map((one) => (one as HTMLElement).dataset.slot);
  });

test("a filter is added by the keyboard alone", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await button(page, "Filter").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox", { name: "Filter" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox", { name: "Status" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(chips(page)).toHaveText(["StatusisWaiting or Paid"]);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(button(page, "Filter")).toBeFocused();
  expect(await told(page)).toEqual([
    { field: "status", operator: "is", value: ["Waiting", "Paid"] },
  ]);
});

test("the popup stays where it is while its chip comes and grows", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await button(page, "Filter").click();
  await option(page, "Status").click();
  await drawn(page);
  const before = await box(popup(page));
  const add = await box(button(page, "Filter"));
  for (const name of ["Open", "Waiting", "Paid"]) await option(page, name).click();
  await expect(chips(page)).toHaveText(["Statusis any of3 chosen"]);
  // The button has been pushed on, and the popup hasn't followed it.
  expect((await box(button(page, "Filter"))).x).toBeGreaterThan(add.x + 50);
  const after = await box(popup(page));
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeCloseTo(before.y, 0);
});

test("each part of a chip opens the popup below itself", everywhere, async ({ page }) => {
  await open(page, "Invoices");
  for (const name of ["Change value: Open", "Change operator: contains", "Change value: 100"]) {
    await button(page, name).click();
    await drawn(page);
    const [part, below] = [await box(button(page, name)), await box(popup(page))];
    expect(below.y).toBeGreaterThanOrEqual(part.y + part.height - 1);
    expect(below.y).toBeLessThan(part.y + part.height + 16);
    expect(Math.abs(below.x - part.x)).toBeLessThan(12);
    await page.keyboard.press("Escape");
    await expect(popup(page)).toHaveCount(0);
    await expect(button(page, name)).toBeFocused();
  }
});

test("one press leads from the popup of a chip to another", everywhere, async ({ page }) => {
  await open(page, "Invoices");
  await button(page, "Change value: Open").click();
  await option(page, "Late").click();
  await button(page, "Change value: 100").click();
  await expect(popup(page)).toContainText("Total");
  await expect(popup(page).getByRole("textbox")).toBeFocused();
  await page.keyboard.type("250");
  await page.keyboard.press("Enter");
  await expect(popup(page)).toHaveCount(0);
  expect((await told(page)).map(({ value }: { value: unknown }) => value)).toEqual([
    ["Open", "Late"],
    "Ana",
    250,
  ]);
});

test(
  "a range takes both ends, in either order, and never sends the form",
  everywhere,
  async ({ page }) => {
    await open(page, "Empty");
    await button(page, "Filter").click();
    await option(page, "Total").click();
    await page.getByRole("combobox", { name: "Total: Condition" }).selectOption("between");
    await page.getByRole("textbox", { name: "From" }).fill("900");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "To" })).toBeFocused();
    await page.keyboard.type("20");
    await page.keyboard.press("Enter");
    await expect(popup(page)).toHaveCount(0);
    await expect(chips(page)).toHaveText(["Totalis between20 and 900"]);
    await expect(page.getByTestId("below")).toContainText("Sent 0 times.");
  },
);

test("a day comes from the browser's own field", everywhere, async ({ page }) => {
  await open(page, "Empty");
  await button(page, "Filter").click();
  await option(page, "Due").click();
  await expect(popup(page).locator("input[type=date]")).toBeFocused();
  await popup(page).locator("input[type=date]").fill("2026-12-24");
  await expect(chips(page)).toHaveText(["Dueis24 Dec 2026"]);
  expect(await told(page)).toEqual([{ field: "due", operator: "is", value: "2026-12-24" }]);
});

test(
  "Escape gives back what was there, and the next press counts",
  everywhere,
  async ({ page }) => {
    await open(page, "Invoices");
    await button(page, "Change value: Ana").click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("Ben");
    await expect(button(page, "Change value: Ben")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Change value: Ana")).toBeVisible();
    await button(page, "Remove filter: Status").click();
    await expect(chips(page)).toHaveCount(2);
    await expect(button(page, "Remove filter: Customer")).toBeFocused();
  },
);

test("the focus stays in the bar until the last filter has gone", everywhere, async ({ page }) => {
  await open(page, "Invoices");
  await button(page, "Remove filter: Status").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove filter: Customer")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove filter: Total")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Filter")).toBeFocused();
  await expect(button(page, "Clear all")).toHaveCount(0);
  expect(await told(page)).toEqual([]);
});

test("nothing sticks out, however narrow it is", everywhere, async ({ page }) => {
  for (const width of [1000, 320, 220]) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "Awkward");
    expect(await sticksOut(page), `${width}px`).toEqual([]);
    // What is cut still leaves room for its cross.
    const cross = button(page, "Remove filter: constructor");
    expect((await box(cross)).width).toBeGreaterThan(20);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Awkward");
  await page.addStyleTag({ content: "html{font-size:200%}" });
  expect(await sticksOut(page)).toEqual([]);
  await button(page, "Change value: شركة النور").click();
  await drawn(page);
  const { x, width } = await box(popup(page));
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(320);
});

test(
  "a chip that is wider than the row goes on in a second line, with all its words",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "Invoices");
    const chip = page.getByRole("group", { name: "Customer contains Ana" });
    const { height } = await box(chip);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    expect((await box(chip)).height).toBeGreaterThan(height * 3);
    expect(await sticksOut(page)).toEqual([]);
    const cut = await bar(page).evaluate((element) =>
      [...element.querySelectorAll(".truncate")]
        .filter(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth)
        .map(({ textContent }) => textContent),
    );
    expect(cut).toEqual([]);
  },
);

test("beside a button it takes the room that is left", everywhere, async ({ page }) => {
  await open(page, "BesideAButton");
  const other = await box(button(page, "Export"));
  const { x, width, height } = await box(bar(page));
  expect(x + width).toBeLessThanOrEqual(other.x);
  // The chips have gone on in the next line.
  expect(height).toBeGreaterThan(60);
  expect(await sticksOut(page)).toEqual([]);
});

test(
  "a row that scrolls brings the chip with the focus into sight",
  everywhere,
  async ({ page }) => {
    await open(page, "Scroll");
    const { x, width, height } = await box(bar(page));
    expect(height).toBeLessThan(48);
    const last = button(page, "Clear all");
    expect((await box(last)).x).toBeGreaterThan(x + width);
    await last.focus();
    await expect.poll(async () => (await box(last)).x).toBeLessThan(x + width - 20);
    // Nor does a new filter make the row higher.
    await button(page, "Remove filter: Status").focus();
    await expect
      .poll(async () => (await box(button(page, "Remove filter: Status"))).x)
      .toBeGreaterThanOrEqual(x - 1);
    expect((await box(bar(page))).height).toBeCloseTo(height, 0);
  },
);

test("from right to left the popup hangs at the other side", everywhere, async ({ page }) => {
  await open(page, "Invoices", { dir: "rtl" });
  await button(page, "Change value: 100").click();
  await drawn(page);
  const [part, below] = [await box(button(page, "Change value: 100")), await box(popup(page))];
  expect(Math.abs(below.x + below.width - part.x - part.width)).toBeLessThan(12);
});

for (const width of [320, 1000]) {
  test(`nothing moves when React wakes the page, at ${width}px`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const scene of ["Invoices", "Scroll", "Awkward"]) {
      await open(page, scene, { hydrate: "never" });
      const places = () =>
        page.locator("[data-slot^=filter-], [data-testid=below]").evaluateAll((all) =>
          all.map((one) => {
            const { x, y, width, height } = one.getBoundingClientRect();
            return [x, y, width, height].map((side) => Math.round(side * 10) / 10).join(" ");
          }),
        );
      const asleep = await places();
      expect(asleep.length).toBeGreaterThan(5);
      await page.addScriptTag({ url: `${page.url()}.js` });
      await awake(page);
      expect(await places(), scene).toEqual(asleep);
    }
  });
}

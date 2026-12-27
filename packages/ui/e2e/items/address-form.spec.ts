import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/address-form.fixture");

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const country = (page: Page) => page.getByRole("combobox", { name: "Country" });
const street = (page: Page) => page.getByRole("combobox", { name: "Address" });
const box = (page: Page, part: string) =>
  page
    .locator(`[data-part=${part}]`)
    .evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect);

/** Writes it and goes on: while the list of the search is open, the rest is hidden from screen readers. */
async function writeStreet(page: Page, text: string) {
  await street(page).fill(text);
  await page.keyboard.press("Tab");
}

async function choose(page: Page, name: string) {
  await country(page).fill(name.slice(0, 4));
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await expect(country(page)).toHaveValue(name);
}

test("another country: the text stays, and the focus on the country", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  await writeStreet(page, "Mill Lane 1");
  await field(page, "City").fill("Springfield");
  await choose(page, "United States");
  await expect(country(page)).toBeFocused();
  await expect(street(page)).toHaveValue("Mill Lane 1");
  await expect(field(page, "City")).toHaveValue("Springfield");
  // City, state and ZIP code are one line there.
  const [city, state, code] = await Promise.all([
    box(page, "city"),
    box(page, "region"),
    box(page, "postalCode"),
  ]);
  expect(state.left).toBeGreaterThan(city.right);
  expect(code.left).toBeGreaterThan(state.right);
  await page.getByRole("combobox", { name: "State" }).selectOption("Illinois");
  await field(page, "ZIP code").fill("62701");
  await page.getByRole("button", { name: "Send" }).click();
  const sent = new URLSearchParams((await page.locator("output").textContent()) ?? "");
  expect([...sent].filter(([, value]) => value)).toEqual(
    expect.arrayContaining([
      ["to.country", "US"],
      ["to.name", "Ana Reyes"],
      ["to.line1", "Mill Lane 1"],
      ["to.city", "Springfield"],
      ["to.region", "IL"],
      ["to.postalCode", "62701"],
    ]),
  );
});

test("a field that moves keeps the focus and the place of the caret", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const code = field(page, "Postcode");
  await code.fill("62701");
  await code.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 2));
  // Before the city in Germany, and after it in the United States.
  expect((await box(page, "postalCode")).left).toBeLessThan((await box(page, "city")).left);
  await page
    .getByRole("button", { name: "America" })
    .evaluate((button: HTMLButtonElement) => button.click());
  const moved = field(page, "ZIP code");
  await expect(moved).toBeFocused();
  await expect
    .poll(async () => (await box(page, "city")).left)
    .toBeLessThan((await box(page, "postalCode")).left);
  await page.keyboard.type("9");
  await expect(moved).toHaveValue("629701");
});

test("controls beside each other stand on one line, with labels of any height", async ({
  page,
}) => {
  await openPage(page, { host: "[data-slot=address-form]{max-width:26rem}" });
  await choose(page, "Canada");
  const controls = await page
    .locator("[data-part=city] input, [data-part=region] select, [data-part=postalCode] input")
    .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().top)));
  expect(controls).toHaveLength(3);
  // The select has a frame around it, a pixel wider on each side.
  expect(Math.max(...controls) - Math.min(...controls)).toBeLessThanOrEqual(1);
});

test("on a phone they stand below each other, and nothing scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPage(page);
  await choose(page, "United States");
  const parts = ["line1", "city", "region", "postalCode"];
  const boxes = await Promise.all(parts.map((part) => box(page, part)));
  for (const [i, below] of boxes.slice(1).entries()) {
    expect(below.top).toBeGreaterThanOrEqual(boxes[i]?.bottom ?? 0);
    expect(below.width).toBe(boxes[0]?.width);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("at 200 % text on a phone the words for a second line break, and the form keeps its width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPage(page);
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  const more = page.locator("[data-slot=address-form-add-line]");
  await expect(more).toBeVisible();
  const { left, right } = await more.evaluate((element) =>
    element.getBoundingClientRect().toJSON(),
  );
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(320);
  const form = page.locator("form").first();
  expect(await form.evaluate((it) => it.scrollWidth - it.clientWidth)).toBe(0);
});

test("the press that leaves a strange postcode still meets its button", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page, { host: "[data-slot=address-form]{max-width:26rem}" });
  await writeStreet(page, "Hauptstr. 5");
  await field(page, "City").fill("Berlin");
  await field(page, "Postcode").fill("1011");
  await expect(page.getByText("For example 10115")).toBeVisible();
  // Slowly, as a hand does it: down, a while, up.
  await page.getByRole("button", { name: "Send" }).click({ delay: 120 });
  await expect(page.locator("output")).toContainText("to.postalCode=1011");
  await expect(page.getByText("It usually looks like 10115. Is this right?")).toBeVisible();
});

test("the folded line is in the page for a browser that fills in, and opens then", async ({
  page,
}) => {
  await openPage(page);
  const line = page.locator("input[name='to.line2']");
  // As large as the others, though nobody sees it: a browser passes over what is too small.
  const size = await line.boundingBox();
  expect(size?.width).toBeGreaterThan(100);
  expect(size?.height).toBeGreaterThan(20);
  const below = async () => (await box(page, "postalCode")).top;
  const before = await below();
  await line.evaluate((input: HTMLInputElement) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
      input,
      "2nd floor",
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.getByRole("button", { name: /Add flat/ })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: /Flat, floor/ })).toHaveValue("2nd floor");
  expect(await below()).toBeGreaterThan(before);
});

test("the search with the keyboard alone", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  await street(page).focus();
  await page.keyboard.type("Haupt");
  await expect(page.getByRole("option")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  // One more would empty the field in most lists of this kind.
  await page.keyboard.press("Escape");
  await expect(street(page)).toHaveValue("Haupt");
  await page.keyboard.type("s");
  await expect(page.getByRole("option")).toHaveCount(3);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(street(page)).toHaveValue("Hauptstr. 5");
  await expect(field(page, "City")).toHaveValue("Zürich");
  await expect(country(page)).toHaveValue("Switzerland");
  // Enter took the address and didn't send the form.
  await expect(page.locator("output")).toBeEmpty();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /Add flat/ })).toBeFocused();
});

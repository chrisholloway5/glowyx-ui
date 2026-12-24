import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-field.fixture");

const part = (field: Locator, type: string) => field.locator(`[data-type=${type}] input`);
const left = async (at: Locator) => (await at.boundingBox())?.x ?? Number.NaN;

test("the label leads to the first part, digits move on, and Enter sends the whole year", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const field = page.getByTestId("day");
  await page.getByText("Day", { exact: true }).click();
  await expect(part(field, "day")).toBeFocused();
  await page.keyboard.type("2412");
  await expect(part(field, "year")).toBeFocused();
  await page.keyboard.type("26");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("2026-12-24");
});

test("text that comes whole, as a phone's keyboard sends it, is read", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const field = page.getByTestId("day");
  await part(field, "day").focus();
  for (const text of ["24", "12", "2026"]) await page.keyboard.insertText(text);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-24");
});

test("a press beside the parts focuses one of them", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const field = page.getByTestId("day");
  const frame = field.locator("[data-slot=date-field]");
  const box = await frame.boundingBox();
  await frame.click({ position: { x: (box?.width ?? 0) - 12, y: (box?.height ?? 0) / 2 } });
  await expect(field.locator("input:focus")).toHaveCount(1);
});

test("the arrow keys go where they point, in a date and in a time on a right-to-left page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const [id, types] of [
    ["ar", ["day", "month", "year"]],
    ["he", ["hour", "minute"]],
  ] as const) {
    const parts = types.map((type) => part(page.getByTestId(id), type));
    const places = await Promise.all(parts.map(left));
    const order = parts
      .map((at, i) => ({ at, x: places[i] ?? 0 }))
      .sort((a, b) => a.x - b.x)
      .map(({ at }) => at);
    await order[0]?.focus();
    for (const at of order.slice(1)) {
      await page.keyboard.press("ArrowRight");
      await expect(at).toBeFocused();
    }
    for (const at of order.slice(0, -1).reverse()) {
      await page.keyboard.press("ArrowLeft");
      await expect(at).toBeFocused();
    }
  }
  // The time itself is read from the left, on such a page too.
  const he = page.getByTestId("he");
  expect(await left(part(he, "hour"))).toBeLessThan(await left(part(he, "minute")));
});

test("another digit doesn't move the parts behind it", async ({ page }) => {
  await open(page);
  const field = page.getByTestId("narrow");
  const day = part(field, "day");
  const before = await left(part(field, "year"));
  await day.focus();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("ArrowDown");
    expect(Math.abs((await left(part(field, "year"))) - before)).toBeLessThan(0.5);
  }
});

test("a date and a time take a second line where one is too short", async ({ page }) => {
  await open(page);
  const field = page.getByTestId("narrow");
  const date = await part(field, "month").boundingBox();
  const time = await part(field, "hour").boundingBox();
  expect(time?.y).toBeGreaterThan((date?.y ?? 0) + 10);
  expect(await field.evaluate((at) => at.scrollWidth <= at.clientWidth)).toBe(true);
});

test("the parts of a date take a second line before they leave a very narrow field", async ({
  page,
}) => {
  await open(page);
  const field = page.getByTestId("narrow");
  await field.evaluate((at) => {
    (at.parentElement as HTMLElement).style.width = "90px";
  });
  const frame = await field.boundingBox();
  const year = await part(field, "year").boundingBox();
  const right = (box: typeof frame) => (box?.x ?? Number.NaN) + (box?.width ?? 0);
  expect(right(year)).toBeLessThan(right(frame));
});

import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/number-text.fixture");

/** Where the first piece of `text` stands in what is seen of the number. */
const left = (number: Locator, text: string) =>
  number.evaluate((element, text) => {
    const seen = element.querySelector("[aria-hidden=true]") ?? element;
    const node = seen.firstChild as Text;
    const start = node.data.indexOf(text);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + text.length);
    return range.getBoundingClientRect().left;
  }, text);

test("a number keeps its own direction in a right-to-left page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const minus = page.getByTestId("minus");
  expect(await left(minus, "\u2212")).toBeLessThan(await left(minus, "5"));
  const unit = page.getByTestId("unit");
  expect(await left(unit, "12")).toBeLessThan(await left(unit, "km"));
});

test("a Hebrew unit stands left of its number in a left-to-right page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const hebrew = page.getByTestId("hebrew");
  expect(await left(hebrew, "ק")).toBeLessThan(await left(hebrew, "12"));
  const minus = page.getByTestId("hebrew-minus");
  expect(await left(minus, "ק")).toBeLessThan(await left(minus, "\u2212"));
  expect(await left(minus, "\u2212")).toBeLessThan(await left(minus, "12"));
});

test("a number never breaks, not even before or in its unit", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const lines = await page
    .getByTestId("narrow")
    .locator("[data-slot=number-text-value]")
    .evaluate((element) => element.getClientRects().length);
  expect(lines).toBe(1);
});

test("copying takes what is seen, and a screen reader gets the full number", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const sentence = page.getByTestId("sentence");
  await expect(sentence).toMatchAriaSnapshot("- paragraph: 1,284,000 steps");
  const copied = await sentence.evaluate((element) => {
    const selection = getSelection();
    selection?.selectAllChildren(element);
    return selection?.toString();
  });
  expect(copied).toBe("1.3M steps");
});

test("the browser's own Intl is exact and writes no minus before a zero", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("exact")).toHaveText(
    "−12,345,678,901,234,567,890.25, 0.00, 1M999,950, 976.5 KiB, 3 kWh",
  );
});

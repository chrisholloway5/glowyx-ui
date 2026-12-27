import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture(
  "../items/use-text-finder.fixture",
  ".text{--glowyx-text-finder-now-fill:rgb(1,2,3)}",
);

const said = (page: Page) => page.locator("output");
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

/** What is marked, by the end of the highlight's name: all places, or the present one. */
const marked = (page: Page, isPresent: boolean) =>
  page.evaluate(
    (isPresent) =>
      [...CSS.highlights]
        .filter(([name]) => name.endsWith("-now") === isPresent)
        .flatMap(([, places]) => [...places].map(String)),
    isPresent,
  );

/** Where the present place stands in a box, and whether all of it is in view there. */
const present = (page: Page, box: string) =>
  page.getByTestId(box).evaluate((element) => {
    const [, places] = [...CSS.highlights].find(([name]) => name.endsWith("-now")) ?? [];
    const [place] = [...(places ?? [])] as Range[];
    const rect = place?.getBoundingClientRect();
    const frame = element.getBoundingClientRect();
    if (!rect) return null;
    return (
      rect.top >= Math.max(0, frame.top) &&
      rect.bottom <= Math.min(innerHeight, frame.bottom) &&
      rect.left >= frame.left &&
      rect.right <= frame.right
    );
  });

test("marks what people see, and nothing else", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // Neither the two invisible ones nor the one in the closed part.
  await expect(said(page)).toHaveText("1 of 3");
  expect(await marked(page, false)).toEqual(["plum", "plum"]);
  expect(await marked(page, true)).toEqual(["plum"]);
  await press(page, "Fold");
  await expect(said(page)).toHaveText("1 of 4");
  // The elements are as they were.
  await expect(page.getByTestId("box").locator("mark")).toHaveCount(0);
});

test("brings each place into view in all boxes around it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // Not for the query that was there from the start.
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await press(page, "Next");
  await expect(said(page)).toHaveText("2 of 3");
  expect(await present(page, "box")).toBe(true);
  await press(page, "Next");
  await expect(said(page)).toHaveText("3 of 3");
  expect(await present(page, "box")).toBe(true);
  expect(await present(page, "wide")).toBe(true);
  // Round to the first, and what is in view moves nothing.
  await press(page, "Next");
  await expect(said(page)).toHaveText("1 of 3");
  expect(await present(page, "box")).toBe(true);
});

test("scrolls to the first place of a new query", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByLabel("Find").fill("line 35");
  await expect(said(page)).toHaveText("1 of 1");
  expect(await present(page, "box")).toBe(true);
  await expect(page.getByLabel("Find")).toBeFocused();
});

test("draws the marks, in colours of your own too", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await press(page, "Next");
  const box = page.getByTestId("box");
  const withMarks = await box.screenshot();
  await page.getByLabel("Find").evaluate((field: HTMLInputElement) => {
    // Without a scroll, which filling the field would do.
    field.focus({ preventScroll: true });
    CSS.highlights.clear();
  });
  expect((await box.screenshot()).equals(withMarks)).toBe(false);
});

test("paints the place that was the present one as all others again", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // All in the first line, so nothing scrolls.
  await page.getByLabel("Find").fill("a");
  await expect(said(page)).toHaveText(/^1 of/);
  const box = page.getByTestId("box");
  const first = await box.screenshot();
  await press(page, "Next");
  await expect(said(page)).toHaveText(/^2 of/);
  expect((await box.screenshot()).equals(first)).toBe(false);
  await press(page, "Previous");
  await expect(said(page)).toHaveText(/^1 of/);
  expect((await box.screenshot()).equals(first)).toBe(true);
});

test("takes the colour of the element for the present one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("box");
  const dark = await box.screenshot();
  // WebKit doesn't tell the style of a highlight, so it is looked at.
  await box.evaluate((element) =>
    element.style.setProperty("--glowyx-text-finder-now-fill", "rgb(255,0,0)"),
  );
  expect((await box.screenshot()).equals(dark)).toBe(false);
});

import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/button-group.fixture");
const errors: string[] = [];

test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(String(error)));
});
test.afterEach(() => expect(errors).toEqual([]));

const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

interface Part {
  /** Its corners as drawn, in reading order from the top at the start: "round" or "square". */
  corners: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The parts that can be seen, in the order they are written. */
const parts = (page: Page, name: string): Promise<Part[]> =>
  group(page, name).evaluate((element) => {
    const seen = "[data-slot=button], [data-slot=popover-trigger], [data-slot=input], ";
    const fields =
      "[data-slot=button-group-text], [data-slot=select-trigger], [data-slot=number-field]";
    return [...element.querySelectorAll(seen + fields)].map((part) => {
      const s = getComputedStyle(part);
      const { left, right, top, bottom } = part.getBoundingClientRect();
      const corners = [
        s.borderStartStartRadius,
        s.borderStartEndRadius,
        s.borderEndEndRadius,
        s.borderEndStartRadius,
      ].map((radius) => (Number.parseFloat(radius) > 0 ? "round" : "square"));
      return { corners: corners.join(" "), left, right, top, bottom };
    });
  });
const corners = async (page: Page, name: string) =>
  (await parts(page, name)).map((part) => part.corners);

const first = "round square square round";
const middle = "square square square square";
const last = "square round round square";
const whole = "round round round round";

const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((box, px) => {
    box.style.width = `${px}px`;
  }, width);

test("only the outer corners are round, whatever stands around a part", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  expect(await corners(page, "Plain")).toEqual([first, middle, last]);
  expect(await corners(page, "Wrapped")).toEqual([first, middle, middle, last]);
  expect(await corners(page, "Filled")).toEqual([first, last]);
  expect(await corners(page, "Field")).toEqual([first, middle, last]);
  expect(await corners(page, "Select")).toEqual([first, last]);
  expect(await corners(page, "Single")).toEqual([whole]);
  expect(await corners(page, "Inner")).toEqual([first, last]);
  expect(await corners(page, "Down")).toEqual([
    "round round square square",
    middle,
    "square square round round",
  ]);
});

test("an open popup, which puts hidden elements beside its button, changes no corner", async ({
  page,
}) => {
  await openPage(page);
  const before = await parts(page, "Popups");
  expect(before.map((part) => part.corners)).toEqual([first, middle, last]);
  for (const name of ["One", "Two", "Three"]) {
    const button = group(page, "Popups").getByRole("button", { name });
    await button.click();
    await expect(page.getByRole("dialog", { name })).toBeVisible();
    expect(await parts(page, "Popups"), `${name} is open`).toEqual(before);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name })).toBeHidden();
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`neighbours share one border, ${dir}`, async ({ page }) => {
    await openPage(page, { dir });
    for (const name of ["Plain", "Wrapped", "Field", "Select"]) {
      const all = await parts(page, name);
      all.slice(1).forEach((part, i) => {
        const before = all[i] as Part;
        const overlap = dir === "ltr" ? before.right - part.left : part.right - before.left;
        expect(overlap, `${name}, part ${i + 2}`).toBeCloseTo(1, 1);
        expect(part.top).toBe(before.top);
        expect(part.bottom, `${name}, part ${i + 2}`).toBe(before.bottom);
      });
    }
    const down = await parts(page, "Down");
    expect((down[0] as Part).bottom - (down[1] as Part).top).toBeCloseTo(1, 1);
    expect(new Set(down.map((part) => part.right - part.left)).size).toBe(1);
  });
}

test("the part with the focus lies over both neighbours", async ({ page }) => {
  await openPage(page);
  const two = group(page, "Wrapped").getByRole("button", { name: "Two" });
  /** What is drawn on top of the shared line at the button's start and at its end. */
  const onTop = () =>
    two.evaluate((button) => {
      const { left, right, top, height } = button.getBoundingClientRect();
      return [left + 0.5, right - 0.5].map(
        (x) => document.elementFromPoint(x, top + height / 2)?.textContent,
      );
    });
  expect(await onTop()).toEqual(["Two", "Three"]);
  await two.focus();
  expect(await onTop()).toEqual(["Two", "Two"]);
});

test("without the room for one line the parts come apart, and join again with it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  await setWidth(page, 190);
  await expect.poll(() => corners(page, "Plain")).toEqual([whole, whole, whole]);
  const [one, two, three] = (await parts(page, "Plain")) as [Part, Part, Part];
  expect(two.left - one.right).toBeCloseTo(6, 1);
  expect(three.top - one.bottom).toBeCloseTo(6, 1);
  expect(three.left).toBe(one.left);
  await setWidth(page, 600);
  await expect.poll(() => corners(page, "Plain")).toEqual([first, middle, last]);
  // Exactly as wide as the joined parts: they fit, and stay as they are.
  const [from, , to] = (await parts(page, "Plain")) as [Part, Part, Part];
  await setWidth(page, Math.ceil(to.right - from.left));
  await page.waitForTimeout(100);
  expect(await corners(page, "Plain")).toEqual([first, middle, last]);
});

test("a separator goes when the filled buttons come apart", async ({ page }) => {
  await openPage(page);
  // Two short words fit into 60 px in some fonts.
  const line = group(page, "Filled").locator("[data-slot=button-group-separator]");
  await expect(line).toHaveCount(1);
  await setWidth(page, 40);
  await expect(line).toHaveCount(0);
  await setWidth(page, 600);
  await expect(line).toHaveCount(1);
});

test("a field takes the room that is left, and buttons keep their width", async ({ page }) => {
  await openPage(page);
  await setWidth(page, 600);
  const wide = (await parts(page, "Field")) as [Part, Part, Part];
  expect(wide[2].right - wide[0].left).toBeCloseTo(600, 0);
  await setWidth(page, 320);
  const narrow = (await parts(page, "Field")) as [Part, Part, Part];
  expect(narrow[2].right - narrow[0].left).toBeCloseTo(320, 0);
  expect(narrow[2].right - narrow[2].left).toBeCloseTo(wide[2].right - wide[2].left, 1);
  // The input would be left with less than 128px.
  await setWidth(page, 200);
  await expect.poll(() => corners(page, "Field")).toEqual([whole, whole, whole]);
});

test("a field with a width of its own keeps it", async ({ page }) => {
  await openPage(page);
  const [input, button] = (await parts(page, "Short field")) as [Part, Part];
  expect(input.right - input.left).toBeCloseTo(64, 1);
  expect(button.left).toBeCloseTo(input.right - 1, 1);
});

test("groups in a joined group stand apart, each with its own shape", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  expect(await corners(page, "Nested first")).toEqual([first, last]);
  expect(await corners(page, "Nested down")).toEqual([
    "round round square square",
    "square square round round",
  ]);
  const all = (await parts(page, "Nested")) as [Part, Part, Part, Part, Part];
  expect(all[1].left).toBeCloseTo(all[0].right - 1, 1);
  expect(all[2].left).toBeCloseTo(all[1].right + 6, 1);
  expect(all[3].left).toBe(all[2].left);
  expect(all[4].left).toBeCloseTo(all[2].right + 6, 1);
  expect(all[4].corners).toBe(whole);
});

test("a margin of the caller's own doesn't set the group moving to and fro", async ({ page }) => {
  await openPage(page);
  expect(await corners(page, "Pulled")).toEqual([first, last]);
});

test("a scrolling group stays one line, and the page doesn't scroll", async ({ page }) => {
  await openPage(page);
  await setWidth(page, 180);
  expect(await corners(page, "Scrolling")).toEqual([first, middle, last]);
  const all = await parts(page, "Scrolling");
  expect(new Set(all.map((part) => part.top)).size).toBe(1);
  await page.keyboard.press("Tab");
  await group(page, "Scrolling").getByRole("button", { name: "The third" }).focus();
  const { right } = (await parts(page, "Scrolling"))[2] as Part;
  // In view, with its ring.
  expect(right).toBeLessThanOrEqual(8 + 180 + 1.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

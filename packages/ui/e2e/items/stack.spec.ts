import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { fixture } from "../support.js";

const open = fixture("../items/stack.fixture");

const box = (page: Page, name: string) =>
  page.getByTestId(name, { exact: true }).evaluate((el) => {
    const { x, y, right, bottom, width, height } = el.getBoundingClientRect();
    return { x, y, right, bottom, width, height };
  });
const css = (page: Page, name: string, property: string) =>
  page
    .getByTestId(name, { exact: true })
    .evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), property);

test.describe("at 320 px", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test("one long word in a row doesn't widen the page", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    const word = await page.getByText(/^w+$/).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().right;
    });
    expect(word).toBeLessThanOrEqual(320 - 24);
    // An icon beside it keeps its size, and beside a long text too.
    expect((await box(page, "icon")).width).toBe(16);
    expect((await box(page, "icon beside text")).width).toBe(16);
  });

  test("a row by width is a column on a phone", async ({ page }) => {
    await open(page);
    const [one, two] = [await box(page, "by width 1"), await box(page, "by width 2")];
    expect(two.x).toBe(one.x);
    expect(two.y - one.bottom).toBe(4);
  });
});

test("direction and gap change at the width that was given", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 800 });
  await open(page);
  const first = await box(page, "by width 1");
  const second = await box(page, "by width 2");
  expect(second.y).toBe(first.y);
  expect(second.x - first.right).toBe(12);
  // The Stack inside keeps its own direction and gap.
  const [one, two] = [await box(page, "nested 1"), await box(page, "nested 2")];
  expect(two.x).toBe(one.x);
  expect(two.y - one.bottom).toBe(6);

  await page.setViewportSize({ width: 1300, height: 800 });
  expect((await box(page, "by width 2")).y - (await box(page, "by width 1")).bottom).toBe(12);
});

test("a spread gap is never smaller than the gap", async ({ page }) => {
  await open(page);
  expect((await box(page, "spread 2")).x - (await box(page, "spread 1")).right).toBe(10);
});

test("a panel's width counts for what responds to it, and the screen's for the rest", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await css(page, "narrow panel", "flex-direction")).toBe("column");
  expect(await css(page, "wide panel", "flex-direction")).toBe("row");
  expect(await css(page, "screen in a panel", "flex-direction")).toBe("row");
});

test("a reversed row still begins where the text does", async ({ page }) => {
  await open(page);
  const [one, two] = [await box(page, "reverse 1"), await box(page, "reverse 2")];
  expect(two.x).toBe((await box(page, "reverse")).x);
  expect(one.x - two.right).toBe(10);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: a wrapped row draws its lines between two children only`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir, host: ":root { --border: rgb(255 0 0); }" });
    const row = await box(page, "lines row");
    // Three in the first line and two in the second.
    expect((await box(page, "lines 3")).y).toBe(row.y);
    expect((await box(page, "lines 4")).y).toBeGreaterThan(row.y);
    const redAt = async (top: number) => {
      const picture = await page.screenshot({
        clip: { x: row.x - 20, y: top + 10, width: row.width + 40, height: 1 },
      });
      const { data, info } = await sharp(picture).raw().toBuffer({ resolveWithObject: true });
      return Array.from({ length: info.width }, (_, x) => x).filter(
        (x) => (data[x * info.channels] ?? 0) - (data[x * info.channels + 1] ?? 0) > 100,
      );
    };
    const between = async (a: string, b: string) => {
      const [one, two] = [await box(page, a), await box(page, b)];
      const middle = (Math.min(one.right, two.right) + Math.max(one.x, two.x)) / 2;
      return middle - (row.x - 20);
    };
    for (const pairs of [
      [
        ["lines 1", "lines 2"],
        ["lines 2", "lines 3"],
      ],
      [["lines 4", "lines 5"]],
    ]) {
      const red = await redAt((await box(page, pairs[0]?.[0] ?? "")).y);
      expect(red).toHaveLength(pairs.length);
      const wanted = await Promise.all(pairs.map(([a = "", b = ""]) => between(a, b)));
      wanted.sort((a, b) => a - b);
      for (const [i, x] of red.entries()) expect(Math.abs(x - (wanted[i] ?? 0))).toBeLessThan(2);
    }
  });

  test(`${dir}: every line of an overlapping row begins at the same edge`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const row = await box(page, "overlap row");
    const boxes = await Promise.all(
      ["1", "2", "3", "4", "5"].map((name) => box(page, `overlap ${name}`)),
    );
    const lines = [...new Set(boxes.map(({ y }) => y))];
    expect(lines).toHaveLength(2);
    expect((lines[1] ?? 0) - (lines[0] ?? 0)).toBe(25);
    for (const y of lines) {
      const line = boxes.filter((each) => each.y === y);
      const start = (each: { x: number; right: number }) =>
        dir === "ltr" ? each.x - row.x : row.right - each.right;
      expect(line.map(start)).toEqual(line.map((_, i) => i * 40));
    }
  });
}

test("the first child lies on top, and what has the focus above it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const topAt = async (name: string) => {
    const { x, y } = await box(page, name);
    return page.evaluate(
      ([x = 0, y = 0]) => document.elementFromPoint(x, y)?.textContent,
      [x + 5, y + 20],
    );
  };
  await page.getByTestId("pile").scrollIntoViewIfNeeded();
  expect(await topAt("pile 2")).toBe("1");
  expect(await topAt("pile 3")).toBe("2");
  await page.getByRole("button", { name: "2" }).focus();
  await page.keyboard.press("Shift");
  expect(await topAt("pile 2")).toBe("2");
});

test("a divider in a numbered list takes no number", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const divider = page.getByTestId("numbers").locator('[data-slot="stack-divider"]');
  expect(await divider.evaluate((el) => getComputedStyle(el).counterIncrement)).toBe("list-item 0");
});

test("a child out of the flow is no neighbour in a pile", async ({ page }) => {
  await open(page);
  expect((await box(page, "heap 2")).y - (await box(page, "heap 1")).y).toBe(10);
});

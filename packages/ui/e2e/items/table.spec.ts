import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("table");
const everywhere = { tag: "@engines" };

const boxOf = (page: Page, id: string) =>
  page.getByTestId(id).locator("[data-slot=table-container]");
const rect = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });
/** How visible the shadow at a cell's edge is, once it has faded in. */
const shadow = (cell: Locator, pseudo = "::after") =>
  cell.evaluate((cell, pseudo) => getComputedStyle(cell, pseudo).opacity, pseudo);
const scrollBox = (box: Locator, left: number, top = 0) =>
  box.evaluate((box, [left, top]) => box.scrollTo(left as number, top as number), [left, top]);

for (const [id, sign] of [
  ["wide", 1],
  ["right-to-left", -1],
] as const) {
  test(
    `pinned cells keep their place while the box scrolls, ${id}`,
    everywhere,
    async ({ page }) => {
      await open(page, "Page");
      const box = boxOf(page, id);
      const cells = box.locator("tbody tr").nth(3).locator("> *");
      const pinned = [cells.nth(0), cells.nth(1), cells.nth(10), cells.nth(11)];
      const before = await Promise.all(pinned.map(rect));
      const frame = await rect(box);
      // The two at the end stand at the edge, though their own place is far outside.
      expect(sign > 0 ? before[3]?.right : before[3]?.left).toBeCloseTo(
        await box.evaluate(
          (box, sign) =>
            box.getBoundingClientRect().left +
            (sign > 0 ? box.clientLeft + box.clientWidth : box.clientLeft),
          sign,
        ),
        0,
      );
      expect(await shadow(cells.nth(1))).toBe("0");
      await expect.poll(() => shadow(cells.nth(10))).toBe("1");
      expect(await shadow(cells.nth(11))).toBe("0");

      await scrollBox(box, sign * 160);
      await expect.poll(() => shadow(cells.nth(1))).toBe("1");
      expect(await shadow(cells.nth(0))).toBe("0");
      const after = await Promise.all(pinned.map(rect));
      before.forEach((cell, i) => {
        // Widths are rounded, and the inner ones lie a pixel under the outer ones.
        expect(Math.abs((after[i]?.left ?? 0) - cell.left)).toBeLessThanOrEqual(2);
      });
      expect(after[0]?.left).toBeGreaterThanOrEqual(frame.left - 0.5);
      // The header's cells are pinned with them, above everything else.
      const name = await rect(box.locator("thead th").nth(1));
      expect(Math.abs(name.left - (after[1]?.left ?? 0))).toBeLessThanOrEqual(1);

      await scrollBox(box, sign * 10_000);
      await expect.poll(() => shadow(cells.nth(10))).toBe("0");
    },
  );
}

test("a pinned cell hides what scrolls under it", async ({ page }) => {
  await open(page, "Page");
  const box = boxOf(page, "wide");
  await scrollBox(box, 200, 300);
  const top = await box.evaluate((box) => {
    const at = (cell: Element | undefined) => {
      const { left, top, width, height } = (cell as Element).getBoundingClientRect();
      return (
        document.elementFromPoint(left + width - 3, top + height / 2)?.closest("th,td") === cell
      );
    };
    const [, name] = box.querySelectorAll("thead th");
    const rows = [...box.querySelectorAll("tbody tr")];
    const row = rows.find(
      (row) => row.getBoundingClientRect().top > box.getBoundingClientRect().top + 60,
    );
    return [at(name), at(row?.children[1]), at(row?.children[11])];
  });
  expect(top).toEqual([true, true, true]);
});

test("a phone keeps the first pinned columns that leave room to read", async ({ page }) => {
  await open(page, "Page");
  const box = boxOf(page, "phone");
  await scrollBox(box, 300);
  const row = box.locator("tbody tr").first().locator("> *");
  const frame = await rect(box);
  expect((await rect(row.nth(0))).left).toBeCloseTo(frame.left, 0);
  // The last one scrolls along, and is still far outside.
  expect((await rect(row.nth(11))).left).toBeGreaterThan(frame.right);
});

test(
  "what takes the focus isn't under the header or a pinned column",
  everywhere,
  async ({ page, browserName }) => {
    await open(page, "Page");
    const box = boxOf(page, "wide");
    const clear = (button: Locator) =>
      button.evaluate((button) => {
        const box = button.closest("[data-slot=table-container]") as HTMLElement;
        const inner = button.getBoundingClientRect();
        const [head, start, , end] = [
          box.querySelector("thead"),
          ...(button.closest("tr")?.querySelectorAll("[data-pin]") ?? []),
        ].map((element) => (element as Element).getBoundingClientRect());
        const name = button.closest("tr")?.children[1]?.getBoundingClientRect();
        return (
          inner.top >= (head?.bottom ?? 0) &&
          inner.left >= Math.max(name?.right ?? 0, start?.right ?? 0) - 1 &&
          inner.right <= (end?.left ?? 0) + 1
        );
      });
    await scrollBox(box, 400, 500);
    const from = box.getByRole("button", { name: "Aug 14", exact: true });
    await from.focus();
    const back = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
    for (const name of ["Jul 14", "Jun 14", "May 14", "Apr 14", "Mar 14", "Feb 14", "Jan 14"]) {
      await page.keyboard.press(back);
      const button = box.getByRole("button", { name, exact: true });
      await expect(button).toBeFocused();
      await expect.poll(() => clear(button), name).toBe(true);
    }
    // Upwards, row by row.
    for (const row of [13, 12, 11, 10, 9]) {
      const button = box.getByRole("button", { name: `Jan ${row}`, exact: true });
      await button.focus();
      await expect.poll(() => clear(button), `row ${row}`).toBe(true);
    }
  },
);

test("the header stays in the box, with a shadow while rows lie under it", async ({ page }) => {
  await open(page, "Page");
  const box = boxOf(page, "wide");
  const head = box.locator("thead");
  const month = head.locator("th").nth(3);
  const { top } = await rect(head);
  expect(await shadow(month, "::before")).toBe("0");
  await scrollBox(box, 0, 200);
  await expect.poll(() => shadow(month, "::before")).toBe("1");
  expect((await rect(head)).top).toBeCloseTo(top, 0);
});

test("the shadow goes along below all of a header of two rows", everywhere, async ({ page }) => {
  await open(page, "TwoRows");
  const box = boxOf(page, "two-rows");
  await scrollBox(box, 0, 100);
  // A name that reaches down beside the shared one ends where the header does, as those below it do.
  for (const name of ["Station", "May", "June", "Sum"]) {
    const cell = box.getByRole("columnheader", { name, exact: true });
    await expect.poll(() => shadow(cell, "::before"), name).toBe("1");
    expect(await cell.evaluate((cell) => getComputedStyle(cell, "::before").height)).toBe("8px");
  }
});

test("a header on the page stays below the page's bar", everywhere, async ({ page }) => {
  await open(page, "OnThePage");
  const box = page.locator("[data-slot=table-container]");
  await expect(box).toHaveAttribute("data-sticks", "page");
  await expect(box).not.toHaveAttribute("tabindex");
  const head = box.locator("thead");
  await page.evaluate(() => scrollTo(0, 600));
  await expect.poll(async () => (await rect(head)).top).toBeCloseTo(50, 0);
  await expect.poll(() => shadow(head.locator("th").first(), "::before")).toBe("1");
  await box.getByRole("button", { name: "Edit 10", exact: true }).focus();
  await expect
    .poll(async () => (await rect(page.locator(":focus"))).top)
    .toBeGreaterThanOrEqual((await rect(head)).bottom);

  // Too wide: the box scrolls, and the header is where it belongs, at the top of its table.
  await page.evaluate(() => scrollTo(0, 0));
  await page.addStyleTag({ content: ".cell{width:600px}" });
  await expect(box).toHaveAttribute("tabindex", "0");
  await expect(box).not.toHaveAttribute("data-sticks");
  expect((await rect(head)).top).toBeCloseTo((await rect(box)).top, 0);
});

test("a row with one line of text is 32, 40 or 52px high", async ({ page }) => {
  await open(page, "Page");
  for (const [size, height] of [
    ["sm", 32],
    ["md", 40],
    ["lg", 52],
  ] as const) {
    const table = page.getByTestId(size);
    for (const cell of await table.locator("th,td").all()) {
      // One of the lines is as thick as a pixel.
      expect(Math.abs((await rect(cell)).height - height), size).toBeLessThanOrEqual(1);
    }
  }
});

test("a cut text stays in its column, and shows all of itself", async ({ page }) => {
  await open(page, "Page");
  const cells = page.getByTestId("cut").locator("td");
  for (const cell of await cells.all()) expect((await rect(cell)).width).toBeLessThanOrEqual(121);
  const text = cells.first().locator("[data-slot=truncate]");
  await expect(text).toHaveAttribute("data-cut", "");
  await text.hover();
  await expect(page.locator("[data-slot=tooltip-content]")).toContainText("and its garden");
});

test("a table that scrolls is printed whole", async ({ page }) => {
  await open(page, "Page");
  const box = boxOf(page, "wide");
  expect((await rect(box)).height).toBe(240);
  await page.emulateMedia({ media: "print" });
  const { height } = await rect(box.locator("table"));
  expect((await rect(box)).height).toBeGreaterThanOrEqual(height);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("a tone and the selection show together", async ({ page }) => {
    await open(page, "Page");
    const row = boxOf(page, "wide").locator("tbody tr").nth(1);
    const look = await row.evaluate((row) => {
      const cell = row.firstElementChild as Element;
      const bar = getComputedStyle(cell, "::before");
      return [getComputedStyle(row), getComputedStyle(cell)]
        .map(({ outlineStyle, outlineWidth }) => `${outlineStyle} ${outlineWidth}`)
        .concat(`${bar.borderInlineStartStyle} ${bar.borderInlineStartWidth}`);
    });
    expect(look).toEqual(["solid 2px", "solid 2px", "solid 3px"]);
  });
});

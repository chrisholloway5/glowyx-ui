import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-grid.fixture");
const everywhere = { tag: "@engines" };

const grid = (page: Page, name: string) => page.getByRole("grid", { name });
const boxOf = (page: Page, name: string) => grid(page, name).locator("..");
const cell = (page: Page, name: string, place: string) =>
  grid(page, name).locator(`[data-grid-cell="${place}"]`);
/** The cell with the focus: its place, its text, and how far it is inside of what covers it, in px. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const own = document.activeElement?.closest("[data-grid-cell]");
    const box = own?.closest("[data-slot=data-grid-scroller]");
    if (!own || !box) return null;
    const place = own.getAttribute("data-grid-cell");
    const at = own.getBoundingClientRect();
    const [x, y] = [at.left + at.width / 2, at.top + at.height / 2];
    // Nothing lies over its middle nor its two ends.
    const isClear = [at.left + 4, x, at.right - 4].every((x) =>
      own.contains(document.elementFromPoint(x, y)),
    );
    return { place, text: own.textContent, isClear };
  });
const scroll = (page: Page, name: string, to: { left?: number; top?: number }) =>
  boxOf(page, name).evaluate((box, to) => {
    if (to.left !== undefined) {
      box.scrollLeft = getComputedStyle(box).direction === "rtl" ? -to.left : to.left;
    }
    if (to.top !== undefined) box.scrollTop = to.top;
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, to);

test("shows every cell in view wherever it is scrolled to, beside what stays", async ({ page }) => {
  await open(page);
  for (const to of [{}, { left: 900 }, { top: 9000 }, { left: 3000, top: 21_000 }, { left: 1e6 }]) {
    await scroll(page, "Sheet", to);
    const seen = await boxOf(page, "Sheet").evaluate((box) => {
      const { left, top, width, height } = box.getBoundingClientRect();
      const at = (x: number, y: number) =>
        document
          .elementFromPoint(left + x, top + y)
          ?.closest("[data-grid-cell],[data-slot=data-grid-number]");
      const out: { place: string; isTrue: boolean }[] = [];
      for (let y = 60; y < height - 20; y += 36) {
        for (let x = 80; x < width - 20; x += 60) {
          const cell = at(x, y);
          const [row, column] = (cell?.getAttribute("data-grid-cell") ?? "").split(":").map(Number);
          const name = cell?.getAttribute("data-column");
          out.push({
            place: `${row}:${column}`,
            isTrue:
              cell?.textContent === `${name}${(row ?? 0) + 1}` &&
              cell.getAttribute("aria-colindex") === String((column ?? 0) + 1) &&
              cell.parentElement?.getAttribute("aria-rowindex") === String((row ?? 0) + 2),
          });
        }
      }
      return {
        wrong: out.filter(({ isTrue }) => !isTrue),
        head: at(width / 2, 10)?.getAttribute("data-slot"),
        first: at(70, 60)?.getAttribute("data-column"),
        last: at(width - 30, 60)?.getAttribute("data-column"),
        drawn: box.querySelectorAll("[data-grid-cell]").length,
      };
    });
    expect(seen).toMatchObject({ wrong: [], head: "data-grid-head", first: "A", last: "BH" });
    expect(seen.drawn).toBeLessThan(450);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `keeps the cell with the focus clear of what stays, ${dir}`,
    everywhere,
    async ({ page }) => {
      await open(page, { dir });
      await cell(page, "Sheet", "0:1").click();
      const [on, back] = dir === "ltr" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
      for (let column = 2; column <= 16; column++) {
        await page.keyboard.press(on as string);
        expect(await focused(page)).toMatchObject({ place: `0:${column}`, isClear: true });
      }
      for (let column = 15; column >= 9; column--) {
        await page.keyboard.press(back as string);
        expect(await focused(page)).toMatchObject({ place: `0:${column}`, isClear: true });
      }
      for (let row = 1; row <= 12; row++) await page.keyboard.press("ArrowDown");
      expect(await focused(page)).toMatchObject({ place: "12:9", isClear: true });
      await page.keyboard.press("PageDown");
      const page1 = await focused(page);
      expect(Number(page1?.place?.split(":")[0])).toBeGreaterThan(18);
      expect(page1?.isClear).toBe(true);
      await page.keyboard.press("Control+End");
      expect(await focused(page)).toEqual({ place: "999:59", text: "BH1000", isClear: true });
      await page.keyboard.press("Control+Home");
      expect(await focused(page)).toEqual({ place: "0:0", text: "A1", isClear: true });
    },
  );
}

test("keeps the focus on a cell that is scrolled far away, and goes on from there", async ({
  page,
}) => {
  await open(page);
  await cell(page, "Sheet", "2:3").click();
  await scroll(page, "Sheet", { left: 3000, top: 20_000 });
  await expect(cell(page, "Sheet", "2:3")).toBeFocused();
  await expect(cell(page, "Sheet", "2:4")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toMatchObject({ place: "3:3", isClear: true });
  await scroll(page, "Sheet", { left: 3000, top: 20_000 });
  // A letter comes back to the cell as well, and none of them is lost.
  await page.keyboard.type("quick");
  await page.keyboard.press("Enter");
  await expect(cell(page, "Sheet", "3:3")).toHaveText("quick");
  expect(await focused(page)).toMatchObject({ place: "4:3", isClear: true });
});

test("types a word into cell after cell without losing a letter", everywhere, async ({ page }) => {
  await open(page);
  await cell(page, "Small", "0:1").click();
  for (const word of ["one", "Two", "3"]) {
    await page.keyboard.type(word);
    await page.keyboard.press(word === "3" ? "Enter" : "Tab");
  }
  await page.keyboard.type("next");
  await page.keyboard.press("Tab");
  await expect(cell(page, "Small", "0:1")).toHaveText("one");
  await expect(cell(page, "Small", "0:2")).toHaveText("Two");
  await expect(cell(page, "Small", "0:3")).toHaveText("3");
  await expect(cell(page, "Small", "1:1")).toHaveText("next");
  await expect(cell(page, "Small", "1:2")).toBeFocused();
  // Tab leaves the grid from a cell that nobody fills in a row from, and comes back to the same one.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Before" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cell(page, "Small", "1:2")).toBeFocused();
});

test("keeps a word that is being composed", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only its protocol can compose a word.");
  await open(page);
  await cell(page, "Small", "0:1").click();
  await page.keyboard.press("F2");
  await page.keyboard.press("Control+a");
  const client = await page.context().newCDPSession(page);
  await client.send("Input.imeSetComposition", {
    text: "\u304d",
    selectionStart: 1,
    selectionEnd: 1,
  });
  await client.send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    key: "Enter",
    windowsVirtualKeyCode: 229,
  });
  await expect(page.locator("[data-slot=data-grid-editor]")).toBeVisible();
  await client.send("Input.insertText", { text: "\u6728" });
  await page.keyboard.press("Enter");
  await expect(cell(page, "Small", "0:1")).toHaveText("\u6728");
});

test(
  "marks by dragging, with a line round the block that forced colours show",
  everywhere,
  async ({ page }) => {
    await open(page);
    await cell(page, "Small", "1:1").hover();
    await page.mouse.down();
    await cell(page, "Small", "3:2").hover();
    await page.mouse.up();
    await expect(grid(page, "Small").locator("[data-selected]")).toHaveCount(6);
    const lines = await cell(page, "Small", "3:2").evaluate((cell) => {
      const { borderBottomWidth, borderTopWidth, borderInlineEndWidth, borderInlineStartWidth } =
        getComputedStyle(cell, "::after");
      return [borderTopWidth, borderInlineEndWidth, borderBottomWidth, borderInlineStartWidth];
    });
    expect(lines).toEqual(["0px", "2px", "2px", "0px"]);
  },
);

test("fills its box with the column that has no width, and keeps all widths", async ({ page }) => {
  await open(page);
  const widths = () =>
    grid(page, "Parts")
      .getByRole("columnheader")
      .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().width)));
  expect(await widths()).toEqual([140, 458, 100]);
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(widths).toEqual([140, 160, 100]);
  // Nothing pushes the page wider.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test(
  "shows all of a long text and what is wrong to whoever is there",
  everywhere,
  async ({ page }) => {
    await open(page);
    const long = cell(page, "Parts", "0:1");
    const height = () =>
      long
        .locator("[data-slot=data-grid-text]")
        .evaluate((el) => el.getBoundingClientRect().height);
    expect(await height()).toBeLessThan(30);
    const row = await long.evaluate((el) => el.getBoundingClientRect().height);
    await long.click();
    expect(await height()).toBeGreaterThan(36);
    // The row itself keeps its height, or all below it would jump.
    expect(await long.evaluate((el) => el.getBoundingClientRect().height)).toBe(row);
    const note = grid(page, "Parts").getByText("A price is never below 0");
    await expect(note).toBeHidden();
    await cell(page, "Parts", "1:2").click();
    await expect(note).toBeVisible();
    const inside = await note.evaluate((el) => {
      const { left, right, top, height } = el.getBoundingClientRect();
      return [left + 3, right - 3].every((x) =>
        el.contains(document.elementFromPoint(x, top + height / 2)),
      );
    });
    expect(inside).toBe(true);
  },
);

test("brings back the cell that somebody writes in, from far away and when the rows are sorted", async ({
  page,
}) => {
  await open(page);
  const field = page.locator("[data-slot=data-grid-editor]");
  await cell(page, "Sheet", "2:2").click();
  await grid(page, "Sheet")
    .locator("..")
    .evaluate((box) => box.scrollTo({ top: 9000 }));
  await expect(cell(page, "Sheet", "250:2")).toBeVisible();
  await page.keyboard.type("Far");
  await expect(field).toBeInViewport({ ratio: 1 });
  await expect(field).toHaveValue("Far");
  await page.evaluate(() => window.turn.Sheet?.());
  await expect(cell(page, "Sheet", "997:2").locator(field)).toBeInViewport({ ratio: 1 });
  await page.keyboard.type(" away");
  await page.keyboard.press("Enter");
  await expect(cell(page, "Sheet", "997:2")).toHaveText("Far away");
});

test(
  "shows a very long text from its start, and lets people scroll to its end",
  everywhere,
  async ({ page }) => {
    await open(page);
    const long = cell(page, "Parts", "1:1");
    await long.click();
    await page.keyboard.press("F2");
    await page
      .locator("[data-slot=data-grid-editor]")
      .fill(`Begins here. ${"Holds a door. ".repeat(60)}`);
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowUp");
    await expect(long).toBeFocused();
    const above = await long.locator("[data-slot=data-grid-text]").evaluate((box) => {
      const text = document.createRange();
      text.selectNodeContents(box);
      const isLong = box.scrollHeight > box.clientHeight;
      return isLong && box.getBoundingClientRect().top - text.getBoundingClientRect().top;
    });
    expect(above).toBeLessThanOrEqual(0);
  },
);

test("draws a line at the columns that stay, on the side where the others go under them", async ({
  page,
}) => {
  await open(page);
  /** The border at its end, and the line that lies over the column before it. */
  const lines = (place: string) =>
    cell(page, "Sheet", place).evaluate((cell) => {
      const { borderInlineEndWidth, boxShadow } = getComputedStyle(cell);
      return [borderInlineEndWidth, boxShadow === "none"];
    });
  expect(await lines("1:0")).toEqual(["1px", true]);
  const [, isPlain] = await lines("1:59");
  expect(isPlain).toBe(false);
  await page.emulateMedia({ forcedColors: "active" });
  const start = cell(page, "Sheet", "1:59");
  await expect(start).toHaveCSS("border-inline-start-width", "1px");
});

test("keeps what is said of a cell inside the box, above it where there is no room below", async ({
  page,
}) => {
  await open(page);
  const text = "Counted by Mia in the second hall, where the lamps stand";
  await page.evaluate((text) => {
    const marks = ["B", "E", "G"].flatMap((column) =>
      ["2", "8"].map((id) => ({ id, column, text })),
    );
    window.grids.Sheet?.mark("test", marks);
  }, text);
  // The last ones bring the box along, and then the first column isn't drawn any more.
  for (const place of ["2:1", "8:1", "2:4", "8:4", "2:6", "8:6"]) {
    const own = cell(page, "Sheet", place);
    await own.hover();
    const note = own.locator("[data-slot=data-grid-note]");
    await expect(note).toBeVisible();
    const isSeen = await note.evaluate((note) => {
      const { left, right, top, bottom } = note.getBoundingClientRect();
      return [left + 8, right - 8].every((x) =>
        [top + 8, bottom - 8].every((y) => note.contains(document.elementFromPoint(x, y))),
      );
    });
    expect(isSeen, place).toBe(true);
  }
});

test(
  "leaves a text where it is when somebody comes to it, also from right to left",
  everywhere,
  async ({ page }) => {
    await open(page);
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      for (const place of ["1:0", "1:2", "3:1"]) {
        const name = place === "1:0" || place === "1:2" ? "Parts" : "Small";
        const own = cell(page, name, place);
        const at = () =>
          own.locator("bdi").evaluate((text) => {
            const range = document.createRange();
            range.selectNodeContents(text);
            return Math.round(range.getBoundingClientRect().left);
          });
        const before = await at();
        await own.click();
        expect(Math.abs((await at()) - before), `${dir} ${place}`).toBeLessThanOrEqual(1);
      }
    }
  },
);

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });
  test("goes to a cell with a tap and writes with a second one", async ({ page }) => {
    await open(page);
    const field = page.locator("[data-slot=data-grid-editor]");
    await cell(page, "Small", "1:1").tap();
    await expect(cell(page, "Small", "1:1")).toBeFocused();
    await expect(field).toHaveCount(0);
    await cell(page, "Small", "1:1").tap();
    await expect(field).toBeFocused();
    // Less, and a phone zooms in.
    await expect(field).toHaveCSS("font-size", "16px");
  });
});

test("a hundred thousand rows by two hundred columns answer a key within a frame or two", async ({
  page,
}) => {
  await page.evaluate(() => Object.assign(window, { only: "Huge" }));
  await open(page);
  await cell(page, "Huge", "0:1").click();
  const [step, change] = await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const quickest = async (run: (i: number) => void) => {
      let best = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 25; i++) {
        const began = performance.now();
        run(i);
        await Promise.resolve();
        document.body.getBoundingClientRect();
        best = Math.min(best, performance.now() - began);
        await frame();
      }
      return best;
    };
    return [
      await quickest(() =>
        document.activeElement?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
        ),
      ),
      await quickest((i) => window.grids.Huge?.change([{ id: "9", column: "B", value: `${i}` }])),
    ];
  });
  // Far more than it takes: the computer that runs this may be busy.
  expect(step).toBeLessThan(50);
  expect(change).toBeLessThan(100);
  await page.keyboard.press("Control+End");
  expect(await focused(page)).toEqual({ place: "99999:199", text: "GR100000", isClear: true });
  await expect(grid(page, "Huge")).toHaveAttribute("aria-rowcount", "100001");
});

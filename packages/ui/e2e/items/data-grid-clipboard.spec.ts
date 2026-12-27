import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { fixture } from "../support.js";
import { pasteText } from "./paste.js";

const render = fixture("../items/data-grid-clipboard.fixture");
const everywhere = { tag: "@engines" };

async function open(page: Page) {
  // With an address: what a page without one copies, Safari keeps from others.
  const address = "https://glowyx.test/";
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await render(page);
  await page.evaluate(() => {
    for (const kind of ["copy", "cut"] as const) {
      window.addEventListener(kind, ({ clipboardData }) => {
        document.body.dataset.handed = clipboardData?.getData("text/plain");
      });
    }
  });
}
/** What the sheet has given the browser to put into the clipboard. */
const handed = (page: Page) => page.evaluate(() => document.body.dataset.handed);
/** On Windows, Playwright's WebKit puts nothing there that comes from a page, whatever the page does. */
const reachesOthers = (browserName: string) =>
  browserName !== "webkit" || process.platform !== "win32";

const columns = ["name", "amount", "day", "code"];
const cell = (page: Page, name: string, row: number, column: string) =>
  page.getByRole("grid", { name }).locator(`[data-grid-cell="${row}:${columns.indexOf(column)}"]`);
const last = (page: Page, name: string) => page.getByRole("status", { name: `${name}, last` });
const outside = (page: Page) => page.getByRole("textbox", { name: "Outside" });
const middle = async (page: Page, name: string, row: number, column: string) => {
  const box = await cell(page, name, row, column).boundingBox();
  if (!box) throw new Error(`${name} has no cell ${row}:${column} in view`);
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

withClipboard(
  "copies to another program and back with the browser's own keys",
  everywhere,
  async ({ page, browserName }) => {
    await open(page);
    await cell(page, "Many", 1, "name").click();
    await cell(page, "Many", 2, "amount").click({ modifiers: ["Shift"] });
    await page.keyboard.press("ControlOrMeta+c");
    await expect(last(page, "Many")).toHaveText("Copied 2 rows by 2 columns");
    // With a line break at its end, as from a spreadsheet.
    expect(await handed(page)).toBe("Shelf 1\t10\r\nShelf 2\t20\r\n");
    if (reachesOthers(browserName)) {
      await outside(page).click();
      await page.keyboard.press("ControlOrMeta+v");
      await expect(outside(page)).toHaveValue("Shelf 1\t10\nShelf 2\t20\n");
    }

    // Written there, and back into the sheet.
    await outside(page).fill("Oak\t1,234.5\t2 Feb 2027\nPine\tmany\t2027-02-03");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await cell(page, "Many", 4, "name").click();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(last(page, "Many")).toHaveText("Pasted 6 cells, 1 marked as wrong");
    await expect(cell(page, "Many", 4, "amount")).toHaveText("1234.5");
    await expect(cell(page, "Many", 4, "day")).toHaveText("Feb 2, 2027");
    await expect(cell(page, "Many", 5, "amount")).toHaveAttribute("aria-invalid", "true");
    await expect(cell(page, "Many", 4, "name")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(cell(page, "Many", 5, "name")).toHaveText("Shelf 5");
    await expect(cell(page, "Many", 4, "amount")).toHaveText("7");
  },
);

withClipboard(
  "cuts a cell, and leaves a field in the sheet its own keys",
  everywhere,
  async ({ page }) => {
    await open(page);
    await cell(page, "Many", 1, "name").click();
    await page.keyboard.press("ControlOrMeta+x");
    await expect(last(page, "Many")).toHaveText("Cut 1 row by 1 column");
    expect(await handed(page)).toBe("Shelf 1");
    await expect(cell(page, "Many", 1, "name")).toHaveText("");
    await outside(page).fill(", left");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await cell(page, "Many", 2, "name").dblclick();
    const field = page.locator("[data-slot=data-grid-editor]");
    await field.press("End");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(field).toHaveValue("Shelf 2, left");
    await page.keyboard.press("Enter");
    await expect(cell(page, "Many", 2, "name")).toHaveText("Shelf 2, left");
    await expect(last(page, "Many")).toHaveText("Cut 1 row by 1 column");
  },
);

test(
  "runs on when the corner is dragged, and draws no cell again but those",
  everywhere,
  async ({ page }) => {
    await open(page);
    await cell(page, "Many", 1, "name").click();
    await cell(page, "Many", 2, "amount").click({ modifiers: ["Shift"] });
    const corner = page.locator("[data-slot=data-grid-fill]");
    await expect(corner).toHaveCount(1);
    const box = (await corner.boundingBox()) as { x: number; y: number };
    // It is there to be pressed, over the edge of its cell.
    await page.mouse.move(box.x + 8, box.y + 8);
    await page.mouse.down();
    await page.evaluate(() => {
      (window as unknown as { drawn: { count: number } }).drawn.count = 0;
    });
    const drawn = () =>
      page.evaluate(() => (window as unknown as { drawn: { count: number } }).drawn.count);
    for (const row of [3, 4]) {
      const [x, y] = await middle(page, "Many", row, "amount");
      await page.mouse.move(x, y, { steps: 3 });
    }
    // The column beside them has nothing new to show.
    expect(await drawn()).toBe(0);
    await page.mouse.up();
    await expect(cell(page, "Many", 3, "amount")).toHaveText("30");
    await expect(cell(page, "Many", 4, "amount")).toHaveText("40");
    await expect(cell(page, "Many", 4, "name")).toHaveText("Shelf 4");
    await expect(cell(page, "Many", 5, "amount")).toHaveText("7");
    // Its function may read the whole row, and two rows have changed.
    expect(await drawn()).toBe(2);
  },
);

withClipboard(
  "asks before a large paste, adds rows for it and is back in its cell",
  everywhere,
  async ({ page }) => {
    await open(page);
    await outside(page).fill(
      Array.from({ length: 80 }, (_, at) => `New ${at}\t${at}\tsoon`).join("\n"),
    );
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await cell(page, "Few", 1, "name").click();
    await page.keyboard.press("ControlOrMeta+v");
    const question = page.getByRole("dialog");
    await expect(question).toContainText("78 rows are past the end of the sheet");
    const yes = question.getByRole("button", { name: "Add 78 rows and paste" });
    await expect(yes).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(question).toBeHidden();
    await expect(last(page, "Few")).toHaveText("Pasted 240 cells, 80 marked as wrong");
    await expect(cell(page, "Few", 1, "name")).toBeFocused();
    await page.keyboard.press("Control+End");
    await expect(cell(page, "Few", 80, "name")).toHaveText("New 79");

    // With "no" nothing happens.
    await cell(page, "Many", 0, "name").click();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(question).toContainText("Paste 240 cells?");
    await page.keyboard.press("Escape");
    await expect(question).toBeHidden();
    await expect(cell(page, "Many", 0, "name")).toBeFocused();
    await expect(cell(page, "Many", 0, "name")).toHaveText("Shelf 0");
  },
);

test("pastes five thousand cells without holding up the page for long", async ({ page }) => {
  await open(page);
  const lines = Array.from({ length: 1700 }, (_, at) => `New ${at}\t${at}\t2027-01-01`);
  await cell(page, "Many", 0, "name").click();
  await pasteText(cell(page, "Many", 0, "name"), lines.join("\n"));
  const yes = page.getByRole("dialog").getByRole("button", { name: "Paste", exact: true });
  await expect(yes).toBeFocused();
  const took = await page.evaluate(async () => {
    const before = performance.now();
    (document.activeElement as HTMLElement).click();
    while (!document.querySelector("output")?.textContent?.startsWith("Pasted")) {
      await new Promise((done) => requestAnimationFrame(done));
    }
    return performance.now() - before;
  });
  await expect(last(page, "Many")).toHaveText("Pasted 5,100 cells");
  await expect(cell(page, "Many", 3, "name")).toHaveText("New 3");
  expect(took).toBeLessThan(2000);
});

import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-grid-editing.fixture");
const everywhere = { tag: "@engines" };

const columns = ["name", "state", "done", "due", "note", "tags", "site"];
const grid = (page: Page, name: string) => page.getByRole("grid", { name });
const cell = (page: Page, name: string, row: number, column: string) =>
  grid(page, name).locator(`[data-grid-cell="${row}:${columns.indexOf(column)}"]`);
const field = (page: Page) => page.locator("[data-slot=data-grid-editor]");

test("fills in a row with the keyboard alone", everywhere, async ({ page }) => {
  await open(page);
  await cell(page, "Few", 1, "name").click();
  await page.keyboard.type("Door");
  await page.keyboard.press("Tab");
  // The letter picks a choice, and an arrow goes on from there.
  await page.keyboard.type("w");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("waiting");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await expect(cell(page, "Few", 1, "state")).toHaveText("Ready");
  await expect(cell(page, "Few", 1, "done").getByRole("checkbox")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(cell(page, "Few", 1, "done").getByRole("checkbox")).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("3 Feb 2027");
  await page.keyboard.press("Tab");
  await expect(cell(page, "Few", 1, "due")).toHaveText("Feb 3, 2027");
  await page.keyboard.press("F2");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("two");
  await expect(field(page)).toHaveValue("One\ntwo");
  await page.keyboard.press("Tab");
  await page.keyboard.type("red, blue");
  await page.keyboard.press("Enter");
  await expect(cell(page, "Few", 1, "tags").locator("bdi")).toHaveText(["red", "blue"]);
  // Everything back again, one deed after the other.
  for (let step = 0; step < 6; step++) await page.keyboard.press("ControlOrMeta+z");
  await expect(cell(page, "Few", 1, "name")).toHaveText("Row 1");
  await expect(cell(page, "Few", 1, "name")).toBeFocused();
  await expect(cell(page, "Few", 1, "note")).toHaveText("One");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`shows all of the field at the edge of the box, ${dir}`, everywhere, async ({ page }) => {
    await open(page);
    await page.setViewportSize({ width: 480, height: 700 });
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    /** How far the field is inside of its box at both sides, and how far the box can be scrolled past the table. */
    const room = () =>
      field(page).evaluate((field) => {
        const box = field.closest("[data-slot=data-grid-scroller]") as HTMLElement;
        const [own, around] = [field.getBoundingClientRect(), box.getBoundingClientRect()];
        const table = box.querySelector("table") as HTMLElement;
        return [
          own.left - around.left,
          around.right - own.right,
          table.offsetWidth - box.scrollWidth,
        ];
      });
    for (const column of ["note", "tags", "site"]) {
      await cell(page, "Few", 1, "name").click();
      await cell(page, "Few", 1, column).click();
      await page.keyboard.press("F2");
      await page.keyboard.type(" and many more words, one after the other");
      for (const px of await room()) expect(px, column).toBeGreaterThanOrEqual(0);
      await page.keyboard.press("Escape");
    }
  });
}

test("goes under the header with a field while the rows are scrolled", async ({ page }) => {
  await open(page);
  await cell(page, "Many", 2, "note").click();
  await page.keyboard.press("F2");
  await grid(page, "Many")
    .locator("..")
    .evaluate((box) => box.scrollTo({ top: 70 }));
  const head = grid(page, "Many").getByRole("columnheader", { name: "Note" });
  const isOver = await head.evaluate((head) => {
    const { left, top, width, height } = head.getBoundingClientRect();
    return head.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(isOver).toBe(true);
  await expect(field(page)).toBeFocused();
});

test("chooses by the first letters and not by the last one", everywhere, async ({ page }) => {
  await open(page);
  await cell(page, "Few", 1, "state").click();
  // "Overdue", and not "Void", which the browser's own search would find by its second letter.
  await page.keyboard.type("ov");
  await expect(field(page)).toHaveValue("overdue");
  await page.keyboard.press("Escape");
  // The same letter again goes to the next one, as in any list of choices.
  await page.keyboard.type("oo");
  await expect(field(page)).toHaveValue("overdue");
});

test(
  "shows all of a long text while one writes, also in the last row",
  everywhere,
  async ({ page }) => {
    await open(page);
    for (const [name, row] of [
      ["Few", 3],
      ["Many", 1999],
    ] as const) {
      await cell(page, name, 0, "note").click();
      if (name === "Many") await page.keyboard.press("Control+End");
      await cell(page, name, row, "note").dblclick();
      await expect(field(page)).toBeFocused();
      const seen = await field(page).evaluate((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        const isOn = (x: number, y: number) => el.contains(document.elementFromPoint(x, y));
        return { above: isOn(left + 9, top + 9), below: isOn((left + right) / 2, bottom - 9) };
      });
      expect(seen).toEqual({ above: true, below: true });
      await page.keyboard.press("Escape");
      await expect(cell(page, name, row, "note")).toBeFocused();
    }
  },
);

test("keeps a cell with many tags one line high, and shows them all to whoever is there", async ({
  page,
}) => {
  await open(page);
  const tags = cell(page, "Few", 1, "tags");
  const height = () => tags.evaluate((el) => el.getBoundingClientRect().height);
  const before = await height();
  expect(before).toBeLessThan(40);
  await tags.click();
  expect(await height()).toBe(before);
  const last = tags.getByText("and more");
  const isSeen = await last.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(isSeen).toBe(true);
});

test("ticks with a press on the box, and only goes there with one beside it", async ({ page }) => {
  await open(page);
  const own = cell(page, "Few", 2, "done");
  const box = own.getByRole("checkbox");
  await own.click({ position: { x: 5, y: 18 } });
  await expect(box).toBeFocused();
  await expect(box).not.toBeChecked();
  const { x, y, width, height } = (await box.boundingBox()) as DOMRect;
  // 24px to press, more than the box itself.
  await page.mouse.click(x + width / 2 + 11, y + height / 2 + 11);
  await expect(box).toBeChecked();
});

test("follows a link with Enter and changes it with F2", everywhere, async ({ page, context }) => {
  await open(page);
  await context.route("https://example.com/**", (route) => route.fulfill({ body: "There" }));
  await cell(page, "Few", 0, "tags").click();
  await page.keyboard.press("ArrowRight");
  const link = cell(page, "Few", 0, "site").getByRole("link");
  await expect(link).toBeFocused();
  const [other] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);
  expect(other.url()).toBe("https://example.com/first");
  await other.close();
  await page.keyboard.press("F2");
  await expect(field(page)).toHaveValue("https://example.com/first");
});

test("goes to a new row, wherever it is, and to the next mistake", everywhere, async ({ page }) => {
  await open(page);
  await cell(page, "Many", 0, "name").click();
  await page.keyboard.press("Control+End");
  await cell(page, "Many", 1999, "name").click();
  await page.getByRole("button", { name: "New row" }).last().click();
  await expect(cell(page, "Many", 2000, "name")).toBeFocused();
  await page.keyboard.type("Last");
  await page.keyboard.press("Tab");
  await expect(cell(page, "Many", 2000, "name")).toHaveText("Last");
  await cell(page, "Many", 2000, "due").click();
  await page.keyboard.type("someday");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+Home");
  await page.getByRole("button", { name: "Go to next error" }).last().click();
  await expect(cell(page, "Many", 2000, "due")).toBeFocused();
  await expect(cell(page, "Many", 2000, "due")).toContainText("This is not a date");
});

test("a button that takes a step back shows the cell and keeps the focus", async ({ page }) => {
  await open(page);
  await cell(page, "Many", 0, "name").click();
  await page.keyboard.type("Other");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+End");
  await expect(cell(page, "Many", 1999, "site")).toBeInViewport();
  const undo = page.getByRole("button", { name: "Undo" }).last();
  await undo.press("Enter");
  await expect(cell(page, "Many", 0, "name")).toBeInViewport();
  await expect(cell(page, "Many", 0, "name")).toHaveText("Row 0");
  await expect(undo).toBeFocused();
});

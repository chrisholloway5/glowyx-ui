import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("attachment");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return { ...box, bottom: box.y + box.height, right: box.x + box.width };
}

test("a tile keeps its size while its file is uploaded and read @engines", async ({ page }) => {
  await open(page, "Tiles");
  for (const [name, side] of [
    ["sm", 48],
    ["md", 64],
    ["lg", 80],
  ] as const) {
    const sizes = await page
      .getByRole("list", { name })
      .getByRole("listitem")
      .evaluateAll((tiles) =>
        tiles.map((tile) => {
          const { width, height } = tile.getBoundingClientRect();
          return `${width} x ${height}`;
        }),
      );
    expect(sizes, name).toEqual(Array(6).fill(`${side} x ${side}`));
  }
});

test("a short name stands in the middle of its tile, as a link too", async ({ page }) => {
  await open(page, "Short");
  for (const name of ["a.md", "b.md"]) {
    const tile = page.getByRole("listitem").filter({ hasText: name });
    const { x, right } = await boxOf(tile);
    const words = await tile
      .locator("[data-slot=truncate]")
      .getByText(name, { exact: true })
      .first()
      .evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const box = range.getBoundingClientRect();
        return { x: box.x, right: box.right };
      });
    expect(words.right - words.x, name).toBeLessThan(40);
    expect(Math.abs(words.x - x - (right - words.right)), name).toBeLessThan(2);
  }
});

test("draws a picture that was chosen, and runs nothing in it @engines", async ({ page }) => {
  await open(page, "Chosen");
  await page.getByRole("button", { name: "Choose" }).click();
  const drawn = page.getByRole("img", { name: "Drawn.png" });
  await expect(drawn).toHaveAttribute("src", /^blob:/);
  // 300 by 150 is what a canvas has by itself.
  await expect.poll(() => drawn.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(300);
  await expect(page.getByRole("img", { name: "Script.svg" })).toBeVisible();
  // What only says that it is a picture has the icon of its kind, and its name.
  const broken = page.getByRole("listitem").filter({ hasText: "Broken.jpg" });
  await expect(broken.locator("[data-slot=file-type-icon]")).toBeVisible();
  await expect(broken.locator("img")).toHaveCount(0);
  expect(await page.evaluate(() => "ran" in window)).toBe(false);
});

test("Remove shows under a mouse and with the focus, half outside its tile @engines", async ({
  page,
}) => {
  await open(page, "Prompt");
  const tile = page.getByRole("listitem").first();
  const remove = page.getByRole("button", { name: "Remove One.pdf" });
  await expect(remove).toHaveCSS("opacity", "0");
  await tile.hover();
  await expect(remove).toHaveCSS("opacity", "1");
  const button = await boxOf(remove);
  const { y, right } = await boxOf(tile);
  expect(button.width).toBeGreaterThanOrEqual(24);
  expect(button.height).toBeGreaterThanOrEqual(24);
  expect(button.y).toBeLessThan(y);
  expect(button.right).toBeGreaterThan(right);
  await page.mouse.move(0, 0);
  await expect(remove).toHaveCSS("opacity", "0");
  await page.getByRole("textbox").focus();
  await remove.focus();
  await expect(remove).toHaveCSS("opacity", "1");
});

test("hands the focus on, and at last to the text field @engines", async ({ page }) => {
  await open(page, "Prompt");
  const remove = (name: string) => page.getByRole("button", { name: `Remove ${name}.pdf` });
  await remove("Two").focus();
  await page.keyboard.press("Enter");
  await expect(remove("Three")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(remove("One")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("list")).toHaveCount(0);
  await expect(page.getByRole("textbox")).toBeFocused();
});

test("a mouse that removes a file leaves the focus in the text field @engines", async ({
  page,
}) => {
  await open(page, "Prompt");
  const field = page.getByRole("textbox");
  await field.fill("Compare these");
  await page.getByRole("listitem").nth(1).hover();
  await page.getByRole("button", { name: "Remove Two.pdf" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(field).toBeFocused();
  await page.keyboard.type(" two");
  await expect(field).toHaveValue("Compare these two");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`twelve files stay in one row, and a new one comes into view, ${dir} @engines`, async ({
    page,
  }) => {
    await open(page, "Twelve", { dir });
    const tiles = page.getByRole("listitem");
    const column = await boxOf(page.getByTestId("column"));
    const tops = await tiles.evaluateAll((all) => all.map((it) => it.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    // The row begins where the text field does, with its first tile whole.
    const first = await boxOf(tiles.first());
    expect(dir === "ltr" ? first.x : first.right).toBeCloseTo(
      dir === "ltr" ? column.x : column.right,
      0,
    );
    await expect(tiles.nth(8)).not.toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByRole("listitem", { name: "New.pdf" })).toBeInViewport({ ratio: 1 });
    const added = page.getByRole("listitem", { name: "New.pdf" });
    await expect.poll(async () => (await boxOf(added)).right).toBeLessThanOrEqual(column.right + 1);
    expect((await boxOf(added)).x).toBeGreaterThanOrEqual(column.x - 1);
  });
}

test("all of a file opens it, and Remove only removes it @engines", async ({ page }) => {
  await open(page, "Opens");
  const at = () => new URL(page.url()).hash;
  const [picture, tile, row] = await Promise.all(
    [0, 1, 2].map((i) => boxOf(page.getByRole("listitem").nth(i))),
  );
  if (!picture || !tile || !row) throw new Error("Not all of them are drawn.");
  await page.mouse.click(picture.x + 8, picture.bottom - 8);
  await expect.poll(at).toBe("#terrace");
  await page.mouse.click(tile.x + 8, tile.y + 8);
  await expect.poll(at).toBe("#minutes");
  await page.mouse.click(row.x + 60, row.bottom - 4);
  await expect.poll(at).toBe("#row");
  await page.mouse.move(tile.x + 20, tile.y + 20);
  await page.locator("[data-slot=attachment-remove]").first().click();
  await expect(page.locator("output")).toHaveText("removed");
  expect(at()).toBe("#row");
});

test("nothing sticks out of a narrow column, and no reason is cut off @engines", async ({
  page,
}) => {
  await open(page, "Narrow");
  const column = page.getByTestId("column");
  const { x, right } = await boxOf(column);
  const out = await column.evaluate(
    (element, { left, right }) =>
      [...element.querySelectorAll("*")]
        .filter((each) => {
          const box = each.getBoundingClientRect();
          return box.width > 1 && (box.left < left - 0.5 || box.right > right + 0.5);
        })
        // The whole name lies unseen under the one that is cut.
        .filter((each) => !each.closest("[data-slot=truncate],[data-slot=attachment-remove]"))
        .map((each) => each.getAttribute("data-slot") ?? each.tagName),
    { left: x, right },
  );
  expect(out).toEqual([]);
  const failed = await page.locator("[data-slot=attachment][data-status=error]").all();
  expect(failed).toHaveLength(3);
  for (const item of failed) {
    const reason = await boxOf(
      item.getByText("This file is larger than the 20 MB that can be sent"),
    );
    const { y, bottom } = await boxOf(item);
    // With a little room, so that no letter touches the red line.
    expect(reason.y).toBeGreaterThanOrEqual(y + 4);
    expect(reason.bottom).toBeLessThanOrEqual(bottom - 4);
    expect(reason.width).toBeGreaterThan(60);
  }
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

  test("Remove is always there", async ({ page }) => {
    await open(page, "Prompt");
    const remove = page.getByRole("button", { name: "Remove Two.pdf" });
    await expect(remove).toHaveCSS("opacity", "1");
    await remove.tap();
    await expect(page.getByRole("listitem")).toHaveCount(2);
  });
});

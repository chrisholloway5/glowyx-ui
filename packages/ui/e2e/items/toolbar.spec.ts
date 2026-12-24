import { expect, type Page, test } from "@playwright/test";
import { askFromMenu, menuWays } from "../menu-ways.js";
import { fixture } from "../support.js";

const open = fixture("../items/toolbar.fixture");

/** The words of the tools that are seen in a row. */
const shown = (page: Page, scene: string) =>
  page
    .getByTestId(scene)
    .locator("[data-toolbar-item]:not([aria-haspopup])")
    .filter({ visible: true })
    .allTextContents();
const setWidth = (page: Page, width: number) =>
  page.getByTestId("narrow").evaluate((el, width) => {
    el.style.width = `${width}px`;
  }, width);
const more = (page: Page) => page.getByTestId("narrow").getByRole("button", { name: "More tools" });

test("a press leaves the selection in the text", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const editor = page.getByTestId("editor");
  const note = editor.getByLabel("Note");
  await note.focus();
  await note.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(4, 7));
  await editor.getByRole("button", { name: "Quote" }).click();
  await expect(editor.locator("output")).toHaveText("two");
  await expect(note).toBeFocused();
  expect(
    await note.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]),
  ).toEqual([4, 7]);
});

test("tools leave and come back with the width, the least important first", async ({ page }) => {
  await open(page);
  await setWidth(page, 700);
  await expect
    .poll(() => shown(page, "narrow"))
    .toEqual(["Undo", "Redo", "Cut", "Copy", "Paste", "Find", "A", "B"]);
  await expect(more(page)).toHaveCount(0);
  for (const width of [420, 340, 260, 210, 300, 500]) {
    await setWidth(page, width);
    await expect
      .poll(async () => {
        const row = page.getByTestId("narrow").getByRole("toolbar");
        return row.evaluate((bar) => {
          const { right, left } = bar.getBoundingClientRect();
          return [...bar.querySelectorAll("[data-toolbar-item]")]
            .filter((tool) => getComputedStyle(tool).visibility !== "hidden")
            .every((tool) => {
              const box = tool.getBoundingClientRect();
              return box.left >= left && box.right <= right;
            });
        });
      }, `${width}`)
      .toBe(true);
    const tools = await shown(page, "narrow");
    // The first has the Tab stop, and the last group the highest rank.
    expect(tools[0], `${width}`).toBe("Undo");
    expect(tools.slice(-2), `${width}`).toEqual(["A", "B"]);
  }
  await setWidth(page, 700);
  await expect.poll(() => shown(page, "narrow")).toHaveLength(8);
  await expect(page.getByTestId("any")).toHaveCount(24);
});

test("a toggle keeps its state on its way through the menu", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await setWidth(page, 260);
  await more(page).click();
  const find = page.getByRole("menuitemcheckbox", { name: "Find" });
  await expect(find).not.toBeChecked();
  await find.click();
  await expect(find).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(more(page)).toBeFocused();
  await setWidth(page, 700);
  await expect(
    page.getByTestId("narrow").getByRole("button", { name: "Find", pressed: true }),
  ).toBeVisible();
  // The button is gone that had the focus, and one Tab stop is left.
  await expect(page.getByTestId("narrow").locator('[data-toolbar-item][tabindex="0"]')).toHaveCount(
    1,
  );
});

for (const scene of ["settings", "settings of a text"]) {
  for (const way of menuWays) {
    test(`a dialog opened from the menu keeps the focus and gives it back, ${scene}, by ${way.by}, ${way.pace}`, async ({
      page,
    }) => {
      await open(page);
      const button = page.getByTestId(scene).getByRole("button", { name: "More tools" });
      const dialog = page.getByRole("dialog", { name: "Settings of the page" });
      await askFromMenu(way, { button, entry: "Settings", dialog });
      await expect(button).toBeFocused();
    });
  }
}

test("a tool that has the focus isn't hidden", async ({ page }) => {
  await open(page);
  await setWidth(page, 700);
  const find = page.getByTestId("narrow").getByRole("button", { name: "Find" });
  await find.focus();
  await setWidth(page, 300);
  await expect(more(page)).toBeVisible();
  await expect(find).toBeFocused();
  await expect(find).toBeVisible();
  await page.keyboard.press("End");
  await expect(more(page)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByTestId("narrow").getByRole("button", { name: "Undo" })).toBeFocused();
});

test("the button of the menu can be reached where the tools that stay fill the row", async ({
  page,
}) => {
  await open(page);
  const bar = page.getByTestId("tight").getByRole("toolbar");
  await bar.hover();
  await page.mouse.wheel(300, 0);
  const button = bar.getByRole("button", { name: "More tools" });
  await expect
    .poll(async () => {
      const [own, around] = [await button.boundingBox(), await bar.boundingBox()];
      return (own?.x ?? 0) + (own?.width ?? 0) <= (around?.x ?? 0) + (around?.width ?? 0);
    })
    .toBe(true);
  await button.click();
  await expect(page.getByRole("menuitem", { name: "Redo" })).toBeVisible();
});

test("in an upright bar the arrows move on, past a tool with a menu too", async ({ page }) => {
  await open(page);
  const upright = page.getByTestId("upright");
  await upright.getByRole("button", { name: "Insert" }).focus();
  await page.keyboard.press("ArrowDown");
  const undo = upright.getByRole("button", { name: "Undo it" });
  await expect(undo).toBeFocused();
  await expect(page.getByRole("menu")).toHaveCount(0);
  // Its tooltip stands beside it, not over the next tool.
  const tooltip = page.locator("[data-slot=tooltip-content]");
  await expect(tooltip).toHaveText("Take it back");
  const [tool, tip] = [await undo.boundingBox(), await tooltip.boundingBox()];
  expect(tip?.x).toBeGreaterThan((tool?.x ?? 0) + (tool?.width ?? 0));
});

test("the arrows leave the field only at an end of its text", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const field = page.getByTestId("field").getByRole("textbox", { name: "Filter" });
  await field.click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("field").getByRole("button", { name: "Export" })).toBeFocused();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a row that scrolls brings the focused tool wholly into view, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const scene = page.getByTestId("scroll");
    await scene.getByRole("button", { name: "Undo" }).focus();
    await page.keyboard.press("End");
    const find = scene.getByRole("button", { name: "Find" });
    await expect(find).toBeFocused();
    await expect
      .poll(() =>
        find.evaluate((tool) => {
          const row = tool.closest("[data-slot=toolbar-row]")?.getBoundingClientRect();
          const box = tool.getBoundingClientRect();
          return !!row && box.left >= row.left - 1 && box.right <= row.right + 1;
        }),
      )
      .toBe(true);
  });
}

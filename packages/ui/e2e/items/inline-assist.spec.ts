import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("inline-assist");

const field = (page: Page) => page.getByRole("textbox", { name: "Note" });
const popup = (page: Page) => page.getByRole("dialog", { name: "Assistant" });
const mark = (page: Page, from: number, to: number) =>
  field(page).evaluate(
    (box: HTMLTextAreaElement, [start, end]) => {
      box.focus();
      box.setSelectionRange(start ?? 0, end ?? 0);
    },
    [from, to],
  );
const marked = (page: Page) =>
  field(page).evaluate((box: HTMLTextAreaElement) => [box.selectionStart, box.selectionEnd]);

test("changes the marked words with the keys, and Undo in the field takes it back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InTextarea");
  await mark(page, 4, 7);
  await page.getByRole("button", { name: "Assistant" }).click();
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Suggestion" })).toHaveText("TWO");
  await expect(field(page)).toHaveValue("One two three");
  await page.keyboard.press("Control+Enter");
  await expect(popup(page)).toHaveCount(0);
  await expect(field(page)).toHaveValue("One TWO three");
  await expect(page.locator("output")).toHaveText("One TWO three");
  await expect(field(page)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue("One two three");
  await expect(page.locator("output")).toHaveText("One two three");
});

test("puts all of a suggestion into a field with a limit", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Limited");
  await page.getByRole("button", { name: "Assistant" }).click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Insert below" }).click();
  await expect(field(page)).toHaveValue("One two three\n\nONE TWO THREE");
  await expect(field(page)).toHaveAttribute("maxlength", "14");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(page)).toHaveValue("One two three");
});

test("Escape gives the focus back, with the same words marked", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InTextarea");
  await mark(page, 4, 7);
  await page.getByRole("button", { name: "Assistant" }).click();
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  expect(await marked(page)).toEqual([4, 7]);
});

test("the field can be changed beside a suggestion, which then isn't written over it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InTextarea");
  await page.getByRole("button", { name: "Assistant" }).click();
  await page.getByRole("combobox").fill("louder");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Accept/ })).toBeVisible();
  await field(page).click({ position: { x: 8, y: 8 } });
  await page.keyboard.type("Now ");
  await expect(popup(page)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Accept/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
});

test("one line stands between two parts, never two on top of each other", async ({ page }) => {
  const partOf = (part: string) => page.locator(`[data-slot=inline-assist-${part}]`);
  await open(page, "InTextarea");
  await mark(page, 4, 7);
  await page.getByRole("button", { name: "Assistant" }).click();
  await expect(partOf("line")).toHaveCSS("border-bottom-width", "1px");
  await expect(partOf("list")).toHaveCSS("border-top-width", "0px");
  await page.getByRole("combobox").fill("louder");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Accept/ })).toBeVisible();
  await expect(partOf("suggestion")).toHaveCSS("border-top-width", "0px");
  await expect(partOf("end")).toHaveCSS("border-top-width", "1px");
});

test("nothing hangs out of a narrow window, right to left", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Narrow");
  await page.getByRole("button", { name: "Assistant" }).click();
  await page.getByRole("combobox").fill("louder");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Accept/ })).toBeVisible();
  const outer = await popup(page).boundingBox();
  if (!outer) throw new Error("not there");
  expect(outer.x).toBeGreaterThanOrEqual(0);
  expect(outer.x + outer.width).toBeLessThanOrEqual(320);
  for (const part of await popup(page).locator("button:visible, input:visible").all()) {
    const inner = await part.boundingBox();
    if (!inner) throw new Error("not there");
    expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
  }
});

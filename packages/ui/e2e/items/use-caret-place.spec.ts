import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-caret-place.fixture", "body{margin:0}");

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
  isNull: boolean;
}

const place = (page: Page, name: string, at?: number) =>
  page.evaluate(
    ([name, at]) =>
      (window as unknown as { place: (name: string, at?: number) => Place }).place(name, at),
    [name, at] as const,
  );

/** A press at the place of a letter has to put the caret before that letter. */
async function expectPress(page: Page, name: string, at: number) {
  const { left, top, height } = await place(page, name, at);
  await page.mouse.click(left, top + height / 2);
  const field = page.getByLabel(name, { exact: true });
  await expect
    .poll(() => field.evaluate((element: HTMLInputElement) => element.selectionStart), {
      message: `${name}, letter ${at}`,
    })
    .toBe(at);
}

test("knows the place of each letter in a field of many lines", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  for (const at of [0, 1, 9, 30, 42, 47, 66, 67]) await expectPress(page, "letter", at);
  const letter = page.getByLabel("letter", { exact: true });
  await letter.evaluate((element) => {
    element.scrollTop = 80;
  });
  for (const at of [90, 105, 118, 140]) await expectPress(page, "letter", at);
  for (const at of [0, 20, 40]) await expectPress(page, "large", at);
  for (const at of [0, 3, 12, 27, 43]) await expectPress(page, "hebrew", at);
});

test("follows a line that has scrolled", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const at of [0, 4, 11]) await expectPress(page, "line", at);
  const line = page.getByLabel("line", { exact: true });
  await line.press("End");
  const end = await place(page, "line");
  const box = await line.boundingBox();
  if (!box) throw new Error("The field isn't in the page.");
  // Its caret is in sight, at the end of what can be seen.
  expect(end.left).toBeGreaterThan(box.x + box.width - 40);
  expect(end.left).toBeLessThan(box.x + box.width);
  expect(end.top).toBeGreaterThan(box.y);
  expect(end.top + end.height).toBeLessThan(box.y + box.height);
  await expectPress(page, "line", 45);
  // Nothing of the measuring stays.
  expect(await page.evaluate(() => document.body.children.length)).toBeLessThan(3);
});

test("finds the caret of an editor, also in an empty line", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect((await place(page, "editor")).isNull).toBe(true);
  const lines = await page.locator("[contenteditable] p").all();
  await lines[0]?.click();
  await page.keyboard.press("End");
  const boxes = await Promise.all(lines.map((line) => line.boundingBox()));
  const first = await place(page, "editor");
  expect(first.left).toBeGreaterThan((boxes[0]?.x ?? 0) + 40);
  expect(first.left).toBeLessThan((boxes[0]?.x ?? 0) + 80);
  await page.keyboard.press("ArrowDown");
  const empty = await place(page, "editor");
  expect(Math.abs(empty.left - (boxes[1]?.x ?? 0))).toBeLessThan(2);
  expect(empty.top).toBeGreaterThan((boxes[1]?.y ?? 0) - 1);
  expect(empty.top).toBeLessThan((boxes[1]?.y ?? 0) + 6);
  expect(empty.height).toBeGreaterThan(10);
  // Once the caret is in another field, the editor has none.
  await page.getByLabel("line", { exact: true }).focus();
  await page.evaluate(() => getSelection()?.removeAllRanges());
  expect((await place(page, "editor")).isNull).toBe(true);
});

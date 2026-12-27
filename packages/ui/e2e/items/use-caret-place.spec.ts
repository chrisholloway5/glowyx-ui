import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// What a page may say of its own boxes doesn't move the letters that are measured.
const open = fixture(
  "../items/use-caret-place.fixture",
  "body{margin:0}body>div:not(#root){padding:9px;border:2px solid;max-width:90px;min-height:99px;display:flex}",
);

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
  await page.getByLabel(name, { exact: true }).scrollIntoViewIfNeeded();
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

test("breaks no lines where the field breaks none, and goes by the direction of each", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // Of a text without breaks what is in sight, the beginning of a line, and a tab.
  for (const at of [0, 6, 12, 18, 26, 27, 30]) await expectPress(page, "code", at);
  // Safari takes a press at the edge of the second line, letter 15, for one at its end.
  for (const at of [0, 4, 9, 16, 19, 25]) await expectPress(page, "auto", at);
  for (const at of [2, 5, 10, 14]) await expectPress(page, "mixed", at);
  // From right to left the question mark and the space of an English word keep their side.
  const before = await place(page, "mixed", 7);
  const box = await page.getByLabel("mixed", { exact: true }).boundingBox();
  if (!box) throw new Error("The field isn't in the page.");
  expect(before.left).toBeGreaterThan(box.x);
  expect(before.left).toBeLessThan(box.x + box.width);
});

test("finds the caret beside a name, and in lines without elements", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const put = (name: string, inText: boolean, at: number) =>
    page.getByLabel(name, { exact: true }).evaluate(
      (element, [inText, at]) => {
        element.focus();
        getSelection()?.collapse(inText ? element.firstChild : element, at);
      },
      [inText, at] as const,
    );
  const name = await page.getByText("Ada", { exact: true }).boundingBox();
  if (!name) throw new Error("The name isn't in the page.");
  await put("people", false, 2);
  const beside = await place(page, "people");
  expect(Math.abs(beside.left - (name.x + name.width))).toBeLessThan(1);
  expect(beside.width).toBe(0);
  expect(beside.height).toBeGreaterThan(10);
  await put("people", false, 1);
  expect(Math.abs((await place(page, "people")).left - name.x)).toBeLessThan(1);
  await put("people", false, 0);
  const first = await place(page, "people");
  expect(first.left).toBeLessThan(name.x - 20);

  // a, an empty line, bc
  const lines: Place[] = [];
  for (const at of [0, 1, 2, 3, 4, 6, 7]) {
    await put("plain", true, at);
    lines.push(await place(page, "plain"));
  }
  const [a, end, empty, b, c, ...last] = lines as [Place, Place, Place, Place, Place, Place];
  expect(end.left).toBeGreaterThan(a.left + 4);
  expect(Math.abs(empty.left - a.left)).toBeLessThan(1);
  expect(empty.top).toBeGreaterThan(a.top + 10);
  expect(Math.abs(b.left - a.left)).toBeLessThan(1);
  expect(b.top).toBeGreaterThan(empty.top + 10);
  expect(c.left).toBeGreaterThan(b.left + 4);
  expect(c.top).toBe(b.top);
  // The last break makes no line of its own.
  for (const { left, top } of last) {
    expect(Math.abs(left - a.left)).toBeLessThan(1);
    expect(top).toBeGreaterThan(b.top + 10);
    expect(top).toBeLessThan(b.top + 30);
  }
  await put("break", true, 2);
  const broken = await place(page, "break");
  expect(Math.abs(broken.left - a.left)).toBeLessThan(1);
  const box = await page.getByLabel("break", { exact: true }).boundingBox();
  expect(broken.top).toBeGreaterThan((box?.y ?? 0) + 25);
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

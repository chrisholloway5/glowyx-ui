import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/code-field.fixture", "body{margin:0}");
const field = (page: Page, name: string) => page.getByRole("textbox", { name });
const root = (page: Page, name: string) =>
  page.locator("[data-slot=code-field]").filter({ has: field(page, name) });

/**
 * Whether the place of the caret is in the frame and beside the numbers. No browser says where a
 * caret is drawn, so this asks the layer behind the letters.
 */
const caretIsInSight = (page: Page, name: string) =>
  field(page, name).evaluate((element: HTMLTextAreaElement) => {
    const frame = element.closest("[data-slot=code-field-frame]") as HTMLElement;
    const before = element.value.slice(0, element.selectionEnd).split("\n");
    const row = frame.querySelectorAll("[data-slot=code-field-line]")[before.length - 1] as Element;
    const [number, letters] = [...row.children] as [HTMLElement, HTMLElement];
    let left = before.at(-1)?.length ?? 0;
    let x =
      letters.getBoundingClientRect().x + Number.parseFloat(getComputedStyle(letters).paddingLeft);
    const walker = document.createTreeWalker(letters, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node && left > 0; ) {
      const range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, Math.min(left, node.length));
      x = range.getBoundingClientRect().right;
      left -= node.length;
      node = walker.nextNode() as Text | null;
    }
    const box = frame.getBoundingClientRect();
    const line = row.getBoundingClientRect();
    return {
      above: line.top >= box.top - 1,
      below: line.bottom <= box.bottom + 1,
      left: x >= number.getBoundingClientRect().right - 1,
      right: x <= box.right + 1,
    };
  });
const inSight = { above: true, below: true, left: true, right: true };

for (const zoom of [100, 200]) {
  test(`all layers are in line at ${zoom}%`, { tag: "@engines" }, async ({ page }) => {
    await open(page);
    await page.addStyleTag({ content: `html{font-size:${zoom}%}` });
    for (const name of ["Wrapped", "Wide"]) {
      const sizes = await root(page, name).evaluate((element) => {
        const text = element.querySelector("textarea") as HTMLTextAreaElement;
        const colors = element.querySelector("[data-slot=code-field-colors]") as HTMLElement;
        const lines = element.querySelector("[data-slot=code-field-lines]") as HTMLElement;
        const look = (each: Element) => {
          const style = getComputedStyle(each);
          return [
            style.font,
            style.letterSpacing,
            style.tabSize,
            style.padding,
            style.fontVariantLigatures,
          ];
        };
        const range = document.createRange();
        range.selectNodeContents(colors);
        const drawn = range.getBoundingClientRect();
        return {
          boxes: [text, colors].map((each) => {
            const { x, y, width, height } = each.getBoundingClientRect();
            return [x, y, width, height].map(Math.round);
          }),
          looks: [look(text), look(colors)],
          // Nothing of the text is cut off, and it takes as many lines as the layer below it.
          spare: [text.scrollHeight - text.clientHeight, text.scrollWidth - text.clientWidth],
          heights: [
            Math.round(drawn.height),
            [...lines.children].reduce((sum, line) => sum + line.getBoundingClientRect().height, 0),
          ],
        };
      });
      expect(sizes.boxes[0]).toEqual(sizes.boxes[1]);
      expect(sizes.looks[0]).toEqual(sizes.looks[1]);
      expect(sizes.spare).toEqual([0, 0]);
      expect(Math.abs((sizes.heights[0] as number) - (sizes.heights[1] as number))).toBeLessThan(
        zoom / 10,
      );
    }
    // The number of a line that wraps stands at its beginning, and the next one after its end.
    const tops = await root(page, "Wrapped")
      .locator("[data-slot=code-field-number]")
      .evaluateAll((all) => all.map((each) => each.getBoundingClientRect().top));
    expect((tops[2] as number) - (tops[1] as number)).toBeGreaterThan(
      3 * ((tops[1] as number) - (tops[0] as number)),
    );
  });
}

test("undo takes back an indent, and Escape then Tab leaves", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const short = field(page, "Short");
  await short.focus();
  await page.keyboard.type("a");
  await page.keyboard.press("Enter");
  await page.keyboard.type("b");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Tab");
  await expect(short).toHaveValue("  a\n  b");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(short).toHaveValue("a\nb");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(short).toHaveValue("a\nb");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(short).not.toBeFocused();
});

test("the caret stays in sight, beside the numbers too", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const short = field(page, "Short");
  await short.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("Enter");
  await page.keyboard.type("x".repeat(70));
  await expect
    .poll(async () => {
      const now = await caretIsInSight(page, "Short");
      if (now.below) return now;
      // How it lies there, for the browser that doesn't bring it into view.
      const frame = short.locator("xpath=ancestor::*[@data-slot='code-field-frame']");
      const lies = await frame.evaluate(({ scrollTop, scrollHeight, clientHeight, children }) => [
        scrollTop,
        scrollHeight,
        clientHeight,
        ...Array.from(children, (child) => child.getBoundingClientRect().height),
      ]);
      return { ...now, lies };
    })
    .toEqual(inSight);
  await page.keyboard.press("Home");
  await expect.poll(() => caretIsInSight(page, "Short")).toEqual(inSight);
  await page.keyboard.press("End");
  await expect.poll(() => caretIsInSight(page, "Short")).toEqual(inSight);
  for (let i = 0; i < 60; i++) await page.keyboard.press("ArrowLeft");
  await expect.poll(() => caretIsInSight(page, "Short")).toEqual(inSight);
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowUp");
  await expect.poll(() => caretIsInSight(page, "Short")).toEqual(inSight);
});

test("a press on a problem goes there, and leaving tidies only what is right", async ({ page }) => {
  await open(page);
  const wide = field(page, "Wide");
  await wide.fill(`[${"1, ".repeat(80)}1 2]`);
  await page.getByRole("button", { name: "After" }).focus();
  await page.getByRole("button", { name: "Line 1: a comma is missing" }).click();
  await expect(wide).toBeFocused();
  await expect.poll(() => caretIsInSight(page, "Wide")).toEqual(inSight);
  await wide.fill("[1,2]");
  // The field grows by this press, and the button gets it all the same.
  const after = page.getByRole("button", { name: "After" });
  await after.evaluate((button) => button.addEventListener("click", () => button.append("!")));
  await after.click();
  await expect(wide).toHaveValue("[\n  1,\n  2\n]");
  await expect(after).toHaveText("After!");
});

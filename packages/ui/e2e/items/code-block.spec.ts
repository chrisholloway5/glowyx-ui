import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/code-block.fixture");

const boxOf = (block: Locator) =>
  block.locator("[data-slot=code-frame-box]").filter({ visible: true });
const edges = (element: Locator) =>
  element.evaluate((node) => {
    const { left, right } = node.getBoundingClientRect();
    return { left, right };
  });

test("a mark reaches both ends of the longest line", async ({ page }) => {
  await open(page);
  const block = page.getByRole("figure", { name: "long.ts" });
  const box = boxOf(block);
  const mark = block.locator("[data-mark=neutral]");
  const [frame, start] = [await edges(box), await edges(mark)];
  expect(start.left).toBeCloseTo(frame.left, 0);
  expect(start.right).toBeGreaterThan(frame.right + 200);
  await box.evaluate((node) => node.scrollTo({ left: 1e5 }));
  expect((await edges(mark)).right).toBeCloseTo(frame.right, 0);
});

test("a selection by hand has the code and nothing else", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const code = page.getByRole("figure", { name: "long.ts" }).locator("pre");
  const selected = await code.evaluate((node) => {
    getSelection()?.selectAllChildren(node);
    return getSelection()?.toString();
  });
  expect(selected?.trim()).toMatch(/^const a = 1;\r?\nconst route = \[.*\];\r?\nconst b = 2;$/);
});

test("the box is a stop only while it scrolls", async ({ page }) => {
  await open(page);
  await expect(boxOf(page.getByRole("figure", { name: "long.ts" }))).toHaveAttribute(
    "tabindex",
    "0",
  );
  await expect(boxOf(page.getByRole("figure", { name: "Short" }))).not.toHaveAttribute("tabindex");
});

test("a wrapped line goes on behind its own indent", async ({ page }) => {
  await open(page);
  const line = page.getByRole("figure", { name: "Wrapped" }).locator("[data-line='2']");
  const starts = await line.evaluate((node) => {
    const text = [...node.childNodes].find((each) => each.nodeType === Node.TEXT_NODE) as Text;
    const range = document.createRange();
    range.selectNodeContents(text);
    range.setStart(text, 4);
    const rows = new Map<number, number>();
    for (const { left, top } of range.getClientRects()) {
      const row = Math.round(top);
      rows.set(row, Math.min(left, rows.get(row) ?? left));
    }
    return [...rows.values()];
  });
  expect(starts.length).toBeGreaterThan(2);
  // Two characters further in than where its words begin.
  const [first = 0, ...others] = starts;
  for (const left of others) {
    expect(left).toBeGreaterThan(first + 10);
    expect(left).toBeLessThan(first + 20);
  }
});

test("each file is found where it was left", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const block = page.getByRole("figure", { name: "Tabs" });
  // Of all that show: the file before goes in the frame after the press, before anything is painted.
  const places = () => boxOf(block).evaluateAll((nodes) => nodes.map((node) => node.scrollLeft));
  await boxOf(block).evaluate((node) => node.scrollTo({ left: 120 }));
  await block.getByRole("tab", { name: "two.ts" }).click();
  await expect.poll(places).toEqual([0]);
  await block.getByRole("tab", { name: "one.ts" }).click();
  await expect.poll(places).toEqual([120]);
});

test("the buttons stand in the header, on the line of the title", async ({ page }) => {
  await open(page);
  const block = page.getByRole("figure", { name: "long.ts" });
  const header = await block.locator("[data-slot=code-block-header]").boundingBox();
  const button = await block.getByRole("button", { name: "Copy code" }).boundingBox();
  if (!header || !button) throw new Error("Nothing is drawn.");
  expect(Math.abs(button.y + button.height / 2 - (header.y + header.height / 2))).toBeLessThan(1.5);
});

test("code reads from left to right on a page that doesn't", async ({ page }) => {
  await open(page);
  const block = page.getByRole("figure", { name: "one.ts" });
  const number = await edges(block.locator("[data-slot=code-block-number]"));
  const word = await edges(block.getByText("const"));
  const button = await edges(block.getByRole("button", { name: "Copy code" }));
  expect(number.right).toBeLessThanOrEqual(word.left);
  expect(button.left).toBeGreaterThan(word.right);
});

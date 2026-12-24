import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/code-frame.fixture");

test("the server's HTML is as high as the frame stays", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const frame = page.getByTestId("folds");
  await expect(page.getByTestId("open")).toBeVisible();
  const box = await frame.locator("[data-slot=code-frame-box]").boundingBox();
  // Twelve lines of 24px and the space above them.
  expect(box?.height).toBeCloseTo(12 * 24 + 12, 0);
  const now = await page.locator("#frame").boundingBox();
  await expect(page.locator("output")).toHaveText(String(now?.height));
});

test("folding again leaves the button where it was", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Show all 80 lines" }).click();
  const less = page.getByRole("button", { name: "Show less" });
  await less.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 150));
  const before = await less.boundingBox();
  // A press of the test's own would scroll first.
  await less.evaluate((button: HTMLElement) => button.click());
  const more = page.getByRole("button", { name: "Show all 80 lines" });
  await expect(more).toBeVisible();
  expect((await more.boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0);
});

test("wrapping keeps the line at the top of the view", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const frame = page.getByTestId("open");
  const places = () =>
    frame.locator("code").evaluate((code) => {
      const node = code.firstChild as Text;
      const text = node.data;
      return Array.from({ length: 80 }, (_, index) => {
        const at = text.indexOf(`line ${index + 1}${index % 5 === 0 ? " " : "\n"}`);
        const range = document.createRange();
        range.setStart(node, Math.max(0, at));
        range.setEnd(node, Math.max(0, at) + 1);
        return range.getBoundingClientRect().top;
      });
    });
  await frame.evaluate((node) =>
    window.scrollTo(0, node.getBoundingClientRect().top + scrollY + 700),
  );
  const before = await places();
  const top = before.findIndex((y) => y >= 0);
  const toggle = frame.getByRole("button", { name: "Wrap lines" });
  await toggle.evaluate((button: HTMLElement) => button.click());
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const after = await places();
  // The line itself or the one before it, which is cut by the edge of the window.
  expect(Math.abs((after[top] ?? 0) - (before[top] ?? 0))).toBeLessThanOrEqual(24);
  // The page was in need of it: wrapped lines above have pushed it down.
  expect((after[top] ?? 0) - (after[0] ?? 0)).toBeGreaterThan(
    (before[top] ?? 0) - (before[0] ?? 0) + 24,
  );
});

test("going to a hidden line opens it", async ({ page }) => {
  await open(page);
  const frame = page.getByTestId("folds");
  await expect(frame).toHaveAttribute("data-folded");
  // As the browser's search does it.
  await frame.locator("code").evaluate((code) => {
    const mark = document.createElement("span");
    const range = document.createRange();
    const node = code.firstChild as Text;
    range.setStart(node, node.data.indexOf("line 60\n"));
    range.collapse(true);
    range.insertNode(mark);
    mark.scrollIntoView({ block: "center" });
  });
  await expect(frame).not.toHaveAttribute("data-folded");
});

test("a long line scrolls in the box, and out from under the button", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const frame = page.getByTestId("open");
  const box = frame.locator("[data-slot=code-frame-box]");
  const wide = await box.evaluate((node) => {
    node.scrollLeft = node.scrollWidth;
    return node.scrollWidth > node.clientWidth;
  });
  expect(wide).toBe(true);
  const button = await frame.getByRole("button", { name: "Wrap lines" }).boundingBox();
  const end = await frame.locator("pre").evaluate((pre) => pre.getBoundingClientRect().right);
  expect(end).toBeLessThanOrEqual(button?.x ?? 0);
  await frame.getByRole("button", { name: "Wrap lines" }).click();
  expect(await box.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
});

test("on paper everything is there", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("folds")).toHaveAttribute("data-folded");
  await page.emulateMedia({ media: "print" });
  const box = page.getByTestId("folds").locator("[data-slot=code-frame-box]");
  expect((await box.boundingBox())?.height).toBeGreaterThan(80 * 24);
  await expect(page.getByTestId("folds").locator("button").first()).toBeHidden();
});

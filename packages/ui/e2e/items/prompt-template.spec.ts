import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/prompt-template.fixture");

const name = (page: Page) => page.getByRole("textbox", { name: "name" });
const size = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};

test("a gap is as wide as its text, then takes more lines and never pushes the page wide", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  await name(page).fill("Ada");
  const short = await size(name(page));
  await name(page).fill("Ada and her sister");
  const longer = await size(name(page));
  expect(longer.width).toBeGreaterThan(short.width + 40);
  expect(longer.height).toBeCloseTo(short.height, 0);

  await name(page).fill(`${"everybody who lives here ".repeat(4)}${"x".repeat(80)}`);
  const lines = await size(name(page));
  expect(lines.height).toBeGreaterThan(short.height * 3);
  // All of it can be seen: the unseen copy that makes the room breaks its lines in the same places.
  expect(await name(page).evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("Use goes to the empty gap, Tab to the next, and a choice is made with the keyboard", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Use" }).click();
  await expect(name(page)).toBeFocused();
  await page.keyboard.type("Ada");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("combobox", { name: "topic" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "rent" })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox")).not.toHaveText("topic");
  await expect(page.getByText("is still empty")).toHaveCount(0);
});

test("a mark after a gap doesn't begin a line of its own", async ({ page }) => {
  await open(page);
  const sentence = page.locator("[data-slot=prompt-template-sentence]");
  const gap = await size(page.getByRole("combobox"));
  // Just too narrow for the gap and the full stop.
  const { x } = await size(sentence);
  await sentence.evaluate(
    (el, width) => {
      el.style.width = `${width}px`;
    },
    gap.x + gap.width + 4 - x,
  );
  const { bottom, top } = await sentence.evaluate((el) => {
    const range = document.createRange();
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last: Node | null = null;
    for (let node = texts.nextNode(); node; node = texts.nextNode())
      if (node.textContent?.trim() === ".") last = node;
    if (!last) throw new Error("no full stop");
    range.selectNodeContents(last);
    return range.getBoundingClientRect();
  });
  const after = await size(page.getByRole("combobox"));
  expect((top + bottom) / 2).toBeGreaterThan(after.y);
  expect((top + bottom) / 2).toBeLessThan(after.y + after.height);
});

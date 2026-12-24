import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("inline-edit");
const everywhere = { tag: "@engines" };

/** Where each line of a text stands. */
const linesOf = (text: Locator) =>
  text.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const tops = new Set<number>();
    let [left, right] = [Number.POSITIVE_INFINITY, 0];
    for (const box of range.getClientRects()) {
      tops.add(Math.round(box.top));
      left = Math.min(left, box.left);
      right = Math.max(right, box.right);
    }
    return { tops: [...tops], left: Math.round(left), right: Math.round(right) };
  });

test("no letter moves when text and field change places", everywhere, async ({ page }) => {
  await open(page, "Heading");
  const before = await linesOf(page.locator("[data-slot=inline-edit-text]"));
  const below = await page.getByTestId("below").boundingBox();
  expect(before.tops.length).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Edit title" }).click();
  // A field's own lines can't be measured, so the text that gives it its height is, and that the
  // field lies on it with the same letters.
  expect(await linesOf(page.locator("[data-slot=inline-edit-size]"))).toEqual(before);
  const field = page.getByRole("textbox", { name: "title" });
  const same = await field.evaluate((element: HTMLElement) => {
    const frame = element.parentElement as HTMLElement;
    const [own, around] = [getComputedStyle(element), getComputedStyle(frame)];
    const names = ["font", "letterSpacing", "paddingTop", "paddingLeft", "paddingRight"] as const;
    return {
      styles: names.filter((name) => own[name] !== around[name]),
      width: element.offsetWidth - frame.offsetWidth,
      rest: element.scrollHeight - frame.offsetHeight,
    };
  });
  expect(same).toEqual({ styles: [], width: 0, rest: 0 });
  expect(await page.getByTestId("below").boundingBox()).toEqual(below);
});

for (const [label, align] of [
  ["name", "right"],
  ["title", "center"],
] as const) {
  test(`the text stays at its side, ${align}`, everywhere, async ({ page }) => {
    await open(page, "Sides");
    const button = page.getByRole("button", { name: `Edit ${label}` });
    const text = page.locator("[data-slot=inline-edit]", { has: button });
    const before = await linesOf(text.locator("[data-slot=inline-edit-text]"));
    await button.click();
    expect(await linesOf(page.locator("[data-slot=inline-edit-size]"))).toEqual(before);
    // The field's own letters can't be measured, so its alignment is asked for.
    await expect(page.getByRole("textbox", { name: label })).toHaveCSS("text-align", align);
  });
}

test("the Enter that opens it doesn't write over the text", everywhere, async ({ page }) => {
  await open(page, "Heading");
  const button = page.getByRole("button", { name: "Edit title" });
  await button.focus();
  await page.keyboard.press("Enter");
  const field = page.getByRole("textbox", { name: "title" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("A bench by the pond, and room for bees");
  await page.keyboard.type("A pond");
  // Held down, it saves, and doesn't open the field again.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(button).toBeFocused();
  await expect(page.getByRole("heading", { name: "A pond", exact: true })).toBeVisible();
});

test("marking a part of the text to copy it doesn't open the field", async ({ page }) => {
  await open(page, "Heading");
  const box = await page.locator("[data-slot=inline-edit-text]").boundingBox();
  if (!box) throw new Error("There is no text.");
  await page.mouse.move(box.x + 4, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 16, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection()?.toString().length)).toBeGreaterThan(2);
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("the field grows with its lines, an empty last one too", async ({ page }) => {
  await open(page, "Lines");
  await page.getByRole("button", { name: "Edit note" }).click();
  const field = page.getByRole("textbox", { name: "note" });
  const height = () => field.evaluate((element: HTMLElement) => element.offsetHeight);
  const hidden = () => field.evaluate((element) => element.scrollHeight - element.clientHeight);
  const before = await height();
  expect(await hidden()).toBe(0);
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Enter");
  expect(await height()).toBeGreaterThan(before);
  expect(await hidden()).toBe(0);
});

test("another window that takes the focus saves nothing", async ({ page }) => {
  await open(page, "Heading");
  await page.getByRole("button", { name: "Edit title" }).click();
  await page.keyboard.type("A pond");
  await page.getByRole("textbox").evaluate((field) => field.dispatchEvent(new FocusEvent("blur")));
  await expect(page.getByRole("textbox")).toHaveValue("A pond");
});

test("opens from a menu and keeps the focus", everywhere, async ({ page }) => {
  await open(page, "FromMenu");
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "title" })).toBeFocused();
  await page.keyboard.type("Ideas");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Ideas")).toBeVisible();
});

test("the pencil shows where nothing can hover", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await open(page, "Heading");
  await expect(page.getByRole("button", { name: "Edit title" })).toHaveCSS("opacity", "1");
  await context.close();
});

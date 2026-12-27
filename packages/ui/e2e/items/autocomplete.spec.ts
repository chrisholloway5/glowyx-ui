import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/autocomplete.fixture", "body{margin:0}");

const marked = (input: Locator) =>
  input.evaluate((node: HTMLInputElement) =>
    node.value.slice(node.selectionStart ?? 0, node.selectionEnd ?? 0),
  );

test("the completed letters are selected, so that typing goes on over them", async ({ page }) => {
  await open(page);
  const input = page.getByRole("combobox", { name: "Completes" });
  await input.pressSequentially("ber");
  await expect(input).toHaveValue("Bergen");
  expect(await marked(input)).toBe("gen");
  await page.keyboard.type("l");
  await expect(input).toHaveValue("Berlin");
  expect(await marked(input)).toBe("in");
  await page.keyboard.press("Backspace");
  await expect(input).toHaveValue("Berl");
});

test("Tab leaves with the completed word", async ({ page }) => {
  await open(page);
  const input = page.getByRole("combobox", { name: "Completes" });
  await input.pressSequentially("li");
  await expect(input).toHaveValue("Lisbon");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(input).toHaveValue("Lisbon");
  await expect(input).not.toBeFocused();
});

test("the list is as wide as the field, below it or above it, wherever there is room", async ({
  page,
}) => {
  await open(page);
  for (const [name, above] of [
    ["Plain", false],
    ["Bottom", true],
  ] as const) {
    const input = page.getByRole("combobox", { name });
    await input.pressSequentially("ber");
    const popup = page.locator("[data-slot=autocomplete-content]");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("opacity", "1");
    const field = await page
      .locator("[data-slot=autocomplete-frame]", { has: input })
      .boundingBox();
    const list = await popup.boundingBox();
    if (!field || !list) throw new Error("not drawn");
    expect(list.width).toBeCloseTo(field.width, 0);
    if (above) expect(list.y + list.height).toBeLessThan(field.y);
    else expect(list.y).toBeGreaterThan(field.y + field.height);
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
  }
});

test("no empty box stays when nothing fits any more", async ({ page }) => {
  await open(page);
  const input = page.getByRole("combobox", { name: "Plain" });
  const popup = page.locator("[data-slot=autocomplete-content]");
  await input.pressSequentially("os");
  await expect(popup).toBeVisible();
  await input.pressSequentially("x");
  await expect(popup).toBeHidden();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Backspace");
  await expect(popup).toBeVisible();
});

test("a field for a search has one cross that empties it, and not the browser's beside it", async ({
  page,
}) => {
  await open(page);
  const input = page.getByRole("combobox", { name: "Search" });
  await input.fill("ber");
  await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
  // The browser's own stands at the end of the text field, and a click there would empty it.
  const box = await input.boundingBox();
  if (!box) throw new Error("not drawn");
  for (const inward of [6, 12, 18, 24]) {
    await page.mouse.click(box.x + box.width - inward, box.y + box.height / 2);
  }
  await expect(input).toHaveValue("ber");
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("generated-label");

const part = (scope: Page | Locator, name: string) =>
  scope.locator(`[data-slot=generated-label-${name}]`);
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

test("a press 12px above or below its middle still reaches it, at every size @engines", async ({
  page,
}) => {
  await open(page, "Buttons");
  const buttons = await part(page, "tag").all();
  expect(buttons).toHaveLength(9);
  const heights = [];
  for (const button of buttons) {
    heights.push(Math.round((await boxOf(button)).height));
    const isReached = await button.evaluate((element) => {
      element.scrollIntoView({ block: "center" });
      const box = element.getBoundingClientRect();
      const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const at = (x: number, y: number) =>
        element.contains(document.elementFromPoint(middle.x + x, middle.y + y));
      return [at(0, -11.5), at(0, 11.5), at(-11.5, 0), at(11.5, 0)];
    });
    expect(isReached).toEqual([true, true, true, true]);
  }
  expect(heights.slice(0, 6)).toEqual([16, 20, 22, 16, 20, 22]);
});

test("nothing moves as the way back comes, and after it the focus is in the field @engines", async ({
  page,
}) => {
  await open(page, "InAField");
  const field = page.getByRole("textbox", { name: "Title", exact: true });
  const before = await boxOf(field);
  await field.focus();
  await page.keyboard.press("End");
  await page.keyboard.type("!");
  const back = page.getByRole("button", { name: "Back to the generated text" });
  await expect(back).toBeVisible();
  expect(await boxOf(field)).toEqual(before);
  const { width, height } = await boxOf(back);
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  await expect(field).toHaveCSS("background-image", "none");
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Water damage");
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS("background-image", /radial-gradient/);
});

test("the details open by a key and close with Escape, and the focus is back @engines", async ({
  page,
}) => {
  await open(page, "InAField");
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: "AI-generated, show details" });
  await expect(button).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("dialog", { name: "AI-generated" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("in print it stays as words, without its buttons @engines", async ({ page }) => {
  await open(page, "OnPaper");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("text").getByText("AI", { exact: true })).toBeVisible();
  await expect(part(page.getByTestId("icon"), "print")).toBeVisible();
  await expect(part(page.getByTestId("icon"), "print")).toHaveText(
    "AI-generated, edited by a person",
  );
  await expect(part(page.getByTestId("sentence"), "words")).toBeVisible();
  for (const back of await part(page, "revert").all()) await expect(back).toBeHidden();
});

test("who selects everything gets the text without the labels", async ({ page }) => {
  await open(page, "OnPaper");
  await page.keyboard.press("ControlOrMeta+A");
  const text = await page.evaluate(() => getSelection()?.toString().trim());
  expect(text).toBe("Most of them praise the breakfast.");
});

test("a long sentence breaks its line within a narrow column @engines", async ({ page }) => {
  await open(page, "Narrow");
  const sentences = page.locator("[data-slot=generated-label][data-variant=sentence]");
  await expect(sentences).toHaveCount(2);
  for (const label of await sentences.all()) {
    expect((await boxOf(label)).width).toBeLessThanOrEqual(220);
    for (const child of await label.locator("*").all()) {
      const { x, width } = await boxOf(child);
      expect(x + width).toBeLessThanOrEqual(220.5);
    }
  }
  expect((await boxOf(part(page, "words").first())).height).toBeGreaterThanOrEqual(40);
});

test("a long word of your own is cut in the tag, with its state and the way back whole @engines", async ({
  page,
}) => {
  await open(page, "Narrow");
  const label = page.locator("[data-slot=generated-label][data-variant=text]");
  for (const name of ["tag", "mark", "revert"]) {
    const { x, width } = await boxOf(label.locator(`[data-slot=generated-label-${name}]`));
    expect(x + width, name).toBeLessThanOrEqual(220.5);
    expect(width, name).toBeGreaterThan(10);
  }
});

test("the surface has no light in a wireframe @engines", async ({ page }) => {
  await open(page, "Wireframe");
  await expect(page.getByTestId("lit")).toHaveCSS("background-image", /radial-gradient/);
  await expect(page.getByTestId("plain")).toHaveCSS("background-image", "none");
});

test("in forced colours the tag has a line around it, and the surface no light", async ({
  page,
  browserName,
}) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "InAField");
  const line = await part(page, "tag").evaluate((element) => {
    const { borderTopColor, borderTopWidth, backgroundImage } = getComputedStyle(element);
    return { borderTopColor, borderTopWidth, backgroundImage };
  });
  expect(line.backgroundImage).toBe("none");
  expect(line.borderTopWidth).toBe("1px");
  expect(line.borderTopColor).not.toMatch(/^rgba\(.*, 0\)$|transparent/);
  await expect(page.getByRole("textbox")).toHaveCSS("background-image", "none");
});

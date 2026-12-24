import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/prompt-input.fixture");

const box = (page: Page) => page.getByRole("textbox", { name: "Message" });
const height = async (page: Page) => (await box(page).boundingBox())?.height ?? 0;
const lines = (count: number) => Array.from({ length: count }, (_, i) => `Line ${i}`).join("\n");

for (const measured of [false, true]) {
  test(`grows line by line, then scrolls${measured ? ", where it has to be measured" : ""}`, {
    tag: "@engines",
  }, async ({ page }) => {
    if (measured)
      await page.evaluate(() => {
        CSS.supports = () => false;
      });
    const host = measured ? "textarea { field-sizing: fixed !important }" : "";
    await open(page, { host });
    const line = await box(page).evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).lineHeight),
    );
    const one = await height(page);
    await box(page).fill(lines(3));
    expect(await height(page)).toBeCloseTo(one + 2 * line, 0);
    await box(page).fill(lines(4));
    const full = await height(page);
    expect(full).toBeCloseTo(one + 3 * line, 0);
    await box(page).fill(lines(9));
    expect(await height(page)).toBe(full);
    expect(await box(page).evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

    await box(page).fill("word ".repeat(30));
    await page.setViewportSize({ width: 1200, height: 700 });
    const wide = await height(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await expect.poll(() => height(page)).toBeGreaterThan(wide);
    await page.setViewportSize({ width: 1200, height: 700 });
    await box(page).fill("");
    expect(await height(page)).toBeCloseTo(one, 0);
  });
}

test("the focus stays in the text when it is sent and stopped with the mouse", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await box(page).fill("Hello");
  await page.getByRole("button", { name: "Send" }).dblclick();
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue("");
  // The second half of the double click didn't stop it.
  await expect(page.getByRole("listitem")).toHaveText(["send Hello"]);
  await page.keyboard.type("More");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue("More");
  await expect(page.getByRole("listitem")).toHaveText(["send Hello", "stop"]);
});

test("a click on the empty frame goes to the text, and the ring is round the whole", async ({
  page,
}) => {
  await open(page);
  const form = page.getByRole("form", { name: "Prompt" });
  const shadow = () => form.evaluate((el) => getComputedStyle(el).boxShadow);
  const before = await shadow();
  const toolbar = await page.getByTestId("toolbar").boundingBox();
  if (!toolbar) throw new Error("no toolbar");
  await page.mouse.click(toolbar.x + toolbar.width / 2, toolbar.y + toolbar.height / 2);
  await expect(box(page)).toBeFocused();
  await expect.poll(shadow).not.toBe(before);
  await expect(box(page)).toHaveCSS("outline-style", "none");
});

test("Undo takes out what was put in at the caret", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await box(page).pressSequentially("one three");
  await box(page).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(3, 4));
  await page.getByRole("button", { name: "Insert" }).click();
  await expect(box(page)).toHaveValue("one two three");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(box(page)).toHaveValue("one three");
});

test("two texts that are put in at once stand behind each other", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await box(page).pressSequentially("one three");
  await box(page).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(3, 4));
  await page.getByRole("button", { name: "Dictate" }).click();
  await expect(box(page)).toHaveValue("one two and three");
});

test("the same file can be chosen twice in a row", async ({ page }) => {
  await open(page);
  const file = { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("a") };
  for (const count of [1, 2]) {
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Attach files" }).click();
    await (await chooser).setFiles(file);
    await expect(page.getByRole("listitem")).toHaveText(Array(count).fill("dialog a.txt"));
  }
});

test("a word of 300 letters doesn't widen the page at 320 px, and the buttons are 32 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await box(page).fill("a".repeat(300));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const name of ["Attach files", "Send"]) {
    const size = await page.getByRole("button", { name }).boundingBox();
    expect(Math.min(size?.width ?? 0, size?.height ?? 0)).toBeGreaterThanOrEqual(32);
  }
});

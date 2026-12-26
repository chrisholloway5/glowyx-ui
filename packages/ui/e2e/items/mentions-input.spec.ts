import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { itemPage } from "./page.js";

const { open } = itemPage("mentions-input");

const box = (page: Page, name = "Comment") => page.getByRole("textbox", { name });
const list = (page: Page) => page.getByRole("listbox");
const stored = (page: Page) => page.locator("output");

test("Undo and Redo know what was chosen, with its id", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Plain");
  await box(page).click();
  await page.keyboard.type("Hi @ada");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(stored(page)).toHaveText("Hi @[Adam Keller](user:13)");
  await expect(box(page)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(box(page)).toHaveValue("Hi @ada");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(stored(page)).toHaveText("Hi @[Adam Keller](user:13)");
  // The space behind it, and then all of the name at once.
  await page.keyboard.press("End");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(box(page)).toHaveValue("Hi ");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(stored(page)).toHaveText("Hi @[Adam Keller](user:13)");
});

withClipboard("a mention goes from one field to the other", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await open(page, "Two");
  await box(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+x");
  await expect(box(page)).toHaveValue("");
  // Undo brings the name back as a mention.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(stored(page)).toHaveText("Ask @[Ada Moreau](user:12) today");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(box(page)).toHaveValue("");
  await box(page, "Reply").click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(box(page, "Reply")).toHaveValue("Ask @Ada Moreau today");
  await expect(page.getByTestId("shown").locator("[data-trigger='@']")).toHaveText("@Ada Moreau");
});

// Only Chromium lets a test compose, as the keyboards of most phones do with every word.
test("a row that is pressed takes the place of a word that is still composed", async ({ page }) => {
  await open(page, "Plain");
  await box(page).click();
  await page.keyboard.type("Hi @");
  await expect(page.getByRole("option")).toHaveCount(4);
  const devtools = await page.context().newCDPSession(page);
  for (const text of ["a", "ad"]) {
    const { length } = text;
    await devtools.send("Input.imeSetComposition", {
      text,
      selectionStart: length,
      selectionEnd: length,
    });
  }
  await expect(box(page)).toHaveValue("Hi @ad");
  await expect(page.getByRole("option")).toHaveCount(2);
  await page.getByRole("option", { name: "Adam Keller" }).click();
  await expect(box(page)).toHaveValue("Hi @Adam Keller ");
  await expect(stored(page)).toHaveText("Hi @[Adam Keller](user:13)");
  await expect(list(page)).toBeHidden();
  await page.keyboard.type("!");
  await expect(stored(page)).toHaveText("Hi @[Adam Keller](user:13) !");
});

test("in a Dialog, Escape and a press on a row are only for the list", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InDialog");
  const dialog = page.getByRole("dialog");
  await box(page).click();
  await page.keyboard.type("@");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toBeHidden();
  await expect(dialog).toBeVisible();
  await page.keyboard.type(" @");
  await page.getByRole("option", { name: "Mina Sato" }).click();
  await expect(stored(page)).toHaveText("@ @[Mina Sato](user:14)");
  await expect(box(page)).toBeFocused();
  await expect(dialog).toBeVisible();
  await expect(list(page)).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the list stands below the sign, and above it where there is no room", {
  tag: "@engines",
}, async ({ page }) => {
  const popup = page.locator("[data-slot=mentions-input-list]");
  const settle = () =>
    popup.evaluate((el) => Promise.all(el.getAnimations().map((each) => each.finished)));
  const place = async (name: string) => {
    const found = await page.locator(`[data-slot=${name}]`).boundingBox();
    if (!found) throw new Error(`no ${name}`);
    return found;
  };
  await page.setViewportSize({ width: 800, height: 500 });
  await open(page, "Plain");
  await box(page).click();
  await page.keyboard.type("Who is it, @");
  await expect(list(page)).toBeVisible();
  await settle();
  let [sign, at] = [await place("mentions-input-place"), await place("mentions-input-list")];
  expect(sign.x).toBeGreaterThan(80);
  expect(at.x).toBeCloseTo(sign.x, 0);
  // The list stands on whole pixels, and a line of text ends where its font has it end.
  expect(Math.abs(at.y - (sign.y + sign.height) - 6)).toBeLessThanOrEqual(0.5);

  await open(page, "Bottom");
  await box(page).click();
  await page.keyboard.type("@");
  await expect(list(page)).toBeVisible();
  await settle();
  [sign, at] = [await place("mentions-input-place"), await place("mentions-input-list")];
  expect(Math.abs(sign.y - (at.y + at.height) - 6)).toBeLessThanOrEqual(0.5);
});

test("grows by its lines, then scrolls with the caret", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Bottom");
  const frame = page.locator("[data-slot=mentions-input]");
  const height = () => frame.evaluate((el) => el.clientHeight);
  const one = await height();
  await box(page).click();
  await page.keyboard.press("Enter");
  const line = (await height()) - one;
  expect(line).toBeGreaterThan(15);
  for (let i = 0; i < 6; i += 1) await page.keyboard.press("Enter");
  expect(await height()).toBeCloseTo(one + 3 * line, 0);
  // The last line is in view with the room below it, though nothing stands in it yet.
  const rest = () => frame.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  // The two heights are rounded and the place isn't, so at the very end it may be a whole pixel.
  expect(await rest()).toBeLessThanOrEqual(1);
  await page.keyboard.press("ControlOrMeta+Home");
  await expect.poll(() => frame.evaluate((el) => el.scrollTop)).toBeLessThan(1);
});

/** Where a picture has ink, by squares of 4px. */
async function ink(page: Page, picture: Buffer): Promise<boolean[]> {
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const { width, height } = image;
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("no canvas");
    context.drawImage(image, 0, 0);
    const found: boolean[] = [];
    for (let y = 0; y + 4 <= height; y += 4) {
      for (let x = 0; x + 4 <= width; x += 4) {
        const { data } = context.getImageData(x, y, 4, 4);
        found.push(data.some((value, i) => i % 4 === 0 && value < 128));
      }
    }
    return found;
  }, picture.toString("base64"));
}

test("what is painted stands behind the same letters, at every size of the text", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Long");
  const inner = page.locator("[data-slot=mentions-input-inner]");
  const frame = page.locator("[data-slot=mentions-input]");
  await frame.evaluate((el) => {
    el.style.maxHeight = "none";
    el.style.background = "white";
  });
  const only = (part: string) =>
    page.addStyleTag({
      content: `[data-slot^=mentions-input] { background: none !important; box-shadow: none !important;
        text-decoration: none !important; color: transparent !important }
        [data-slot=mentions-input-${part}], [data-slot=mentions-input-${part}] * {
        color: black !important; visibility: visible !important }`,
    });
  for (const size of ["100%", "137%", "200%"]) {
    for (const width of [320, 700]) {
      await page.setViewportSize({ width, height: 700 });
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = size;
      }, size);
      const pictures: boolean[][] = [];
      for (const part of ["text", "layer"]) {
        const style = await only(part);
        pictures.push(await ink(page, await inner.screenshot({ caret: "hide" })));
        await style.evaluate((el) => (el as Element).remove());
      }
      const [text = [], layer = []] = pictures;
      const all = text.filter(Boolean).length;
      const other = text.filter((has, i) => has !== layer[i]).length;
      expect(all, `${size} at ${width}px`).toBeGreaterThan(500);
      expect(other / all, `${size} at ${width}px`).toBeLessThan(0.05);
    }
  }
});

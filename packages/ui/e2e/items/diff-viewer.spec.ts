import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open: openScene } = itemPage("diff-viewer");
const open = (page: Page) => openScene(page, "Files");
test.use({ viewport: { width: 1280, height: 900 } });

const fileOf = (page: Page, name: string) => page.getByRole("group", { name, exact: true }).first();
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
const textOf = (file: Locator, text: string) =>
  file.locator("[data-slot=diff-viewer-text]", { hasText: text });

/** Marks text with the mouse, from the start of one line to the end of another, and copies it. */
async function copy(page: Page, from: Locator, to: Locator): Promise<string> {
  const [start, end] = [await boxOf(from), await boxOf(to)];
  await page.mouse.move(start.x + 1, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width + 4, end.y + end.height / 2, { steps: 5 });
  await page.mouse.up();
  // Read on its way out: not every browser lets a test look at the clipboard.
  await page.evaluate(() => {
    document.body.dataset.copied = "";
    const read = (event: ClipboardEvent) => {
      document.body.dataset.copied = event.clipboardData?.getData("text/plain");
    };
    window.addEventListener("copy", read, { once: true });
  });
  await page.keyboard.press("ControlOrMeta+c");
  return page.evaluate(() => document.body.dataset.copied ?? "");
}

test("copying from one side gives the text of that side alone", async ({ page }) => {
  await open(page);
  const file = fileOf(page, "wrapped.ts");
  const old = await copy(page, textOf(file, "const c = 3;"), textOf(file, "end();").first());
  expect(old).toBe("const c = 3;\nend();");
  const now = await copy(page, textOf(file, "const c = 4;"), textOf(file, "end();").last());
  expect(now).toBe("const c = 4;\nend();");
  const one = await copy(
    page,
    textOf(fileOf(page, "unified.ts"), "const c = 4;"),
    textOf(fileOf(page, "unified.ts"), "end();"),
  );
  expect(one).toBe("const c = 4;\nend();");
});

test("two versions of a wrapped line are as high as each other", async ({ page }) => {
  await open(page);
  const cells = fileOf(page, "wrapped.ts").locator("td", { hasText: "harbour" });
  await expect(cells).toHaveCount(2);
  const [one, two] = [await boxOf(cells.first()), await boxOf(cells.last())];
  expect(one.height).toBeGreaterThan(50);
  expect(two).toMatchObject({ y: one.y, height: one.height });
});

test("both sides scroll together, to the end of the longest line", async ({ page }) => {
  await open(page);
  const file = fileOf(page, "split.ts");
  const [one, two] = [textOf(file, "harbour").first(), textOf(file, "harbour").last()];
  const before = [await boxOf(one), await boxOf(two)] as const;
  const numbers = file.locator("[data-slot=diff-viewer-number]").first();
  const number = await boxOf(numbers);
  const box = file.locator("[data-slot=scroll-box]");
  await box.evaluate((node) => node.scrollTo({ left: 1e5 }));
  await expect.poll(async () => (await boxOf(one)).x).toBeLessThan(before[0].x - 400);
  const after = [await boxOf(one), await boxOf(two)] as const;
  expect(before[0].x - after[0].x).toBeCloseTo(before[1].x - after[1].x, 0);
  expect(after[1].x + after[1].width).toBeLessThanOrEqual(
    (await boxOf(box)).x + (await boxOf(box)).width,
  );
  // The numbers stay.
  expect((await boxOf(numbers)).x).toBeCloseTo(number.x, 0);
});

test("in one column the numbers and the comments stay while the lines scroll", async ({ page }) => {
  await open(page);
  const file = fileOf(page, "unified.ts");
  const box = file.locator("[data-slot=scroll-box]");
  const number = file.locator("[data-slot=diff-viewer-number]").nth(1);
  const note = file.locator("[data-slot=diff-viewer-note]");
  const places = async () => [(await boxOf(number)).x, (await boxOf(note)).x];
  const before = await places();
  expect((await boxOf(note)).width).toBeCloseTo((await boxOf(box)).width, 0);
  await box.evaluate((node) => node.scrollTo({ left: 300 }));
  await expect
    .poll(async () => (await boxOf(textOf(file, "const a = 1;"))).x)
    .toBeLessThan((await boxOf(box)).x);
  const now = await places();
  now.forEach((place, i) => {
    expect(place).toBeCloseTo(before[i] as number, 0);
  });
});

test("two sides become one column where there is no room, and come back", async ({ page }) => {
  await open(page);
  const layouts = () =>
    page
      .locator("[data-slot=diff-file]")
      .evaluateAll((files) => files.map((file) => (file as HTMLElement).dataset.layout));
  expect(await layouts()).toEqual(["split", "split", "split", "unified"]);
  await page.setViewportSize({ width: 800, height: 900 });
  await expect.poll(layouts).toEqual(["unified", "split", "split", "unified"]);
  await page.setViewportSize({ width: 320, height: 900 });
  await expect.poll(layouts).toEqual(["unified", "unified", "unified", "unified"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [1280, 800, 320]) {
  test(`nothing moves when the page is hydrated: ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const places = async () =>
      Promise.all(
        ["auto", "split", "wrapped", "unified"].map((name) => boxOf(fileOf(page, `${name}.ts`))),
      );
    await openScene(page, "Files", { hydrate: "never" });
    const before = await places();
    // What is there is seen: a table each, with its last line.
    for (const name of ["auto", "split", "wrapped", "unified"]) {
      const file = fileOf(page, `${name}.ts`);
      await expect(file.locator("table:visible")).toHaveCount(1);
      await expect(textOf(file, "end();").filter({ visible: true }).last()).toBeVisible();
    }
    await open(page);
    expect(await places()).toEqual(before);
    await expect(page.locator("table")).toHaveCount(4);
  });
}

test("one stop for Tab is left when two sides become one column", async ({ page }) => {
  await open(page);
  const file = fileOf(page, "auto.ts");
  await file.getByRole("button", { name: "Old line 2" }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(file.getByRole("button", { name: "New line 3" })).toBeFocused();
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(file).toHaveAttribute("data-layout", "unified");
  await expect(file.locator("tbody button[tabindex='0']")).toHaveCount(1);
});

test("a number is a button that shows its focus and is high enough", async ({ page }) => {
  await open(page);
  const file = fileOf(page, "auto.ts");
  await file.getByRole("button", { name: "Old line 2" }).focus();
  await page.keyboard.press("ArrowRight");
  const button = file.getByRole("button", { name: "New line 2" });
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("box-shadow", /inset/);
  expect((await boxOf(button)).height).toBeGreaterThanOrEqual(24);
});

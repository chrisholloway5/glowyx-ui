import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("floating-window");
test.use({ viewport: { width: 1000, height: 700 } });
const engines = { tag: "@engines" };

const win = (page: Page, name: string) => page.getByRole("dialog", { name });
const grip = (box: Locator) => box.locator("[data-slot=floating-window-grip]");
const boxOf = async (what: Locator) => {
  const box = await what.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  return [box.x, box.y, box.width, box.height].map(Math.round) as [number, number, number, number];
};
/** Where it has come to rest, without the 5% that it grows as it opens. */
const rests = (what: Locator, x: number, y: number, width = 360, height = 320) =>
  expect.poll(() => boxOf(what)).toEqual([x, y, width, height]);

async function show(page: Page, scene: string, name: string, options = {}) {
  await open(page, scene, options);
  await page.getByRole("button", { name: `Open ${name}` }).click();
  const box = win(page, name);
  await expect(box).toBeFocused();
  return box;
}

/** Drags it by its middle, for a window that of the head. */
async function drag(page: Page, what: Locator, dx: number, dy: number, drop = true) {
  const box = await what.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  const [x, y] = [box.x + box.width / 2, box.y + Math.min(20, box.height / 2)];
  await page.mouse.move(x, y);
  await page.mouse.down();
  // The first 3px, up to where a press becomes a drag, don't count.
  await page.mouse.move(x + 4, y);
  // Firefox hears of nothing beyond the browser's window here.
  const { width = 0, height = 0 } = page.viewportSize() ?? {};
  const within = (to: number, end: number) => Math.max(1, Math.min(end - 2, to));
  await page.mouse.move(within(x + 3 + dx, width), within(y + dy, height), { steps: 8 });
  if (drop) await page.mouse.up();
}

test(
  "the head moves it, over a frame too, and one render follows at the end",
  engines,
  async ({ page }) => {
    const box = await show(page, "Notes", "Notes");
    await rests(box, 100, 100);
    await drag(page, box, 200, 150);
    await rests(box, 300, 250);
    const told = page.locator("output");
    await expect(told).toHaveText("1");
    expect(Number(await told.getAttribute("data-steps"))).toBeGreaterThan(0);
    // Back over the frame inside.
    await drag(page, box, -100, -100);
    await rests(box, 200, 150);
  },
);

test("it can't be dragged out of reach", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  await rests(box, 100, 100);
  await drag(page, box, -500, -500);
  await rests(box, 0, 0);
  await drag(page, box, 930, 670);
  await rests(box, 640, 380);
});

test(
  "it comes back into view when the browser shrinks, and goes back when it grows",
  engines,
  async ({ page }) => {
    const box = await show(page, "Notes", "Notes");
    await rests(box, 100, 100);
    await drag(page, box, 500, 250);
    await rests(box, 600, 350);
    await page.setViewportSize({ width: 700, height: 400 });
    await rests(box, 340, 80);
    await page.setViewportSize({ width: 1000, height: 700 });
    await rests(box, 600, 350);
  },
);

test(
  "Escape in the middle of a drag takes it back and leaves it open",
  engines,
  async ({ page }) => {
    const box = await show(page, "Notes", "Notes");
    await rests(box, 100, 100);
    await drag(page, box, 200, 200, false);
    await expect.poll(async () => (await boxOf(box))[0]).toBe(300);
    await page.keyboard.press("Escape");
    await rests(box, 100, 100);
    await page.mouse.up();
    await expect(box).toBeVisible();
    await expect(page.locator("output")).toHaveText("0");
  },
);

test("arrows move it, Enter keeps that and Escape undoes it", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  await rests(box, 100, 100);
  const move = box.getByRole("button", { name: "Move window" });
  const byKeys = async () => {
    await move.focus();
    await page.keyboard.press("Enter");
    const item = page.getByRole("menuitem", { name: "Move with the arrow keys" });
    await expect(item).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(move).toBeFocused();
    await expect(box).toHaveAttribute("data-moving", "");
  };
  await byKeys();
  await expect(box.getByRole("status")).toHaveText(/Arrow keys move the window/);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await rests(box, 116, 164);
  await page.keyboard.press("Enter");
  await expect(box).not.toHaveAttribute("data-moving");
  await rests(box, 116, 164);
  await expect(page.getByRole("menu")).toHaveCount(0);

  await byKeys();
  await page.keyboard.press("ArrowLeft");
  await rests(box, 100, 164);
  await page.keyboard.press("Escape");
  await rests(box, 116, 164);
  await expect(box).toBeVisible();
  await expect(move).toBeFocused();
});

test("the menu puts it into a corner, where it stays as the browser changes", async ({ page }) => {
  const box = await show(page, "Bounded", "Brush");
  // From its room, since the page may scroll for a press.
  const inRoom = async (x: number, y: number) =>
    expect
      .poll(async () => {
        const [room, now] = [await boxOf(page.locator("[data-room]")), await boxOf(box)];
        return [now[0] - room[0], now[1] - room[1]];
      })
      .toEqual([x, y]);
  await inRoom(600 - 360 - 16, 400 - 320 - 16);
  await box.getByRole("button", { name: "Move window" }).click();
  await page.getByRole("menuitem", { name: "To the top left" }).press("Enter");
  await inRoom(16, 16);
  // Its room is the element's: not beyond it.
  await drag(page, box, 900, 0);
  await inRoom(240, 16);
});

test("edges and the corner make it larger and smaller", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  await rests(box, 100, 100);
  const width = box.getByRole("separator", { name: "Width" });
  await width.focus();
  await page.keyboard.press("ArrowRight");
  await rests(box, 100, 100, 376, 320);
  await expect(width).toHaveAttribute("aria-valuenow", "376");
  await page.keyboard.press("Home");
  await rests(box, 100, 100, 240, 320);
  await box.getByRole("separator", { name: "Height" }).focus();
  await page.keyboard.press("ArrowDown");
  await rests(box, 100, 100, 240, 336);

  await drag(page, box.locator("[data-slot=floating-window-corner]"), 99, 50);
  await rests(box, 100, 100, 340, 386);
  // Never beyond the room.
  await page.setViewportSize({ width: 800, height: 700 });
  await expect(width).toHaveAttribute("aria-valuemax", "700");
  await width.focus();
  await page.keyboard.press("End");
  await rests(box, 100, 100, 700, 386);
});

test("one in the centre stays where it is as its edge is dragged", engines, async ({ page }) => {
  const box = await show(page, "Centred", "Brush");
  await rests(box, 320, 190);
  // An edge follows from where it was pressed.
  await drag(page, box.getByRole("separator", { name: "Width" }), 97, 0);
  await rests(box, 320, 190, 460, 320);
  await drag(page, box.locator("[data-slot=floating-window-corner]"), 49, 40);
  await rests(box, 320, 190, 510, 360);
});

test("a double press on the head fills the room and goes back", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  await rests(box, 100, 100);
  await grip(box).dblclick({ position: { x: 40, y: 10 } });
  await rests(box, 8, 8, 984, 684);
  await expect(box.getByRole("button", { name: "Move window" })).toHaveCount(0);
  await box.getByRole("button", { name: "Restore" }).click();
  await rests(box, 100, 100);
  await box.getByRole("button", { name: "Minimize" }).click();
  await expect(box.getByTitle("Map")).toBeHidden();
  expect((await boxOf(box))[2]).toBe(256);
  // The focus is on the button that was pressed.
  await expect(box.getByRole("button", { name: "Restore" })).toBeFocused();
});

test("text in it can be marked, and a press on it doesn't move it", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  await rests(box, 100, 100);
  await box.getByText("Ask about").dblclick();
  expect(await page.evaluate(() => getSelection()?.toString().trim())).not.toBe("");
  const text = await box.getByText("Ask about").boundingBox();
  if (!text) throw new Error("It isn't drawn");
  await page.mouse.move(text.x + 2, text.y + 5);
  await page.mouse.down();
  await page.mouse.move(text.x + 120, text.y + 5, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection()?.toString())).toMatch(/^Ask/);
  await rests(box, 100, 100);
});

test("the page stays in use, and Escape there closes nothing", engines, async ({ page }) => {
  const box = await show(page, "Notes", "Notes");
  const field = page.getByLabel("Supplier");
  await field.click();
  await expect(field).toBeFocused();
  await expect(box).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(box).toBeVisible();
  await box.getByText("Ask about").click();
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open Notes" })).toBeFocused();
});

test("a modal dialog takes it out of use", engines, async ({ page }) => {
  const box = page.getByRole("dialog", { name: "Notes", includeHidden: true });
  await show(page, "Notes", "Notes");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(win(page, "Sure?")).toBeVisible();
  await expect(win(page, "Notes")).toHaveCount(0);
  await page.keyboard.press("F6");
  await expect(box).not.toBeFocused();
  // It stands behind the dialog.
  const [x, y, w] = await boxOf(win(page, "Sure?"));
  const top = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest("[role=dialog]")?.textContent,
    [x + w / 2, y + 4] as const,
  );
  expect(top).toContain("Sure?");
});

test(
  "a press or the focus brings one to the front, and nothing in it loads again",
  engines,
  async ({ page }) => {
    await show(page, "Three", "One");
    for (const name of ["Two", "Three"])
      await page.getByRole("button", { name: `Open ${name}`, exact: true }).press("Enter");
    const [one, two, three] = ["One", "Two", "Three"].map((name) => win(page, name)) as [
      Locator,
      Locator,
      Locator,
    ];
    await expect(three).toBeFocused();
    await expect(three).not.toHaveAttribute("data-behind");
    await expect.poll(() => page.evaluate(() => (window as { loads?: number }).loads)).toBe(1);
    await one.click({ position: { x: 20, y: 150 } });
    await expect(one).not.toHaveAttribute("data-behind");
    await expect(three).toHaveAttribute("data-behind", "");
    const above = await page.evaluate(
      () => document.elementFromPoint(300, 260)?.closest("[role=dialog]")?.textContent,
    );
    expect(above).toContain("One");
    expect(await page.evaluate(() => (window as { loads?: number }).loads)).toBe(1);

    await two.getByRole("button", { name: "In Two" }).focus();
    await expect(two).not.toHaveAttribute("data-behind");
    // The page doesn't hear of a press in a frame.
    await one.click({ position: { x: 40, y: 70 } });
    await expect(one).not.toHaveAttribute("data-behind");
    await two.getByRole("button", { name: "In Two" }).focus();

    await page.getByRole("button", { name: "Put in order" }).click({ force: true });
    // From the back to the front.
    await rests(three, 40, 40, 300, 200);
    await rests(one, 80, 80, 300, 200);
    await rests(two, 120, 120, 300, 200);
  },
);

test("F6 goes from the page to each window and back", engines, async ({ page }) => {
  await show(page, "Three", "One");
  await page.getByRole("button", { name: "Open Two", exact: true }).press("Enter");
  await expect(win(page, "Two")).toBeFocused();
  // To the button that opened it, as nothing else had the focus since.
  await page.keyboard.press("F6");
  await expect(page.getByRole("button", { name: "Open Two", exact: true })).toBeFocused();
  const field = page.getByLabel("Supplier");
  await field.focus();
  await page.keyboard.press("F6");
  await expect(win(page, "One")).toBeFocused();
  await page.keyboard.press("F6");
  await expect(win(page, "Two")).toBeFocused();
  await page.keyboard.press("F6");
  await expect(field).toBeFocused();
  await page.keyboard.press("Shift+F6");
  await expect(win(page, "Two")).toBeFocused();
});

test("it is where it was after the page is loaded again", engines, async ({ page }) => {
  const box = await show(page, "Remembered", "Keys");
  await rests(box, 100, 100);
  await drag(page, box, 100, 50);
  await rests(box, 200, 150);
  await box.getByRole("separator", { name: "Width" }).focus();
  await page.keyboard.press("ArrowRight");
  await rests(box, 200, 150, 376, 320);
  await rests(await show(page, "Remembered", "Keys"), 200, 150, 376, 320);
});

test("one that is open from the start leaves the focus alone", engines, async ({ page }) => {
  await open(page, "FromTheStart");
  const box = win(page, "Tips");
  await rests(box, 624, 364);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  // Closed and opened again, it takes it.
  await box.getByRole("button", { name: "Close" }).click();
  await expect(box).toHaveCount(0);
  await page.getByRole("button", { name: "Open Tips" }).click();
  await expect(box).toBeFocused();
});

test(
  "from right to left its place is counted from the left all the same",
  engines,
  async ({ page }) => {
    const box = await show(page, "Notes", "Notes", { dir: "rtl" });
    await rests(box, 100, 100);
    const edge = box.getByRole("separator", { name: "Width" });
    await edge.focus();
    await page.keyboard.press("ArrowRight");
    await rests(box, 100, 100, 376, 320);
    await drag(page, box, 50, 0);
    await rests(box, 150, 100, 376, 320);
  },
);

test(
  "on a narrow page it is a sheet, and the same element when the phone is turned",
  engines,
  async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    const box = await show(page, "Notes", "Notes");
    await expect(box).toHaveAttribute("data-form", "sheet");
    await rests(box, 0, 280, 375, 420);
    await expect(box.getByRole("separator")).toHaveCount(0);
    await box.evaluate((el) => el.setAttribute("data-same", ""));
    await page.setViewportSize({ width: 800, height: 375 });
    await expect(box).toHaveAttribute("data-form", "window");
    await expect(box).toHaveAttribute("data-same", "");
    await rests(box, 100, 55);
  },
);

test("a press brings any of twelve to the front", engines, async ({ page }) => {
  await open(page, "Twelve");
  for (const name of ["No. 11", "No. 2", "No. 1", "No. 10"]) {
    const box = page.getByRole("dialog", { name, exact: true });
    await grip(box).click({ position: { x: 20, y: 8 } });
    // Its middle lies under the ones that were in front of it.
    await expect
      .poll(() =>
        box.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        }),
      )
      .toBe(true);
  }
});

test("it keeps the focus when what folds it is folded away", engines, async ({ page }) => {
  const box = await show(page, "FoldsItself", "Search");
  await box.getByRole("button", { name: "Out of my way" }).click();
  await expect(box).toHaveAttribute("data-stage", "minimized");
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
});

test("its name is still read with text of twice the size", engines, async ({ page }) => {
  const box = await show(page, "Bounded", "Brush");
  const name = box.locator("[data-slot=floating-window-title]");
  const head = box.locator("[data-slot=floating-window-header]");
  await expect.poll(async () => (await boxOf(head))[3]).toBe(44);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await expect.poll(() => name.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  // The buttons stand below it, in the window, and folded it is as high as both.
  const [x, , width] = await boxOf(box);
  const [left, , all] = await boxOf(box.locator("[data-slot=floating-window-controls]"));
  expect(left).toBeGreaterThan(x);
  expect(left + all).toBeLessThan(x + width);
  await box.getByRole("button", { name: "Minimize" }).click();
  await expect.poll(async () => (await boxOf(box))[3] - (await boxOf(head))[3]).toBe(2);
});

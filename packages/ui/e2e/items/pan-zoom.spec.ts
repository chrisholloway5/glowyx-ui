import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("pan-zoom");
const rootOf = (page: Page) => page.locator("[data-slot=pan-zoom]");

const part = (page: Page, slot: string) => page.locator(`[data-slot=pan-zoom-${slot}]`);
const content = (page: Page) => page.getByTestId("content");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return box;
};
type Box = Awaited<ReturnType<typeof boxOf>>;
const near = (box: Box) => ({
  x: expect.closeTo(box.x, 0),
  y: expect.closeTo(box.y, 0),
  width: expect.closeTo(box.width, 0),
  height: expect.closeTo(box.height, 0),
});
/** Until it has come to rest. */
const settled = async (page: Page) => {
  let last = "";
  await expect
    .poll(async () => {
      const before = last;
      last = JSON.stringify(await boxOf(content(page)));
      return last === before;
    })
    .toBe(true);
};
/** To 225%, by the button. */
const enlarge = async (page: Page) => {
  await button(page, "Zoom in").click();
  await expect(part(page, "level")).toHaveText("150%");
  await button(page, "Zoom in").click();
  await expect(part(page, "level")).toHaveText("225%");
  await settled(page);
};
const inside = (outer: Box, inner: Box) => {
  expect(inner.x).toBeGreaterThanOrEqual(outer.x);
  expect(inner.y).toBeGreaterThanOrEqual(outer.y);
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
  expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height);
};

for (const width of [320, 900]) {
  test(`at ${width}px the page of the server stands as it stays`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const places = async () => {
      const all = [
        part(page, "frame"),
        content(page),
        part(page, "buttons"),
        page.locator("main p"),
      ];
      return Promise.all(all.map(boxOf));
    };
    await open(page, "Plan", { hydrate: "never" });
    const before = await places();
    // As wide as the page, and all of it shows.
    expect(before[0]?.width).toBe(width - 20);
    expect(before[1]?.width).toBeCloseTo(Math.min(width - 20, (before[0]?.height ?? 0) * 2), 0);
    await open(page, "Plan");
    await page.waitForTimeout(200);
    expect(await places()).toEqual(before.map(near));
    await expect(part(page, "minimap")).toBeHidden();
  });
}

test("a link in it works, and a drag from it moves the content alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plan");
  await enlarge(page);
  const link = page.getByRole("link", { name: "Kitchen" });
  const before = await boxOf(link);
  await page.mouse.move(before.x + 10, before.y + 10);
  await page.mouse.down();
  await page.mouse.move(before.x + 110, before.y + 60, { steps: 5 });
  await page.mouse.up();
  await settled(page);
  expect((await boxOf(link)).x).toBeGreaterThan(before.x + 60);
  expect(await page.evaluate(() => location.hash)).toBe("");
  await link.click();
  expect(await page.evaluate(() => location.hash)).toBe("#kitchen");
});

test("what is marked keeps its size and its place in every frame of a zoom", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plan");
  const seen = await part(page, "in").evaluate(async (button: HTMLElement) => {
    const boxOf = (name: string) =>
      (document.querySelector(`[data-testid=${name}]`) as Element).getBoundingClientRect();
    const frames: Record<"width" | "pin" | "down" | "size" | "dot" | "dotSize", number>[] = [];
    button.click();
    button.click();
    for (const start = performance.now(); performance.now() - start < 800; ) {
      await new Promise(requestAnimationFrame);
      const [content, pin, dot] = [boxOf("content"), boxOf("pin"), boxOf("dot")];
      frames.push({
        width: content.width,
        pin: (pin.left + pin.width / 2 - content.left) / content.width,
        down: (pin.bottom - content.top) / content.height,
        size: pin.width,
        dot: (dot.left + dot.width / 2 - content.left) / content.width,
        dotSize: dot.width,
      });
    }
    return frames;
  });
  // It did grow, on the way as well.
  const widths = seen.map(({ width }) => width);
  expect(Math.max(...widths)).toBeGreaterThan(Math.min(...widths) * 1.8);
  expect(new Set(widths.map(Math.round)).size).toBeGreaterThan(2);
  const dotSize = seen[0]?.dotSize ?? 0;
  for (const frame of seen) {
    expect(frame.pin).toBeCloseTo(0.25, 2);
    expect(frame.down).toBeCloseTo(0.5, 2);
    expect(frame.dot).toBeCloseTo(0.75, 2);
    expect(Math.abs(frame.size - 20)).toBeLessThan(0.5);
    expect(Math.abs(frame.dotSize - dotSize)).toBeLessThan(0.5);
  }
});

test("the buttons stand one above the other, and in a row where the frame is low", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page, "Plan");
  const root = rootOf(page);
  const tall = await boxOf(part(page, "buttons"));
  expect(tall.height).toBeGreaterThan(tall.width * 3);
  inside(await boxOf(root), tall);

  await open(page, "Low");
  const low = rootOf(page);
  // The lowest that has room for all of them.
  inside(await boxOf(low), await boxOf(part(page, "buttons")));
  await low.evaluate((root: HTMLElement) => root.style.setProperty("height", "120px"));
  const row = await boxOf(part(page, "buttons"));
  expect(row.width).toBeGreaterThan(row.height * 3);
  inside(await boxOf(low), row);
});

for (const [width, letters] of [
  [220, 100],
  [320, 200],
] as const) {
  test(`at ${width}px with letters of ${letters}% every button is in the frame, and none on another`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Plan");
    const root = rootOf(page);
    await page.addStyleTag({ content: `html{font-size:${letters}%}` });
    await enlarge(page);
    const frame = await boxOf(root);
    const buttons = await Promise.all((await root.getByRole("button").all()).map(boxOf));
    expect(buttons).toHaveLength(8);
    for (const [at, box] of buttons.entries()) {
      inside(frame, box);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      for (const other of buttons.slice(at + 1)) {
        const isApart =
          box.x + box.width <= other.x + 0.5 ||
          other.x + other.width <= box.x + 0.5 ||
          box.y + box.height <= other.y + 0.5 ||
          other.y + other.height <= box.y + 0.5;
        expect(isApart, `${JSON.stringify(box)} and ${JSON.stringify(other)}`).toBe(true);
      }
    }
  });
}

test("says once which key zooms, while the page scrolls on", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plan");
  const root = rootOf(page);
  const hint = root.getByText(/^Hold (Ctrl|⌘) and scroll to zoom$/);
  await page.mouse.move(200, 200);
  // More than once: Playwright's WebKit says where on the screen its mouse is only after a turn of the wheel.
  await expect(async () => {
    await page.mouse.move(220, 220);
    await page.mouse.wheel(0, 10);
    await expect(hint).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(part(page, "level")).toHaveText("100%");
  await expect(hint).toBeHidden();
  await page.mouse.move(230, 230);
  await page.mouse.wheel(0, 60);
  await page.waitForTimeout(500);
  await expect(hint).toBeHidden();
});

test("goes over the whole screen, shows all of it there, and says what its buttons do", async ({
  page,
}) => {
  await open(page, "Plan");
  const root = rootOf(page);
  const before = await boxOf(content(page));
  await button(page, "Full screen").click();
  const leave = button(page, "Leave full screen");
  await expect(leave).toBeFocused();
  const screen = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  expect(await boxOf(root)).toEqual({ x: 0, y: 0, ...screen });
  const width = Math.min(screen.width, screen.height * 2);
  await expect.poll(async () => (await boxOf(content(page))).width).toBeCloseTo(width, 0);
  await button(page, "Zoom in").hover();
  await expect(root.locator("[data-slot=tooltip-content]")).toHaveText("Zoom in");
  await leave.click();
  await expect(button(page, "Full screen")).toBeVisible();
  await settled(page);
  expect(await boxOf(content(page))).toEqual(near(before));
});

test("on paper all of it shows, without the buttons", { tag: "@engines" }, async ({ page }) => {
  for (const scene of ["Plan", "Low", "Actual"]) {
    await open(page, scene);
    const root = rootOf(page);
    await button(page, "Zoom in").click();
    await expect(part(page, "level")).toHaveText("150%");
    await settled(page);
    await page.emulateMedia({ media: "print" });
    const paper = await boxOf(root);
    const whole = await boxOf(content(page));
    // As wide as the paper, or as high as is allowed on it.
    expect(whole.width).toBeCloseTo(Math.min(paper.width, paper.height * 2), 0);
    expect(whole.height).toBeCloseTo(whole.width / 2, 0);
    expect(whole.x + whole.width / 2).toBeCloseTo(paper.x + paper.width / 2, 0);
    expect(whole.y).toBeCloseTo(paper.y, 0);
    expect(whole.width).toBeGreaterThan(paper.width * 0.8);
    await expect(part(page, "controls")).toBeHidden();
    await expect(part(page, "minimap")).toBeHidden();
    await page.emulateMedia({ media: "screen" });
  }
});

test("the rectangle in the small picture can be dragged, and a press beside it goes there", async ({
  page,
}) => {
  await open(page, "Plan");
  await enlarge(page);
  const map = await boxOf(part(page, "minimap"));
  const view = part(page, "minimap-view");
  const before = await boxOf(view);
  const [frame, whole] = [await boxOf(part(page, "frame")), await boxOf(content(page))];
  expect(Math.abs(before.width - (map.width * frame.width) / whole.width)).toBeLessThan(2);
  // Not by its middle: it goes on from where it is taken.
  const at = { x: before.x + 6, y: before.y + 6 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 12, at.y + 5, { steps: 3 });
  // Out of the small picture, and it still follows.
  await page.mouse.move(at.x + 400, at.y + 5);
  await page.mouse.move(at.x + 12, at.y + 5);
  await page.mouse.up();
  await settled(page);
  const after = await boxOf(view);
  expect(after.x).toBeCloseTo(before.x + 12, 0);
  expect(after.y).toBeCloseTo(before.y + 5, 0);
  await expect(part(page, "level")).toHaveText("225%");

  // Inside its round corner.
  await page.mouse.click(map.x + 12, map.y + 12);
  await expect.poll(async () => (await boxOf(view)).x).toBeLessThan(map.x + 3);
  await settled(page);
  const corner = await boxOf(view);
  // No further than to the edge of the content.
  expect(corner.x).toBeCloseTo(map.x, -1);
  expect(corner.y).toBeCloseTo(map.y, -1);
  const now = await boxOf(content(page));
  expect(now.x).toBeCloseTo(frame.x, 0);
  expect(now.y).toBeCloseTo(frame.y, 0);
});

test("takes the room that an app leaves it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Rest");
  const root = rootOf(page);
  const app = await boxOf(page.getByTestId("app"));
  expect(await boxOf(root)).toEqual(near({ ...app, y: app.y + 40, height: app.height - 40 }));
  expect((await boxOf(content(page))).height).toBeCloseTo(Math.min(380, app.width / 2), 0);
});

test("shows all of it when the place it is in opens", async ({ page }) => {
  await open(page, "Closed");
  await button(page, "Open").click();
  const frame = await boxOf(part(page, "frame"));
  const whole = await boxOf(content(page));
  expect(whole.width).toBeCloseTo(Math.min(frame.width, frame.height * 2), 0);
  await expect(button(page, "Show everything")).toBeDisabled();
  await expect(part(page, "minimap")).toBeHidden();
  await button(page, "Zoom in").click();
  await expect(part(page, "minimap")).toBeVisible();
});

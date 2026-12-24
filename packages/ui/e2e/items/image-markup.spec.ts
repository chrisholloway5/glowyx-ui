import { expect, type Page, test } from "@playwright/test";
import type { ImageMarkupActions, ImageMarkupProps } from "../../src/components/ui/image-markup.js";
import type { ImageMark } from "../../src/lib/image-marks.js";
import { fixture } from "../support.js";

const load = fixture("../items/image-markup.fixture");

declare global {
  interface Window {
    paintSecret: () => Promise<Blob>;
  }
}

interface State {
  marks: ImageMark[];
  status: string;
  selected: string | null;
}
const state = async (page: Page): Promise<State> =>
  JSON.parse((await page.getByTestId("state").textContent()) ?? "");

/** A picture of 1000 by 500 pixels, shown at half its size. */
async function open(page: Page, props: Partial<ImageMarkupProps> = {}) {
  await load(page);
  await page.evaluate(async (props) => {
    const { show } = window as unknown as { show: (props: object) => void };
    show({ src: await window.paintSecret(), ...props });
  }, props);
  await expect.poll(async () => (await state(page)).status).toBe("loaded");
}
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} has no box`);
  return box;
};
const image = "[data-slot=image-markup-image]";
/** Both in pixels of the picture. */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  const { x, y, width } = await boxOf(page, image);
  const scale = width / 1000;
  await page.mouse.move(x + from[0] * scale, y + from[1] * scale);
  await page.mouse.down();
  await page.mouse.move(x + to[0] * scale, y + to[1] * scale, { steps: 6 });
  await page.mouse.up();
}
const mark = (id: string, type: ImageMark["type"], more: Partial<ImageMark> = {}): ImageMark => ({
  ...{ id, type, x: 100, y: 100, width: 200, height: 100, color: "chart-1" },
  ...more,
});

test("what is under a black bar is gone from the file", { tag: "@engines" }, async ({ page }) => {
  await open(page, { defaultTool: "redact" });
  await drag(page, [380, 180], [620, 320]);
  await expect(page.getByRole("button", { name: "Black bar 1" })).toBeFocused();
  const { size, red, middle, corner, type, name } = await page.evaluate(async () => {
    const { actions } = window as unknown as { actions: { current: ImageMarkupActions } };
    const file = await actions.current.getFile();
    const bitmap = await createImageBitmap(file);
    const canvas = Object.assign(document.createElement("canvas"), {
      width: bitmap.width,
      height: bitmap.height,
    });
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let red = 0;
    for (let at = 0; at < data.length; at += 4) if ((data[at] ?? 0) > 20) red += 1;
    const pixel = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data];
    return {
      ...{ size: [canvas.width, canvas.height], red, type: file.type, name: file.name },
      ...{ middle: pixel(500, 250), corner: pixel(5, 5) },
    };
  });
  expect({ size, red, type, name }).toEqual({
    ...{ size: [1000, 500], red: 0, type: "image/png", name: "image.png" },
  });
  expect(middle).toEqual([0, 0, 0, 255]);
  expect(corner).toEqual([0, 255, 0, 255]);
});

test("a hand draws, moves and resizes, and each is one step back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { defaultTool: "box" });
  await drag(page, [100, 100], [300, 200]);
  const close = (value: number) => expect.closeTo(value, -1);
  await expect
    .poll(async () => (await state(page)).marks)
    .toMatchObject([{ x: close(100), y: close(100), width: close(200), height: close(100) }]);
  // Its corner can be pulled at once, with the same tool.
  await drag(page, [300, 200], [400, 300]);
  await expect
    .poll(async () => (await state(page)).marks)
    .toMatchObject([{ x: close(100), y: close(100), width: close(300), height: close(200) }]);
  await page.getByRole("button", { name: "Select" }).click();
  // By its line: inside of a box one may want what lies under it.
  await drag(page, [250, 100], [350, 150]);
  await expect
    .poll(async () => (await state(page)).marks)
    .toMatchObject([{ x: close(200), y: close(150), width: close(300) }]);
  const undo = page.getByRole("button", { name: "Undo" });
  await undo.click();
  await expect.poll(async () => (await state(page)).marks[0]?.x).toBeCloseTo(100, -1);
  await undo.click();
  await expect.poll(async () => (await state(page)).marks[0]?.width).toBeCloseTo(200, -1);
  await undo.click();
  await expect.poll(async () => (await state(page)).marks).toEqual([]);
  // It keeps the focus though there is nothing left to undo.
  await expect(undo).toBeFocused();
});

test("a text is typed where it will stand, as large as it will be", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { defaultTool: "text" });
  const { x, y } = await boxOf(page, image);
  await page.mouse.click(x + 60, y + 60);
  const field = page.getByRole("textbox", { name: "Text on the picture" });
  await expect(field).toBeFocused();
  await page.keyboard.type("Bravo");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Papa");
  // The letters of the tools do nothing here.
  await expect(page.getByRole("button", { name: "Text", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const typed = await boxOf(page, "textarea");
  await page.mouse.click(x + 300, y + 200);
  await expect(field).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Text: Bravo Papa" })).toBeFocused();
  const drawn = await boxOf(page, "[data-mark] text >> nth=0");
  expect(drawn.x).toBeCloseTo(typed.x, -1);
  // The box of the drawn one also has the light round its letters.
  expect(Math.abs(drawn.y - typed.y)).toBeLessThan(6);
  // Two lines in both.
  const all = await boxOf(page, "[data-slot=image-markup-mark]");
  expect(Math.abs(all.height - typed.height)).toBeLessThan(6);
  expect((await state(page)).marks).toMatchObject([{ text: "Bravo\nPapa" }]);

  // A double press on it writes on.
  await page.getByRole("button", { name: "Select" }).click();
  await page.mouse.dblclick(drawn.x + 10, drawn.y + 8);
  await expect(field).toHaveValue("Bravo\nPapa");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Text: Bravo Papa" })).toBeFocused();
});

test("marks keep their place at another width", async ({ page }) => {
  await open(page, { defaultMarks: [mark("a", "redact")], defaultTool: "select" });
  for (const width of [500, 300]) {
    await page.evaluate((width) => {
      (document.getElementById("place") as HTMLElement).style.width = `${width}px`;
    }, width);
    await expect.poll(async () => (await boxOf(page, image)).width).toBeCloseTo(width, 0);
    const [picture, bar] = [await boxOf(page, image), await boxOf(page, "[data-mark=a]")];
    const button = await boxOf(page, "[data-slot=image-markup-mark]");
    for (const box of [bar, button]) {
      expect(box.x - picture.x).toBeCloseTo(width / 10, 0);
      expect(box.y - picture.y).toBeCloseTo(width / 10, 0);
      expect(box.width).toBeCloseTo(width / 5, 0);
    }
  }
});

test("Tab goes from the tools to the drawing and through its marks", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari's Tab leaves out buttons unless one asks it to");
  await open(page, { defaultMarks: [mark("a", "box"), mark("b", "arrow", { x: 600 })] });
  await page.getByRole("button", { name: "Arrow", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Box", exact: true })).toBeFocused();
  // Past the colours and the three steps, which stay reachable while they are off.
  for (let stop = 0; stop < 5; stop += 1) await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Screenshot" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Box 1" })).toBeFocused();
  await page.keyboard.press("Tab");
  const arrow = page.getByRole("button", { name: "Arrow 1, points to the lower right" });
  await expect(arrow).toBeFocused();
  await page.keyboard.press("Shift+ArrowUp");
  await expect.poll(async () => (await state(page)).marks[1]).toMatchObject({ height: 90 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Screenshot" })).toBeFocused();
});

test("a second finger ends the drawing and enlarges the picture", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium can be given two fingers");
  await open(page, { defaultTool: "pen" });
  const { x, y, width } = await boxOf(page, image);
  const client = await page.context().newCDPSession(page);
  const touch = (type: string, ...points: [number, number][]) =>
    client.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints: points.map(([left, top], id) => ({ x: x + left, y: y + top, id })),
    });
  await touch("touchStart", [200, 120]);
  await touch("touchMove", [210, 120]);
  await touch("touchStart", [210, 120], [290, 120]);
  for (const by of [20, 40, 60]) await touch("touchMove", [210 - by, 120], [290 + by, 120]);
  await touch("touchEnd");
  await expect.poll(async () => (await boxOf(page, image)).width).toBeGreaterThan(width * 1.5);
  expect((await state(page)).marks).toEqual([]);

  // One finger draws again, at the right place of the larger picture.
  await touch("touchStart", [200, 100]);
  await touch("touchMove", [230, 110]);
  await touch("touchMove", [260, 100]);
  await touch("touchEnd");
  await expect.poll(async () => (await state(page)).marks.length).toBe(1);
  const box = await boxOf(page, "[data-slot=image-markup-mark]");
  expect(box.x).toBeCloseTo(x + 200, -1);
  expect(box.width).toBeCloseTo(60, -1);
});

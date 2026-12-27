import { expect, type Page, test } from "@playwright/test";
import type {
  ImageCropperActions,
  ImageCropperProps,
} from "../../src/components/ui/image-cropper.js";
import { fixture } from "../support.js";
import { needs } from "./engines.js";
import { fingersOn } from "./fingers.js";

const load = fixture("../items/image-cropper.fixture");

declare global {
  interface Window {
    paintQuarters: (width: number, height: number, type?: string) => Promise<Blob>;
    show: (props: ImageCropperProps, isInDialog?: boolean) => void;
    actions: { current: ImageCropperActions };
  }
}

interface State {
  crop: { x: number; y: number; width: number; height: number };
  zoom: number;
  status: string;
}
const state = async (page: Page): Promise<State> =>
  JSON.parse((await page.getByRole("status").filter({ hasText: "crop" }).textContent()) ?? "");

/** A photo of 1200 by 800. In 400px a square frame over it is 264px high, so 100 pixels take 33px. */
async function open(page: Page, props: Partial<ImageCropperProps> = {}, isInDialog = false) {
  await load(page);
  await page.evaluate(
    async ({ props, isInDialog }) =>
      window.show({ src: await window.paintQuarters(1200, 800), ...props }, isInDialog),
    { props, isInDialog },
  );
  await expect.poll(async () => (await state(page)).status).toBe("loaded");
}
const area = (page: Page) => page.getByRole("group", { name: "Part of the picture" });
const boxOf = async (page: Page, slot: string) => {
  const box = await page.locator(`[data-slot=image-cropper-${slot}]`).boundingBox();
  if (!box) throw new Error(`${slot} has no box`);
  return { ...box, midX: box.x + box.width / 2, midY: box.y + box.height / 2 };
};
async function drag(page: Page, from: [number, number], by: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0] + by[0], from[1] + by[1], { steps: 4 });
}

test("the picture follows the hand, and Escape puts it back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect((await state(page)).crop).toEqual({ x: 200, y: 0, width: 800, height: 800 });
  const { midX, midY, width } = await boxOf(page, "box");
  expect(width).toBeCloseTo(264, 0);
  const image = await boxOf(page, "image");

  await drag(page, [midX, midY], [-33, 0]);
  expect((await boxOf(page, "image")).x).toBeCloseTo(image.x - 33, 0);
  await expect.poll(async () => (await state(page)).crop.x).toBeCloseTo(300, -1);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await state(page)).crop.x).toBe(200);
  await page.mouse.up();
  expect((await state(page)).crop.x).toBe(200);

  // Far past its edge it stops, and lets go there.
  await drag(page, [midX, midY], [-120, 90]);
  await page.mouse.up();
  await expect
    .poll(async () => (await state(page)).crop)
    .toEqual({ x: 400, y: 0, width: 800, height: 800 });
});

test("a click brings a place to the middle, and the arrow keys go on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.actions.current.zoomTo(2));
  await expect.poll(async () => (await state(page)).crop.x).toBe(400);
  const { midX, midY } = await boxOf(page, "box");
  // At a zoom of 2, 66px are 100 pixels.
  await page.mouse.click(midX + 66, midY - 33);
  await expect
    .poll(async () => (await state(page)).crop)
    .toEqual({ x: expect.closeTo(500, -1), y: expect.closeTo(150, -1), width: 400, height: 400 });
  const { x } = (await state(page)).crop;
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await state(page)).crop.x).toBe(x + 8);
});

test("the wheel zooms towards the pointer with Ctrl, and scrolls the page without", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { x, midY, width } = await boxOf(page, "box");
  // A quarter along the frame lies the pixel 400.
  await page.mouse.move(x + width / 4, midY);
  await page.keyboard.down("Control");
  for (let turn = 0; turn < 3; turn += 1) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await state(page)).zoom).toBeCloseTo(Math.exp(0.75), 1);
  const { crop, zoom } = await state(page);
  expect(crop.x + crop.width / 4).toBeCloseTo(400, -1);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect((await state(page)).zoom).toBe(zoom);
});

test("the handles of a selection change its size, and a click outside moves it", {
  tag: "@engines",
}, async ({ page }) => {
  const crop = { x: 300, y: 200, width: 400, height: 400 };
  await open(page, { mode: "selection", defaultCrop: crop });
  const image = await boxOf(page, "image");
  const scale = image.width / 1200;
  const corner = page.locator("[data-handle=se]");
  const at = await corner.boundingBox();
  if (!at) throw new Error("The corner has no box");
  await drag(page, [at.x + 12, at.y + 12], [200 * scale, 100 * scale]);
  await page.mouse.up();
  await expect
    .poll(async () => (await state(page)).crop)
    .toEqual({ x: 300, y: 200, width: expect.closeTo(600, -1), height: expect.closeTo(500, -1) });
  const { width } = (await state(page)).crop;
  // The selection lies where the numbers say.
  const box = await boxOf(page, "box");
  expect(box.x - image.x).toBeCloseTo(300 * scale, 0);
  expect(box.width).toBeCloseTo(width * scale, 0);

  // Pulled far past the picture and let go there, it stays where the drag left it.
  const far = await corner.boundingBox();
  if (!far) throw new Error("The corner has no box");
  await drag(page, [far.x + 12, far.y + 12], [0, 400]);
  await page.mouse.up();
  await expect
    .poll(async () => (await state(page)).crop)
    .toMatchObject({ x: 300, y: 200, height: 600 });

  await page.mouse.click(image.x + image.width - 2, image.y + 2);
  await expect.poll(async () => (await state(page)).crop).toMatchObject({ x: 1200 - width, y: 0 });
});

test("a new width of the page changes nothing but the size on the screen", async ({ page }) => {
  await open(page, { defaultCrop: { x: 100, y: 50, width: 500, height: 500 } });
  const before = await state(page);
  await page.evaluate(() => {
    (document.getElementById("place") as HTMLElement).style.width = "240px";
  });
  await expect.poll(async () => (await boxOf(page, "area")).width).toBe(240);
  const [box, image] = [await boxOf(page, "box"), await boxOf(page, "image")];
  const scale = image.width / 1200;
  expect(box.width / scale).toBeCloseTo(500, -1);
  expect((box.x - image.x) / scale).toBeCloseTo(100, -1);
  expect(await state(page)).toEqual(before);
});

test("in a dialog that opens it is in its place from the first moment", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, {}, true);
  // While the dialog grows, and once it has.
  for (const wait of [0, 500]) {
    await page.waitForTimeout(wait);
    const [around, box, image] = await page.evaluate(() =>
      ["area", "box", "image"].map((slot) => {
        const box = document
          .querySelector(`[data-slot=image-cropper-${slot}]`)
          ?.getBoundingClientRect() as DOMRect;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      }),
    );
    expect(box).toEqual({
      x: expect.closeTo(around?.x ?? 0, 0),
      y: expect.closeTo(around?.y ?? 0, 0),
    });
    expect(image).toEqual({
      x: expect.closeTo(around?.x ?? 0, 0),
      y: expect.closeTo(around?.y ?? 0, 0),
    });
  }
  // Escape ends a drag, and not the dialog around it.
  const { midX, midY } = await boxOf(page, "box");
  await drag(page, [midX, midY], [-40, 0]);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect((await state(page)).crop.x).toBe(200);
});

test("the file has the pixels under the frame, of a photo taken on its side too", {
  tag: "@engines",
}, async ({ page }) => {
  await load(page);
  await page.evaluate(async () => {
    const flat = await window.paintQuarters(80, 40, "image/jpeg");
    // An EXIF block that says "turn me a quarter clockwise", put in behind the file's first two bytes.
    const exif = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1];
    exif.push(1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0);
    const parts = [flat.slice(0, 2), new Uint8Array(exif), flat.slice(2)];
    window.show({ src: new File(parts, "on its side.jpeg", { type: "image/jpeg" }) });
  });
  await expect
    .poll(async () => (await state(page)).crop)
    .toEqual({ x: 0, y: 20, width: 40, height: 40 });

  const colors = () =>
    page.evaluate(async () => {
      const file = await window.actions.current.getFile({ type: "image/png" });
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width: bitmap.width, height: bitmap.height });
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      context.drawImage(bitmap, 0, 0);
      const corners = [
        [8, 8],
        [bitmap.width - 8, 8],
        [8, bitmap.height - 8],
        [bitmap.width - 8, bitmap.height - 8],
      ] as const;
      return {
        name: file.name,
        size: [bitmap.width, bitmap.height],
        // Each channel full or empty: a JPEG doesn't keep a colour to the last digit.
        at: corners.map(([x, y]) =>
          [...context.getImageData(x, y, 1, 1).data.slice(0, 3)]
            .map((c) => (c > 128 ? 1 : 0))
            .join(""),
        ),
      };
    });
  const [red, lime, blue, yellow] = ["100", "010", "001", "110"];
  // Turned to the right, the left side of the file is on top: blue left of red.
  expect(await colors()).toEqual({
    name: "on its side.png",
    size: [40, 40],
    at: [blue, red, yellow, lime],
  });
  // Mirrored, and turned a quarter more, it is still what is seen.
  await page.evaluate(() => window.actions.current.mirror());
  expect((await colors()).at).toEqual([red, blue, lime, yellow]);
  await page.evaluate(() => window.actions.current.rotateTo(90));
  await expect.poll(async () => (await state(page)).crop).toMatchObject({ x: 20, y: 0 });
  expect((await colors()).at).toEqual([lime, red, yellow, blue]);
});

for (const lifted of ["first", "second"]) {
  test(`two fingers zoom, and when the ${lifted} is lifted, the other moves on`, async ({
    browser,
    browserName,
  }) => {
    if (lifted === "second") needs("the second finger lifted first", browserName);
    const page = await browser.newPage({ hasTouch: true });
    await open(page);
    const touch = await fingersOn(page);
    const { midX: x, midY: y } = await boxOf(page, "box");
    const left = (by: number) => ({ x: x - by, y, id: 0 });
    const right = (by: number) => ({ x: x + by, y, id: 1 });
    await touch("touchStart", [left(40)]);
    await touch("touchStart", [left(40), right(40)]);
    for (let by = 50; by <= 80; by += 10) await touch("touchMove", [left(by), right(by)]);
    await expect.poll(async () => (await state(page)).zoom).toBeCloseTo(2, 1);
    // The middle between the fingers stayed where it was.
    const { crop } = await state(page);
    expect(crop.x + crop.width / 2).toBeCloseTo(600, -1);
    const [gone, stays] = lifted === "first" ? [left, right] : [right, left];
    await touch("touchEnd", [gone(80)]);
    for (let by = 70; by >= 14; by -= 14) await touch("touchMove", [stays(by)]);
    await touch("touchEnd", []);
    // The picture goes along with it.
    const moved = async () => ((await state(page)).crop.x - crop.x) * (lifted === "first" ? 1 : -1);
    await expect.poll(moved).toBeGreaterThan(50);
    expect((await state(page)).zoom).toBeCloseTo(2, 1);
    expect(await page.evaluate(() => [scrollY, visualViewport?.scale])).toEqual([0, 1]);
    await page.close();
  });
}

test("the area is named, and Tab goes from one way to the other", async ({ page }) => {
  await open(page);
  await expect(area(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider", { name: "Left and right" })).toBeFocused();
  await expect(page.locator("[data-slot=image-cropper-box]")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider", { name: "Up and down" })).toBeFocused();
});

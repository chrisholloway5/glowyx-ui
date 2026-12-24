import { expect, type Page, test } from "@playwright/test";
import type { Signature, SignaturePadHandle } from "glowyx-ui";
import { fixture } from "../support.js";

declare global {
  interface Window {
    pad: { current: SignaturePadHandle };
    given: (Signature | null)[];
  }
}

const open = fixture("../items/signature-pad.fixture");
const paper = (page: Page) => page.locator("svg[role=img]");
const value = (page: Page) => page.evaluate(() => window.given.at(-1) ?? null);

/** Signs with the mouse, from corner to corner of a part of the pad. */
async function sign(page: Page, from = 0.2, to = 0.8) {
  const box = await paper(page).boundingBox();
  if (!box) throw new Error("There is no pad.");
  const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
  await page.mouse.move(...at(from, 0.7));
  await page.mouse.down();
  await page.mouse.move(...at((from + to) / 2, 0.3), { steps: 8 });
  await page.mouse.move(...at(to, 0.7), { steps: 8 });
  await page.mouse.up();
}

/** What is painted in a picture: its size, and the box and the mean colour of what isn't clear. */
const painted = (page: Page, address: string) =>
  page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    let [left, top, right, bottom, light, count] = [width, height, 0, 0, 0, 0];
    for (let i = 0; i < width * height; i++) {
      if ((data[i * 4 + 3] as number) < 200) continue;
      const [x, y] = [i % width, Math.floor(i / width)];
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      light += data[i * 4] as number;
      count++;
    }
    const gaps = [left, top, width - right, height - bottom];
    return { width, height, gap: Math.max(...gaps), light: light / count, count };
  }, address);
const addressOf = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

test("ink stays under the pen, and the picture is dark and cut to it in dark mode", async ({
  page,
}) => {
  await open(page, { dark: true });
  await sign(page);
  const pad = await paper(page).boundingBox();
  const ink = await paper(page).locator("path").first().boundingBox();
  expect(Math.abs((ink?.x ?? 0) - ((pad?.x ?? 0) + 0.2 * (pad?.width ?? 0)))).toBeLessThan(3);
  expect(Math.abs((ink?.y ?? 0) - ((pad?.y ?? 0) + 0.3 * (pad?.height ?? 0)))).toBeLessThan(3);

  const picture = await painted(page, addressOf((await value(page))?.svg ?? ""));
  expect(picture.width).toBeLessThan(0.65 * (pad?.width ?? 0));
  expect(picture.gap).toBeLessThan(10);
  expect(picture.light).toBeLessThan(60);
});

test("ink is all there after the phone was turned, and back at its size after that", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await open(page);
  await sign(page, 0.1, 0.95);
  const before = await paper(page).locator("path").first().boundingBox();
  const { svg } = (await value(page)) as Signature;
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(async () => {
    const pad = await paper(page).boundingBox();
    const ink = await paper(page).locator("path").first().boundingBox();
    expect((ink?.x ?? 0) + (ink?.width ?? 0)).toBeLessThanOrEqual(
      (pad?.x ?? 0) + (pad?.width ?? 0) + 3,
    );
    expect(ink?.width).toBeGreaterThan(200);
  }).toPass();
  expect(await value(page)).toEqual({ type: "draw", svg });
  await page.setViewportSize({ width: 800, height: 400 });
  await expect
    .poll(async () => (await paper(page).locator("path").first().boundingBox())?.width)
    .toBeCloseTo(before?.width ?? 0, 0);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("the page stands still while one signs, and scrolls beside the pad", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test swipe.");
    await open(page);
    const client = await page.context().newCDPSession(page);
    const swipe = async (x: number, y: number) => {
      const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: at === undefined ? [] : [{ x, y: at }],
        });
      await send("touchStart", y);
      for (let i = 1; i <= 8; i++) await send("touchMove", y - i * 12);
      await send("touchEnd");
    };
    const box = await paper(page).boundingBox();
    if (!box) throw new Error("There is no pad.");
    await swipe(box.x + 100, box.y + box.height - 20);
    await expect.poll(async () => (await value(page))?.type).toBe("draw");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await swipe(box.x + 100, box.y + box.height + 250);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20);
  });
});

test("a typed name becomes a picture without text, and a long one gets smaller", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("radio", { name: "Type" }).click();
  const input = page.getByRole("textbox");
  const size = () => input.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  await input.fill("Ada");
  const large = await size();
  const typed = (await value(page)) as Signature;
  expect(typed.name).toBe("Ada");
  expect(typed.svg).not.toContain("<text");
  const picture = await painted(page, addressOf(typed.svg));
  expect(picture.count).toBeGreaterThan(50);
  expect(picture.gap).toBeLessThan(10);
  expect(picture.light).toBeLessThan(60);

  await page.setViewportSize({ width: 360, height: 600 });
  await input.fill("Ada Hillgrove-Montgomery");
  await expect.poll(size).toBeLessThan(large);
  expect(await size()).toBeGreaterThanOrEqual(16);
});

test("a photo loses its paper, and one without ink is refused", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Upload" }).click();
  /** Paper in uneven light, with a stroke of blue ink on it or without. */
  const photo = async (inked: boolean) => {
    const address = await page.evaluate((withInk) => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 600, height: 300 });
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      const light = context.createLinearGradient(0, 0, 600, 300);
      light.addColorStop(0, "#fffef8");
      light.addColorStop(1, "#9c9a94");
      context.fillStyle = light;
      context.fillRect(0, 0, 600, 300);
      if (withInk) {
        context.strokeStyle = "#20306a";
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(150, 200);
        context.bezierCurveTo(220, 20, 300, 280, 450, 120);
        context.stroke();
      }
      return canvas.toDataURL("image/png");
    }, inked);
    return {
      name: "photo.png",
      mimeType: "image/png",
      buffer: Buffer.from(address.split(",")[1] ?? "", "base64"),
    };
  };
  const file = page.locator("input[type=file]");
  await file.setInputFiles(await photo(false));
  await expect(page.getByRole("alert")).toContainText("no signature");
  await file.setInputFiles(await photo(true));
  await expect(page.getByRole("img", { name: "Signature, signed" })).toBeVisible();
  const signature = (await value(page)) as Signature;
  expect(signature.type).toBe("upload");
  const picture = await painted(page, addressOf(signature.svg));
  // Three hundred of six hundred pixels, shrunk to four hundred: the paper is gone on all sides.
  expect(picture.width).toBeGreaterThan(190);
  expect(picture.width).toBeLessThan(230);
  expect(picture.light).toBeLessThan(60);
});

test("gives a file of any width, on nothing or on a colour", async ({ page }) => {
  await open(page);
  await sign(page);
  const files = await page.evaluate(async () => {
    const read = (blob: Blob | null) =>
      new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob as Blob);
      });
    const { toBlob } = window.pad.current;
    return {
      png: await read(await toBlob("image/png", { width: 1200 })),
      jpeg: await read(await toBlob("image/jpeg")),
    };
  });
  expect(files.png).toMatch(/^data:image\/png/);
  const png = await painted(page, files.png);
  expect(png.width).toBe(1200);
  expect(png.light).toBeLessThan(60);
  expect(files.jpeg).toMatch(/^data:image\/jpeg/);
  // White paper, and not the black that clear pixels become.
  expect((await painted(page, files.jpeg)).light).toBeGreaterThan(200);
});

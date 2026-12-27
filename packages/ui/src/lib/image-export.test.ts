import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adjustMatrix, exportImage, ImageExportError, loadBitmap } from "./image-export.js";

/** A canvas that only notes what is done to it: the pixels are proven in the browser. */
let canvases: { width: number; height: number }[];
let fills: string[];
let writable: string[];
let tainted: boolean;
let bitmap: { width: number; height: number; close: () => void };

beforeEach(() => {
  canvases = [];
  fills = [];
  writable = ["image/png", "image/jpeg", "image/webp"];
  tainted = false;
  bitmap = { width: 400, height: 300, close: vi.fn() };
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => bitmap),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    // Or a loop without an end would hang the whole run.
    if (canvases.length > 99) throw new Error("It never stops drawing");
    canvases.push({ width: this.width, height: this.height });
    const context = { fillStyle: "", fillRect: () => fills.push(context.fillStyle) };
    for (const name of ["scale", "translate", "transform", "drawImage", "resetTransform"]) {
      Object.assign(context, { [name]: () => {} });
    }
    return context as unknown as RenderingContext;
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done, type = "") => {
    if (tainted) throw new DOMException("Tainted", "SecurityError");
    done(new Blob(["x"], { type: writable.includes(type) ? type : "image/png" }));
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const photo = new Blob(["x"], { type: "image/jpeg" });
const drawing = new Blob(["x"], { type: "image/png" });
const last = () => canvases.at(-1);

describe("exportImage", () => {
  it("writes WebP at the picture's size, and frees the bitmap", async () => {
    expect((await exportImage(photo)).type).toBe("image/webp");
    expect(last()).toEqual({ width: 400, height: 300 });
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it("lets one side follow the other", async () => {
    await exportImage(photo, { width: 200 });
    expect(last()).toEqual({ width: 200, height: 150 });
    await exportImage(photo, { height: 30, crop: { x: 0, y: 0, width: 100, height: 100 } });
    expect(last()).toEqual({ width: 30, height: 30 });
  });

  it("takes a number that isn't one for none", async () => {
    const none = [Number.NaN, 0, -5, Number.POSITIVE_INFINITY];
    for (const width of none) {
      await exportImage(photo, { width });
      expect(last()).toEqual({ width: 400, height: 300 });
      await exportImage(photo, { width, height: 30 });
      expect(last()).toEqual({ width: 40, height: 30 });
    }
    await exportImage(photo, { rotation: Number.NaN, maxPixels: Number.NaN });
    expect(last()).toEqual({ width: 400, height: 300 });
  });

  it("pulls a crop into the picture", async () => {
    await exportImage(photo, { crop: { x: 350, y: -20, width: 100.4, height: 900 } });
    expect(last()).toEqual({ width: 100, height: 300 });
    await exportImage(photo, { rotation: 90 });
    expect(last()).toEqual({ width: 300, height: 400 });
  });

  it("has no side longer than maxSide, and isn't made larger for it", async () => {
    await exportImage(photo, { maxSide: 200 });
    expect(last()).toEqual({ width: 200, height: 150 });
    await exportImage(photo, { rotation: 90, maxSide: 200 });
    expect(last()).toEqual({ width: 150, height: 200 });
    // 400 times 201 / 400 is a hair less than 201.
    await exportImage(photo, { maxSide: 201 });
    expect(last()).toEqual({ width: 201, height: 150 });
    await exportImage(photo, { maxSide: 5000 });
    expect(last()).toEqual({ width: 400, height: 300 });
  });

  it("never has more than maxPixels, and never a canvas that an iPhone leaves empty", async () => {
    await exportImage(photo, { maxPixels: 5000 });
    const { width = 0, height = 0 } = last() ?? {};
    expect(width * height).toBeLessThanOrEqual(5000);
    expect(width / height).toBeCloseTo(4 / 3, 1);

    canvases = [];
    bitmap = { ...bitmap, width: 12_000, height: 9000 };
    await exportImage(photo);
    for (const canvas of canvases) {
      expect(canvas.width * canvas.height).toBeLessThanOrEqual(16_010_000);
    }
    expect((last()?.width ?? 0) * (last()?.height ?? 0)).toBeLessThanOrEqual(16_000_000);
  });

  it("shrinks in halves", async () => {
    await exportImage(photo, { width: 40 });
    expect(canvases.map(({ width }) => width)).toEqual([400, 200, 100, 50, 40]);
  });

  it("is white behind a JPEG, or as told", async () => {
    await exportImage(drawing);
    expect(fills).toEqual([]);
    await exportImage(drawing, { type: "image/jpeg" });
    await exportImage(drawing, { type: "image/jpeg", background: "navy" });
    expect(fills).toEqual(["#fff", "navy"]);
  });

  it("falls back to PNG, and to JPEG for a photo, where WebP can't be written", async () => {
    writable = ["image/png", "image/jpeg"];
    expect((await exportImage(drawing)).type).toBe("image/png");
    expect(fills).toEqual([]);
    expect((await exportImage(photo)).type).toBe("image/jpeg");
    expect(fills).toEqual(["#fff"]);
  });

  it("says why it can't", async () => {
    const reasonOf = (work: Promise<unknown>) =>
      work.then(
        () => "none",
        (error) => (error instanceof ImageExportError ? error.reason : error),
      );
    expect(await reasonOf(exportImage(new Blob()))).toBe("empty");
    const crop = { x: 0, y: 0, width: 0, height: 10 };
    expect(await reasonOf(exportImage(photo, { crop }))).toBe("empty");
    tainted = true;
    expect(await reasonOf(exportImage(photo))).toBe("cross-origin");
    expect(bitmap.close).toHaveBeenCalledTimes(2);
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(await reasonOf(exportImage(photo))).toBe("too-large");
  });
});

describe("loadBitmap", () => {
  it("turns a photo the way its camera was held", async () => {
    await loadBitmap(photo);
    expect(createImageBitmap).toHaveBeenCalledWith(photo, { imageOrientation: "from-image" });
  });
});

describe("adjustMatrix", () => {
  const identity = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  const colour = (matrix: readonly number[], rgb: number[]) =>
    [0, 1, 2].map((row) =>
      rgb.reduce(
        (sum, value, i) => sum + value * (matrix[row * 5 + i] ?? 0),
        matrix[row * 5 + 4] ?? 0,
      ),
    );

  it("changes nothing at rest", () => {
    expect(adjustMatrix({})).toEqual(identity);
    expect(adjustMatrix({ brightness: 0, contrast: Number.NaN, fade: -0 })).toEqual(identity);
  });

  it("holds each value to its range", () => {
    expect(adjustMatrix({ warmth: 900 })).toEqual(adjustMatrix({ warmth: 100 }));
  });

  it("is black and white at no saturation, also with warmth", () => {
    const [r = 0, g, b] = colour(adjustMatrix({ saturation: -100, warmth: 60 }), [0.2, 0.5, 0.9]);
    expect(g).toBeCloseTo(r, 5);
    expect(b).toBeCloseTo(r, 5);
  });

  it("does what each word says", () => {
    const grey = [0.5, 0.5, 0.5];
    expect(colour(adjustMatrix({ brightness: 50 }), grey)[0]).toBeGreaterThan(0.6);
    expect(colour(adjustMatrix({ contrast: 80 }), grey)[0]).toBeCloseTo(0.5, 5);
    expect(colour(adjustMatrix({ contrast: 80 }), [0.7, 0.3, 0.5])[0]).toBeGreaterThan(0.8);
    const [red = 0, , blue = 0] = colour(adjustMatrix({ warmth: 50 }), grey);
    expect(red).toBeGreaterThan(blue);
    expect(colour(adjustMatrix({ fade: 50 }), [0, 0, 0])[0]).toBeCloseTo(0.1, 5);
  });
});

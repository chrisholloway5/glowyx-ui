import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startLine } from "./signature-ink.js";
import { drawnPicture, pictureToBlob, svgAddress, writtenPicture } from "./signature-picture.js";

const strokeAt = (x: number, y: number) => {
  const line = startLine(2.5);
  line.add({ x, y, time: 0 });
  line.add({ x: x + 60, y: y + 20, time: 50 });
  return [line.points];
};
/** jsdom's Blob has no `text` of its own. */
const textOf = (file: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(file);
  });
const parse = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml");

// The canvas is the browser's: signature-pad.spec.ts looks at what it paints.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => vi.restoreAllMocks());

describe("a drawn picture", () => {
  it("is cut to the ink, with a small margin", () => {
    const svg = parse(drawnPicture([strokeAt(200, -40)], "currentColor") ?? "").documentElement;
    const [x, y, width, height] = (svg.getAttribute("viewBox") ?? "").split(" ").map(Number);
    expect(x).toBeGreaterThan(190);
    expect(y).toBeGreaterThan(-50);
    expect(width).toBeLessThan(80);
    expect(height).toBeLessThan(40);
    expect(svg.getAttribute("width")).toBe(String(width));
  });

  it("is dark whatever the screen's colours are, or in the pen's own", () => {
    expect(drawnPicture([strokeAt(0, 0)], "currentColor")).toContain('fill="#18181b"');
    expect(drawnPicture([strokeAt(0, 0)], "#1d4ed8")).toContain('fill="#1d4ed8"');
    expect(drawnPicture([], "currentColor")).toBeNull();
  });
});

it("writes a name so that nothing in it is markup", () => {
  const svg = writtenPicture('<Ada> & "Co"', '"Dancing Script", cursive', '"><script>');
  const document = parse(svg);
  expect(document.querySelector("parsererror, script")).toBeNull();
  expect(document.documentElement.textContent).toBe('<Ada> & "Co"');
});

it("gives an address that can stand in CSS and be read back", () => {
  const svg = drawnPicture([strokeAt(0, 0)], "rgb(1 2 3)") ?? "";
  const address = svgAddress(svg);
  expect(address).not.toMatch(/[()'"\s]/);
  expect(decodeURIComponent(address.slice(address.indexOf(",") + 1))).toBe(svg);
});

it("makes a file of another size without touching the drawing", async () => {
  const svg = drawnPicture([strokeAt(0, 0)], "currentColor") ?? "";
  const file = await pictureToBlob(svg, "image/svg+xml", { width: 700 });
  expect(file.type).toBe("image/svg+xml");
  const larger = parse(await textOf(file)).documentElement;
  expect(larger.getAttribute("width")).toBe("700");
  expect(larger.getAttribute("viewBox")).toBe(parse(svg).documentElement.getAttribute("viewBox"));
});

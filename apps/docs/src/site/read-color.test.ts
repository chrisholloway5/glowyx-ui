// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pixels: Record<string, number[]> = {
  "#2351de": [0x23, 0x51, 0xde, 255],
  "rgb(0, 128, 128)": [0, 128, 128, 255],
  "rgba(0, 0, 0, 0)": [0, 0, 0, 0],
};
let shift = 0;
const painted = vi.fn();
let color: typeof import("./read-color");

beforeEach(async () => {
  shift = 0;
  painted.mockClear();
  // jsdom has neither. Like a browser, this one accepts a bracket that isn't closed.
  vi.stubGlobal("CSS", {
    supports: (_: string, value: string) =>
      /^(?:teal|clear|currentcolor|transparent|inherit|#[\da-f]{3,6}|oklch\(.*|var\(.*\))$/i.test(
        value,
      ),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => {
    const context = {
      fillStyle: "",
      fillRect: () => painted(),
      getImageData: () => ({
        data: (pixels[context.fillStyle] ?? [0, 0, 0, 0]).map((part, i) =>
          i < 3 ? part + shift : part,
        ),
      }),
    };
    return context;
  }) as never);
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    (element) =>
      ({
        color:
          (element as HTMLElement).style.color === "teal" ? "rgb(0, 128, 128)" : "rgba(0, 0, 0, 0)",
      }) as CSSStyleDeclaration,
  );
  // It remembers what this browser's canvas does.
  vi.resetModules();
  color = await import("./read-color");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("isColor", () => {
  it("takes what CSS takes, and var()", () => {
    for (const text of ["teal", " #2351de ", "oklch(0.7 0.2 30)", "var(--primary)"])
      expect(color.isColor(text), text).toBe(true);
  });
  it("refuses half a colour and a colour that isn't one of its own", () => {
    for (const text of ["", "te", "oklch(0.7 0.2", "currentColor", "transparent", "inherit"])
      expect(color.isColor(text), text).toBe(false);
  });
});

describe("readHex", () => {
  it("works a hex out from its digits, without painting", () => {
    expect(["#2351DE", "2351de", "#25d", "25d"].map(color.readHex)).toEqual([
      "#2351de",
      "#2351de",
      "#2255dd",
      "#2255dd",
    ]);
    expect(painted).not.toHaveBeenCalled();
  });
  it("has the browser paint a name", () => {
    expect(color.readHex("teal")).toBe("#008080");
  });
  it("gives nothing for var(), for what is transparent and for what is no colour", () => {
    expect(["var(--x)", "clear", "te"].map(color.readHex)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

it("notices a browser that gives back other pixels", () => {
  shift = 9;
  expect(color.canvasTells()).toBe(false);
  expect(color.paintedHex("teal")).toBeUndefined();
  expect(color.readHex("#2351de")).toBe("#2351de");
});

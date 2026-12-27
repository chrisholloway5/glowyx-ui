import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type BarcodeFormat, encodeBarcode } from "../../lib/barcode-encode.js";
import { type Color, contrastRatio, convertColor, parseColor } from "../../lib/color-math.js";
import { Barcode } from "./barcode.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const drawing = () => document.querySelector("svg") as SVGSVGElement;

/** The bars that a path draws, at a height: dark from left to right, one sign for a module. */
function drawnAt(y: number, width: number): string {
  const row = Array.from({ length: width }, () => "0");
  const path = drawing().querySelector("path")?.getAttribute("d") ?? "";
  for (const [, x, top, wide, high] of path.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)) {
    if (y < Number(top) || y >= Number(top) + Number(high)) continue;
    row.fill("1", Number(x), Number(x) + Number(wide));
  }
  return row.join("");
}

describe("Barcode", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("is one picture, with its name and the value digit by digit", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Barcode
        ref={ref}
        value="400638133393"
        format="ean-13"
        label="Product code"
        className="mt-4"
        id="product"
      />,
    );
    const picture = screen.getByRole("img", { name: "Product code, 4 0 0 6 3 8 1 3 3 3 9 3 1" });
    expect(picture).toBe(ref.current);
    expect(picture).toHaveAttribute("id", "product");
    expect(picture).toHaveClass("mt-4");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(slot("barcode-value")).toHaveTextContent(/^4006381333931$/);
  });

  it.each<[BarcodeFormat, string]>([
    ["ean-13", "4006381333931"],
    ["ean-8", "73513537"],
    ["upc-a", "036000291452"],
    ["itf-14", "15400141288763"],
    ["code-39", "SHELF A-12"],
    ["code-128", "PKG-00421987"],
  ])("draws the bars of %s, each as wide as moduleWidth says", (format, value) => {
    const { bars, quiet } = encodeBarcode(value, format);
    const { rerender } = render(<Barcode value={value} format={format} label="Code" />);
    const units = bars.length + quiet[0] + quiet[1];
    expect(drawnAt(30, bars.length)).toBe(bars);
    expect(drawing()).toHaveStyle({ width: `${units * 2}px` });
    expect(drawing().getAttribute("viewBox")).toMatch(new RegExp(`^-${quiet[0]} 0 ${units} `));
    expect(drawing()).toHaveAttribute("shape-rendering", "crispEdges");
    rerender(<Barcode value={value} format={format} label="Code" moduleWidth={3} />);
    expect(drawing()).toHaveStyle({ width: `${units * 3}px` });
    rerender(<Barcode value={value} format={format} label="Code" quietZone={false} />);
    expect(drawnAt(30, bars.length)).toBe(bars);
  });

  it("draws with a height that is no number, too", () => {
    render(<Barcode value="73513537" format="ean-8" label="Code" height={Number.NaN} />);
    expect(drawing()).toHaveStyle({ height: "11px" });
  });

  it("can stand in a sentence or a button", () => {
    render(<Barcode value="A-1" label="Code" render={<span />} />);
    expect(slot("barcode")?.matches("span")).toBe(true);
    expect(slot("barcode")?.querySelector("div, p")).toBeNull();
  });

  it("keeps the thinnest bar on whole pixels", () => {
    const { rerender } = render(<Barcode value="73513537" format="ean-8" label="Code" />);
    for (const [asked, given] of [
      [1.4, 1],
      [2.5, 3],
      [0.2, 1],
      [0, 1],
      [-3, 1],
      [Number.NaN, 1],
    ] as const) {
      rerender(<Barcode value="73513537" format="ean-8" label="Code" moduleWidth={asked} />);
      expect(drawing()).toHaveStyle({ width: `${81 * given}px` });
    }
  });

  it("has longer bars where no digits stand, on the side of the digits", () => {
    const { bars } = encodeBarcode("4006381333931", "ean-13");
    const guards = `101${"0".repeat(42)}01010${"0".repeat(42)}101`;
    const { rerender } = render(
      <Barcode value="4006381333931" format="ean-13" label="Code" height={50} />,
    );
    expect(drawing()).toHaveStyle({ height: "60px" });
    expect(drawnAt(49, 95)).toBe(bars);
    expect(drawnAt(50, 95)).toBe(guards);
    expect(drawing().nextElementSibling).toBe(slot("barcode-value"));
    rerender(
      <Barcode
        value="4006381333931"
        format="ean-13"
        label="Code"
        height={50}
        valuePosition="above"
      />,
    );
    expect(drawnAt(9, 95)).toBe(guards);
    expect(drawnAt(10, 95)).toBe(bars);
    expect(drawing().previousElementSibling).toBe(slot("barcode-value"));
    rerender(
      <Barcode value="4006381333931" format="ean-13" label="Code" height={50} showValue={false} />,
    );
    expect(drawing()).toHaveStyle({ height: "50px" });
    expect(slot("barcode-value")).toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName(/, 4 0 0 6/);
  });

  it("puts the digits of a number in their usual groups", () => {
    const groups = () => [...(slot("barcode-value")?.children ?? [])].map((one) => one.textContent);
    const { rerender } = render(<Barcode value="4006381333931" format="ean-13" label="Code" />);
    expect(groups()).toEqual(["4", "006381", "333931"]);
    rerender(<Barcode value="73513537" format="ean-8" label="Code" />);
    expect(groups()).toEqual(["7351", "3537"]);
    rerender(<Barcode value="036000291452" format="upc-a" label="Code" />);
    expect(groups()).toEqual(["0", "36000", "29145", "2"]);
    rerender(<Barcode value="15400141288763" format="itf-14" label="Code" />);
    expect(groups()).toEqual(["1", "54", "00141", "28876", "3"]);
    rerender(<Barcode value="15400141288763" label="Code" />);
    expect(groups()).toEqual([]);
    expect(slot("barcode-value")).toHaveTextContent("15400141288763");
  });

  it("closes an ITF-14 above and below, so that a slanted scan reads all of it or nothing", () => {
    render(<Barcode value="15400141288763" format="itf-14" label="Code" height={40} />);
    for (const y of [0, 3, 36, 39]) expect(drawnAt(y, 135)).toBe("1".repeat(135));
    for (const y of [4, 35]) expect(drawnAt(y, 135)).toContain("0");
  });

  it("turns to the right, with the value beside it", () => {
    render(<Barcode value="4006381333931" format="ean-13" label="Code" rotate={90} />);
    expect(drawing()).toHaveStyle({ width: "74px", height: "226px" });
    expect(drawing()).toHaveAttribute("viewBox", "-74 -11 74 113");
    expect(drawing().querySelector("path")).toHaveAttribute("transform", "rotate(90)");
    expect(slot("barcode-code")).toHaveClass("[writing-mode:vertical-rl]");
  });

  it("stands on a white plate in dark mode too, or on none", () => {
    const { rerender } = render(<Barcode value="A-1" label="Code" />);
    expect(slot("barcode")).toHaveClass("light", "bg-white", "text-black");
    rerender(<Barcode value="A-1" label="Code" surface="none" />);
    expect(slot("barcode")).toHaveClass("light", "text-black");
    expect(slot("barcode")).not.toHaveClass("bg-white");
    expect(slot("barcode")).toHaveClass("forced-colors:bg-white");
  });

  it("darkens every primary colour to 7:1 on white", () => {
    const white = parseColor("#fff") as Color;
    for (let h = 0; h < 360; h += 15) {
      for (const c of [0, 0.08, 0.16, 0.25, 0.37]) {
        const { r, g, b } = convertColor({ space: "oklch", l: 0.4, c, h, alpha: 1 }, "rgb");
        const clip = (channel: number) => Math.min(255, Math.max(0, channel));
        const ink = { space: "rgb", r: clip(r), g: clip(g), b: clip(b), alpha: 1 } as const;
        expect(contrastRatio(ink, white)).toBeGreaterThanOrEqual(7);
      }
    }
  });

  it("shows a message in place of a code that would scan as something else", () => {
    const { rerender } = render(
      <Barcode value="4006381333932" format="ean-13" label="Code" className="mt-4" />,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("path[transform], [data-slot=barcode-bars]")).toBeNull();
    expect(slot("barcode-error")).toHaveTextContent(
      "A digit of 4006381333932 is wrong: if all others are right, the last one is 1.",
    );
    expect(slot("barcode")).toHaveClass("mt-4");
    rerender(<Barcode value="" format="ean-13" label="Code" errorLabel="Noch keine Nummer" />);
    expect(slot("barcode")).toHaveTextContent(/^Noch keine Nummer$/);
    rerender(<Barcode value="4006381333931" format="ean-13" label="Code" />);
    expect(screen.getByRole("img")).toBeInTheDocument();
  });

  it("shows what people typed as text, never as HTML", () => {
    const value = "<img src=x onerror=alert(1)>";
    render(<Barcode value={value} label="Code" />);
    expect(slot("barcode-value")).toHaveTextContent(value);
    expect(document.querySelector("img")).toBeNull();
  });

  it("needs no script on a server", () => {
    const html = renderToStaticMarkup(<Barcode value="PKG-00421987" label="Parcel" />);
    expect(html).toContain("<svg");
    expect(html).toContain(">PKG-00421987</span>");
    expect(html).not.toMatch(/<script|tabindex|<button/);
  });

  it("says in development that its box is too narrow, once, and not in production", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(330);
    const room = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(0);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const parcel = <Barcode value="00340434161094042557" label="Parcel" />;
    // In a tab that isn't open it has no room, and no warning.
    render(parcel).unmount();
    await Promise.resolve();
    room.mockReturnValue(280);
    vi.stubEnv("NODE_ENV", "production");
    render(parcel).unmount();
    await Promise.resolve();
    expect(warn).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    render(
      <>
        {parcel}
        {parcel}
      </>,
    );
    await Promise.resolve();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/a Barcode is 330px wide and its box has 280px/);
  });
});

import { describe, expect, it } from "vitest";
import type { Rect } from "./page/read.ts";
import { Look } from "./paints.ts";
import { type Drawn, dyeOf, lengthsOf, SmallPage, smallPalette } from "./small-page.ts";

const box: Rect = [0, 0, 100, 40];
function lookOf(drawn: Drawn) {
  const page = new SmallPage();
  const root = page.box(box, drawn);
  const palette = smallPalette();
  const odd: string[] = [];
  const look = new Look(page.reading(root), palette, root.key);
  return { look, palette, odd, hear: (what: string) => void odd.push(what) };
}
const blue = { "background-color": "rgb(0, 0, 255)" };
const pale = { "background-color": "rgb(153, 153, 255)" };

describe("a fill", () => {
  it("is the variable whose dye shows and whose value is there", () => {
    const { look, hear } = lookOf({
      look: blue,
      night: pale,
      dyed: [{ colours: { "background-color": dyeOf("primary") } }],
    });
    expect(look.fills(box, hear)).toEqual([
      { kind: "solid", color: [0, 0, 1, 1], variable: "primary" },
    ]);
  });

  it("keeps clear of a border that shows what is behind", () => {
    const line = (colour: string) => ({
      "border-top-width": "4px",
      "border-top-style": "solid",
      "border-top-color": colour,
    });
    const clip = { ...blue, "background-clip": "padding-box" };
    const open = lookOf({ look: { ...clip, ...line("rgba(0, 0, 0, 0)") } });
    expect(open.look.ground(box, open.hear)).toMatchObject({ fills: [], patches: [{}] });
    const shut = lookOf({ look: { ...clip, ...line("rgb(0, 0, 0)") } });
    expect(shut.look.ground(box, shut.hear)).toMatchObject({ patches: [] });
  });

  it("keeps to the room of the content where the sheet says so", () => {
    const look = {
      ...{ ...blue, "background-clip": "content-box" },
      ...{ "padding-top": "3px", "padding-left": "3px" },
    };
    const { look: read, hear } = lookOf({ look });
    expect(read.ground(box, hear)).toMatchObject({
      fills: [],
      patches: [{ part: [3, 3, 97, 37], fill: { color: [0, 0, 1, 1] } }],
    });
  });

  it("is the next variable when the component's own has another value here", () => {
    // A button's own variable has one default, and each variant falls back on another colour.
    const { look, hear } = lookOf({
      look: blue,
      night: pale,
      dyed: [
        { colours: { "background-color": dyeOf("button-bg") } },
        { colours: { "background-color": dyeOf("primary", 1) } },
      ],
    });
    expect(look.fills(box, hear)).toMatchObject([{ variable: "primary" }]);
  });

  it("gets a variable of its own when it is part of another, or it would stay light in the dark", () => {
    const { look, palette, hear } = lookOf({
      look: { "background-color": "rgba(0, 0, 255, 0.1)" },
      night: { "background-color": "rgba(153, 153, 255, 0.1)" },
      dyed: [{ colours: { "background-color": dyeOf("primary").replace(")", " / 0.1)") } }],
    });
    expect(look.fills(box, hear)).toMatchObject([{ variable: "mixed-primary-10" }]);
    expect(palette.made.get("mixed-primary-10")).toMatchObject({
      light: [0, 0, 1, 0.1],
      dark: [0.6, 0.6, 1, 0.1],
      made: true,
      // Hundreds of them beside the named ones would bury those where a designer picks a colour.
      scopes: [],
      thin: { of: "primary", percent: 10 },
    });
  });

  it("doesn't follow one that is see-through itself, for Figma would leave that as it is", () => {
    const { look, palette, hear } = lookOf({
      look: { "background-color": "rgba(255, 255, 255, 0.1)" },
      night: { "background-color": "rgba(0, 0, 0, 0.1)" },
      dyed: [{ colours: { "background-color": dyeOf("veil").replace(")", " / 0.2)") } }],
    });
    expect(look.fills(box, hear)).toMatchObject([{ variable: "mixed-veil-20" }]);
    expect(palette.made.get("mixed-veil-20")).toMatchObject({ light: [1, 1, 1, 0.1] });
    expect(palette.made.get("mixed-veil-20")).not.toHaveProperty("thin");
  });

  it("is a plain colour when it is the same by day and by night and nothing is behind it", () => {
    const { look, palette, hear } = lookOf({ look: { "background-color": "rgb(255, 0, 0)" } });
    expect(look.fills(box, hear)).toEqual([{ kind: "solid", color: [1, 0, 0, 1] }]);
    expect(palette.made.size).toBe(0);
  });

  it("is a gradient that runs as in CSS", () => {
    const { look, odd, hear } = lookOf({
      look: { "background-image": "linear-gradient(to right, rgb(255, 0, 0), rgb(0, 255, 0) 75%)" },
    });
    expect(look.fills(box, hear)).toMatchObject([
      { kind: "linear", stops: [{ at: 0 }, { at: 0.75, color: [0, 1, 0, 1] }] },
    ]);
    const [fill] = look.fills(box, hear);
    expect(fill && "transform" in fill && fill.transform[0]).toEqual([1, 0, 0]);
    expect(odd).toEqual([]);
  });

  it("has its stops where CSS puts them, also in pixels", () => {
    // The box is 100 wide: see above.
    const [, , width] = box;
    const { look, odd, hear } = lookOf({
      look: {
        "background-image":
          "linear-gradient(to right, rgb(255, 0, 0) calc(0% + 10px), rgb(0, 255, 0) calc(100% - 10px))",
      },
    });
    const [fill] = look.fills(box, hear);
    expect(fill && "stops" in fill && fill.stops.map(({ at }) => at * width)).toEqual([
      10,
      width - 10,
    ]);
    expect(odd).toEqual([]);
  });

  it("that Figma can't show is said to be odd", () => {
    const { look, odd, hear } = lookOf({
      look: { "background-image": 'url("a.png")' },
    });
    look.fills(box, hear);
    expect(odd).toEqual(["a background that is no plain gradient"]);
  });
});

const line = (side: string, width: number, colour: string) => ({
  [`border-${side}-style`]: "solid",
  [`border-${side}-width`]: `${width}px`,
  [`border-${side}-color`]: colour,
});
const around = (colour: string) =>
  Object.assign({}, ...["top", "right", "bottom", "left"].map((side) => line(side, 1, colour)));

describe("a border", () => {
  it("lies inside the box", () => {
    const { look, hear } = lookOf({ look: around("rgb(255, 0, 0)") });
    expect(look.border(box, hear)).toMatchObject({ weight: 1, align: "INSIDE" });
  });
  it("that can't be seen takes its room all the same", () => {
    const { look, hear } = lookOf({ look: around("rgba(0, 0, 0, 0)") });
    expect(look.border(box, hear)).toMatchObject({ weight: 1, paint: { color: [0, 0, 0, 0] } });
  });
  it.each([
    ["bottom", 180, 3],
    ["top", 180, 0],
  ])("with another colour at the %s is a gradient that changes at once", (side, _, at) => {
    const { look, odd, hear } = lookOf({
      look: { ...around("rgb(255, 0, 0)"), ...line(side, 1, "rgb(0, 0, 255)") },
    });
    const paint = look.border(box, hear)?.paint;
    if (paint?.kind !== "linear") throw new Error("no gradient");
    expect(paint.stops[at]?.color).toEqual([0, 0, 1, 1]);
    expect(paint.stops[1]?.at).toBe(paint.stops[2]?.at);
    expect(odd).toEqual([]);
  });
  it("in more colours than that is odd", () => {
    const { look, odd, hear } = lookOf({
      look: { ...around("rgb(255, 0, 0)"), ...line("left", 1, "blue"), ...line("top", 1, "lime") },
    });
    look.border(box, hear);
    expect(odd).toEqual(["a border in several colours"]);
  });
});

describe("a shadow", () => {
  it("is the style whose variable shows, when all of it is that variable's", () => {
    const { look } = lookOf({
      look: { "box-shadow": "rgba(0, 0, 0, 0.1) 0px 1px 2px 0px" },
      dyed: [
        {
          colours: {
            "box-shadow": `${dyeOf("shadow-sm").replace(/^0 0 0 1px /, "")} 0px 0px 0px 1px`,
          },
        },
      ],
    });
    expect(look.shadows()).toMatchObject({ style: "shadow-sm", rings: [], soft: [{ blur: 2 }] });
  });
  it("without a blur, that is only wider than the box, is a ring", () => {
    const { look } = lookOf({
      look: { "box-shadow": "rgba(0, 0, 0, 0.1) 0px 1px 2px 0px, rgb(255, 0, 0) 0px 0px 0px 3px" },
    });
    expect(look.shadows()).toMatchObject({ rings: [{ spread: 3 }], soft: [{ blur: 2 }] });
  });
});

describe("a filter", () => {
  const glow = (colour: string, size = 5) => `drop-shadow(${colour} 0px 0px ${size}px)`;

  it("gives a shadow the colour of a variable, and one that only shows by night is clear by day", () => {
    const { look, palette, odd, hear } = lookOf({
      look: { filter: glow("rgba(0, 0, 255, 0)") },
      night: { filter: glow("rgba(153, 153, 255, 0.45)") },
    });
    expect(look.filtered(hear)).toMatchObject({
      drops: [{ blur: 10, spread: 0, color: [0, 0, 1, 0], variable: "mixed-0000ff00-9999ff73" }],
    });
    expect(palette.made.get("mixed-0000ff00-9999ff73")?.dark).toEqual([0.6, 0.6, 1, 0.45]);
    const same = lookOf({
      look: { filter: glow("rgb(0, 0, 255)") },
      night: { filter: glow("rgb(153, 153, 255)") },
      dyed: [{ colours: { filter: glow(dyeOf("primary")) } }],
    });
    expect(same.look.filtered(hear)).toMatchObject({ drops: [{ variable: "primary" }] });
    expect(odd).toEqual([]);
  });

  it("may have its size only by night, where that is when it shows", () => {
    const { look, odd, hear } = lookOf({
      look: { filter: glow("rgba(0, 0, 0, 0)", 0) },
      night: { filter: glow("rgb(0, 0, 255)", 2.5) },
    });
    expect(look.filtered(hear)).toMatchObject({ drops: [{ blur: 5 }] });
    expect(odd).toEqual([]);
    const both = lookOf({
      look: { filter: glow("rgb(0, 0, 0)", 1) },
      night: { filter: glow("rgb(0, 0, 255)", 2.5) },
    });
    both.look.filtered(both.hear);
    expect(both.odd).toEqual(["a filter"]);
  });

  it("changes each colour, and one that stays as it is keeps its variable", () => {
    const page = new SmallPage();
    const root = page.box(box, {
      look: { ...blue, color: "rgb(255, 255, 255)" },
      night: { ...pale, color: "rgb(0, 0, 0)" },
      dyed: [{ colours: { "background-color": dyeOf("primary"), color: dyeOf("card") } }],
    });
    const grey = [["grayscale", 1]] as const;
    const look = new Look(page.reading(root), smallPalette(), root.key, [grey, grey]);
    expect(look.colour("color")).toMatchObject({ variable: "card" });
    const paint = look.colour("background-color");
    expect(paint?.color).toEqual([0.0722, 0.0722, 0.0722, 1]);
    expect(paint?.variable).toMatch(/^mixed-121212-/);
  });
});

describe("a length", () => {
  it("is the variable that gave it in both runs", () => {
    const { look } = lookOf({
      look: { height: "36px" },
      dyed: [{ sizes: lengthsOf("control", "height") }],
    });
    expect(look.length("height")).toBe("control");
  });
  it("is the shared variable when the component's own has another value here", () => {
    const { look } = lookOf({
      look: { height: "36px" },
      dyed: [
        { sizes: lengthsOf("button-height", "height") },
        { sizes: lengthsOf("control", "height", 1) },
      ],
    });
    expect(look.length("height")).toBe("control");
  });
  it("is no variable when none has its value", () => {
    const { look } = lookOf({
      look: { height: "30px" },
      dyed: [{ sizes: lengthsOf("control", "height") }],
    });
    expect(look.length("height")).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import { type MaskCss, maskLayer, maskOf, shapeMask } from "./masks.ts";

const rooms = {
  "border-box": [0, 0, 50, 40],
  "padding-box": [0, 0, 50, 40],
  "content-box": [2, 2, 46, 36],
} as const;
const plain: MaskCss = {
  ...{ image: "none", size: "auto", place: "0% 0%", repeat: "repeat", composite: "add" },
  ...{ origin: "border-box", clip: "border-box" },
};
const mask = (more: Partial<MaskCss>) => maskOf({ ...plain, ...more }, rooms);
const black = "linear-gradient(rgb(0, 0, 0), rgb(0, 0, 0))";
const down = "linear-gradient(rgb(0, 0, 0) 20px, rgba(0, 0, 0, 0))";
const across = "linear-gradient(to right, rgb(0, 0, 0) 20px, rgba(0, 0, 0, 0))";

describe("a mask", () => {
  it("lets through what its gradient has, as much as it has of it", () => {
    expect(mask({ image: down })).toMatchObject({
      is: "painted",
      patches: [
        {
          fill: {
            kind: "linear",
            stops: [
              { at: 0.5, color: [0, 0, 0, 1] },
              { at: 1, color: [0, 0, 0, 0] },
            ],
          },
        },
      ],
    });
  });

  it("lets all of it through, or nothing", () => {
    expect(mask({ image: black })).toBe("all");
    expect(mask({ image: "linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))" })).toBe("none");
  });

  it("is put together from several, the last one first", () => {
    const found = mask({
      image: [black, down, across].join(),
      size: "100% 2px, 50px 40px, 50px 40px",
      composite: "add, intersect, add",
      repeat: "no-repeat",
    });
    expect(found).toMatchObject({
      is: "either",
      of: [
        { is: "painted", patches: [{ part: [0, 0, 50, 2] }] },
        { is: "both", of: [{ is: "painted" }, { is: "painted" }] },
      ],
    });
    // What is all there changes nothing of the others.
    expect(mask({ image: [black, across].join(), composite: "intersect, add" })).toEqual(
      mask({ image: across }),
    );
  });

  it("leaves out a room inside the box, or what a round one covers", () => {
    const ring = { image: [black, black].join(), origin: "content-box, border-box" };
    expect(mask({ ...ring, clip: ring.origin, composite: "exclude, add" })).toMatchObject({
      patches: [
        { rule: "EVENODD", data: "M 0 0 L 50 0 L 50 40 L 0 40 Z M 2 2 L 48 2 L 48 38 L 2 38 Z" },
      ],
    });
    const rounds = { "content-box": [6, 0, 0, 0] } as const;
    const css = { ...plain, ...ring, clip: ring.origin, composite: "exclude, add" };
    expect(maskOf(css, rooms, rounds)).toMatchObject({
      patches: [{ data: expect.stringContaining("Z M 8 2 L 48 2 L 48 38 L 2 38 L 2 8 A 6 6") }],
    });
    const round = "radial-gradient(circle at 50% 50%, rgb(0, 0, 0) 9px, rgba(0, 0, 0, 0) 10px)";
    const found = mask({ image: [black, round].join(), composite: "exclude, add" });
    const [patch] = typeof found === "object" && found.is === "painted" ? found.patches : [];
    const stops = patch?.fill?.kind === "radial" ? patch.fill.stops : [];
    expect(stops.map(({ color }) => color[3])).toEqual([0, 1]);
  });

  it("isn't there for what has no equal in Figma", () => {
    expect(mask({ image: 'url("a.svg")' })).toBeUndefined();
    expect(mask({ image: [down, across].join(), composite: "exclude, add" })).toBeUndefined();
  });
});

it("a mask of a round box ends at its corners", () => {
  const css = { ...{ image: down, size: "auto", place: "0% 0%", repeat: "repeat" } };
  const more = { composite: "add", origin: "border-box", clip: "border-box" };
  const rounds = { "border-box": [8, 8, 8, 8] as const };
  const found = maskOf({ ...css, ...more }, rooms, rounds);
  expect(found).toMatchObject({ is: "both", of: [{ is: "painted" }, { is: "painted" }] });
  expect(JSON.stringify(found)).toContain("M 8 0 L 42 0 A 8 8 0 0 1 50 8");
});

describe("the layer of a mask", () => {
  it("is the one thing that it lets through", () => {
    const layer = maskLayer(shapeMask("M 0 0 L 10 0 L 5 8 Z", "NONZERO", [4, 4, 10, 8]), [50, 40]);
    expect(layer).toMatchObject({
      ...{ kind: "vector", name: "mask", masks: "ALPHA", x: 4, y: 4, width: 10, height: 8 },
      fills: [{ color: [0, 0, 0, 1] }],
    });
  });

  it("holds a mask itself where two of them count together", () => {
    const both = mask({ image: [down, across].join(), composite: "intersect, add" });
    const layer = maskLayer(both ?? "none", [50, 40]);
    expect(layer).toMatchObject({
      ...{ kind: "frame", masks: "ALPHA", hold: ["STRETCH", "STRETCH"] },
      children: [
        { kind: "rect", masks: "ALPHA", width: 50, height: 40 },
        { kind: "rect", width: 50, height: 40 },
      ],
    });
    expect(layer.kind === "frame" && layer.children[1]).not.toHaveProperty("masks");
  });
});

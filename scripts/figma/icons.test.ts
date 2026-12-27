import { describe, expect, it } from "vitest";
import { iconStyles } from "../../apps/figma/src/kit.ts";
import { drawing } from "../icons/drawing.ts";
import { parsePath } from "../icons/geometry.ts";
import { iconOf, layersOf, readIcons } from "./icons.ts";
import { boundsOf } from "./shapes.ts";

describe("a layer of an icon", () => {
  it("is the outline of its line, from its own corner", () => {
    // A line 1.5 wide from 4 to 20, with round ends.
    const { ink, tone } = layersOf({ stroke: { d: "M4 12H20", width: 1.5 } });
    expect(tone).toBeUndefined();
    expect(ink).toMatchObject({ x: 3.25, y: 11.25 });
    const { left, top, right, bottom } = boundsOf(parsePath(ink?.data ?? ""));
    expect([left, top, right, bottom].map((x) => Math.round(x * 100) / 100)).toEqual([
      0, 0, 17.5, 1.5,
    ]);
  });

  it("has only the letters that Figma reads", () => {
    const { ink } = layersOf({ fill: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18" });
    expect(ink?.data).toMatch(/^[MLCZ\d .-]+$/);
  });
});

describe("an icon", () => {
  const icon = iconOf(
    drawing(
      {
        ...{ id: "x", title: "Disc", category: "files", tags: ["one", "two", "three", "four"] },
        shapes: [{ role: "body", circle: [12, 12, 9.75] }],
      },
      "x",
    ),
  );
  it("has a drawing for each style, all within its grid", () => {
    expect(Object.keys(icon.styles)).toEqual([...iconStyles]);
    for (const { ink } of Object.values(icon.styles)) {
      if (!ink) throw new Error("a style shows nothing");
      const { right, bottom } = boundsOf(parsePath(ink.data));
      expect(Math.min(ink.x, ink.y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(ink.x + right, ink.y + bottom)).toBeLessThanOrEqual(24);
    }
  });
  it("is found by its title and its tags", () => {
    expect(icon.tags).toEqual(["Disc", "one", "two", "three", "four"]);
  });
});

it("come by their category", async () => {
  const found = await readIcons(["search", "arrow-right", "arrow-left"]);
  expect(found.map(({ id }) => id)).toEqual([...found.map(({ id }) => id)].sort());
  expect(found.find(({ id }) => id === "arrows")?.icons.map(({ id }) => id)).toEqual([
    "arrow-right",
    "arrow-left",
  ]);
});

import { describe, expect, it } from "vitest";
import type { KitFrame, KitLayout, KitNode } from "../../apps/figma/src/kit.ts";
import { layersOf } from "./gather.ts";
import { withoutHidden } from "./hidden.ts";
import { button, words } from "./small-kit.ts";

const column: KitLayout = {
  ...{ direction: "VERTICAL", main: "MIN", cross: "MIN" },
  ...{ gap: 4, padding: [0, 0, 0, 0] },
};
/** Ten rows of 20 pixels, 4 apart. */
const rows = Array.from({ length: 10 }, (_, at) =>
  words(`Row ${at}`, { x: 0, y: at * 24, width: 90, height: 20 }),
);
const list = (more: Partial<KitFrame> = {}): KitFrame =>
  button(rows, {
    ...{ name: "list", x: 0, y: 0, width: 100, height: 236, across: "FILL", down: "HUG" },
    layout: column,
    ...more,
  });
const box = (children: readonly KitNode[], more: Partial<KitFrame> = {}): KitFrame => {
  const { layout: _, ...plain } = button(children, { width: 100, height: 60, clips: true });
  return { ...plain, ...more };
};
const wordsIn = (node: KitNode): string[] =>
  node.kind === "text"
    ? node.runs.map(({ text }) => text)
    : node.kind === "frame"
      ? node.children.flatMap(wordsIn)
      : [];

describe("a long list in a frame that cuts it off", () => {
  it("has the rows that are seen, and one that begins just below", () => {
    const less = withoutHidden(box([list()]));
    expect(wordsIn(less)).toEqual(["Row 0", "Row 1", "Row 2", "Row 3"]);
  });

  it("stands lower without its first rows when somebody has scrolled, so what is seen stays", () => {
    const less = withoutHidden(box([list({ y: -120 })]));
    const [inside] = less.children as KitFrame[];
    expect(wordsIn(less)).toEqual(["Row 4", "Row 5", "Row 6", "Row 7", "Row 8"]);
    expect(inside).toMatchObject({ y: -24, height: 140 });
    expect(inside?.children[0]).toMatchObject({ y: 0 });
  });

  it("keeps its first rows where the frame lays it out, for they hold up the others", () => {
    const less = withoutHidden(box([list({ y: -120 })], { layout: column }));
    expect(wordsIn(less)).toHaveLength(9);
  });

  it("keeps all rows that say how wide it is", () => {
    const less = withoutHidden(box([list({ across: "HUG" })]));
    expect(wordsIn(less)).toHaveLength(10);
  });
});

it("a frame that cuts nothing off stays whole, and so does one with a mask in it", () => {
  const open = box([list()], {});
  const { clips: _, ...free } = open;
  expect(layersOf(withoutHidden(free))).toBe(layersOf(open));
  const mask = { ...words("mask"), masks: "ALPHA" as const };
  expect(layersOf(withoutHidden(box([mask, list()])))).toBe(layersOf(box([mask, list()])));
});

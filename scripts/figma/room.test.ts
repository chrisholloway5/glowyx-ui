import { describe, expect, it } from "vitest";
import type { KitFrame, KitLayout, KitNode, KitText } from "../../apps/figma/src/kit.ts";
import { withRoom } from "./room.ts";
import { button, words } from "./small-kit.ts";

const row: KitLayout = {
  ...{ direction: "HORIZONTAL", main: "MIN", cross: "MIN" },
  ...{ gap: 8, padding: [0, 10, 0, 10] },
};
const column: KitLayout = { ...row, direction: "VERTICAL" };
/** A frame of 200 pixels without a colour. */
const frame = (children: readonly KitNode[], more: Partial<KitFrame> = {}): KitFrame => {
  const { fills: _, ...plain } = button(children, { width: 200, across: "FIXED", layout: row });
  return { ...plain, ...more };
};
const label = words("Save", { x: 10, width: 30 });
const sizes = ({ children }: KitFrame) => children.map(({ across, width }) => [across, width]);

describe("a text with room beside it", () => {
  it("fills its line, so that longer words break and don't run out", () => {
    expect(sizes(withRoom(frame([label])))).toEqual([["FILL", 180]]);
    expect(sizes(withRoom(frame([label, label], { layout: column })))).toEqual([
      ...[
        ["FILL", 180],
        ["FILL", 180],
      ],
    ]);
  });

  it("fills what an icon before it leaves", () => {
    const icon = frame([], { width: 16, across: "FIXED" });
    expect(sizes(withRoom(frame([icon, label])))).toEqual([
      ["FIXED", 16],
      ["FILL", 156],
    ]);
  });

  it("pushes what stands at the other end no further", () => {
    const less = withRoom(
      frame([label, { ...label, x: 160 }], { layout: { ...row, main: "SPACE_BETWEEN" } }),
    );
    expect(sizes(less)).toEqual([
      ["FILL", 142],
      ["HUG", 30],
    ]);
    expect(less.layout?.main).toBe("MIN");
  });

  it("keeps its words in the middle or at the end", () => {
    const align = (cross: KitLayout["cross"]) =>
      (withRoom(frame([label], { layout: { ...column, cross } })).children[0] as KitText).align;
    expect([align("MIN"), align("CENTER"), align("MAX")]).toEqual([undefined, "CENTER", "RIGHT"]);
  });

  it("fills it through a frame that nobody sees", () => {
    const group = frame([label], {
      across: "HUG",
      width: 50,
      layout: { ...column, cross: "CENTER" },
    });
    const [inside] = withRoom(frame([group], { layout: { ...column, cross: "CENTER" } }))
      .children as KitFrame[];
    expect(inside?.across).toBe("FILL");
    expect(inside?.children[0]).toMatchObject({ across: "FILL", align: "CENTER" });
  });
});

describe("a text stays as wide as its words", () => {
  it.each<[string, KitFrame]>([
    ["in a frame that is as wide as they are", frame([label], { across: "HUG" })],
    ["with something right behind it", frame([label, frame([], { width: 16 })])],
    ["where there is hardly any room", frame([label], { width: 53 })],
    [
      "in a badge of its own",
      frame([button([label], { across: "HUG", width: 54 })], { layout: column }),
    ],
    [
      "when its colours would stretch with it",
      frame([
        words("Save", {
          runs: label.runs.map((run) => ({
            ...run,
            fill: {
              kind: "linear",
              transform: [
                [1, 0, 0],
                [0, 1, 0],
              ],
              stops: [],
            },
          })),
        }),
      ]),
    ],
    [
      "when its line has no height, as that of a small number above the words",
      frame([words("1", { runs: label.runs.map((run) => ({ ...run, line: 0 })) })]),
    ],
  ])("%s", (_, node) => {
    expect(withRoom(node)).toEqual(node);
  });
});

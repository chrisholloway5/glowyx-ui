import { describe, expect, it } from "vitest";
import type { KitText } from "../../apps/figma/src/kit.ts";
import { button, words } from "./small-kit.ts";
import { makeBench, Ruler, settle } from "./try.ts";

const label = (more: Partial<KitText["runs"][number]>, width: number, height = 20): KitText => {
  const [run] = words("Save").runs;
  if (!run) throw new Error("no words");
  return words("Save", { width, height, x: 0, y: 0, runs: [{ ...run, ...more }] });
};
const column = (children: KitText[]) =>
  button(children, {
    ...{ across: "HUG", down: "HUG", bound: {}, width: 40 },
    height: children.reduce((sum, { height }) => sum + height, 0),
    layout: { direction: "VERTICAL", gap: 0, padding: [0, 0, 0, 0], main: "MIN", cross: "MIN" },
  });

async function tried(children: KitText[]) {
  const kit = column(
    children.map((child, at) => ({
      ...child,
      y: children.slice(0, at).reduce((sum, { height }) => sum + height, 0),
    })),
  );
  const ruler = new Ruler();
  ruler.note(kit);
  return settle(await makeBench(ruler), kit);
}

describe("a component that is tried", () => {
  it("knows the same words apart when they are bolder or on a higher line", async () => {
    const { gave } = await tried([
      label({ weight: 400 }, 38),
      label({ weight: 700 }, 40),
      label({ weight: 400, line: 28 }, 38, 28),
    ]);
    expect(gave).toEqual([]);
  });

  it("knows words that came in several pieces and look the same", async () => {
    const text = label({}, 40);
    const [run] = text.runs;
    if (!run) throw new Error("no words");
    const { gave } = await tried([{ ...text, runs: [run, { ...run, text: " all" }] }]);
    expect(gave).toEqual([]);
  });

  it("sets the length of a frame that is another than its content's, and keeps its layout", async () => {
    const line = { ...column([label({}, 40)]), height: 24 };
    const kit = { ...column([]), height: 24, children: [line] };
    const ruler = new Ruler();
    ruler.note(kit);
    const { kit: made, gave } = await settle(await makeBench(ruler), kit);
    expect(gave).toHaveLength(1);
    expect(made.children[0]).toMatchObject({ down: "FIXED", height: 24, layout: line.layout });
    expect(made.layout).toBeDefined();
  });

  it("does without auto layout where that would put something elsewhere", async () => {
    const ruler = new Ruler();
    const [one, other] = [label({}, 40), { ...label({ weight: 700 }, 40), y: 31 }];
    const kit = { ...column([one, other]), height: 51 };
    ruler.note(kit);
    const { kit: made, gave } = await settle(await makeBench(ruler), kit);
    expect(gave).toHaveLength(1);
    expect(gave[0]).toContain("not 31.00");
    expect(made.layout).toBeUndefined();
    expect(made).toMatchObject({ across: "FIXED", down: "FIXED", height: 51 });
  });
});

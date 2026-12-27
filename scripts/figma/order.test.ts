import { describe, expect, it } from "vitest";
import { type BoxDraft, Drafter } from "./draft.ts";
import { Order } from "./order.ts";
import type { RawBox, Rect } from "./page/read.ts";
import { type Drawn, SmallPage, smallPalette } from "./small-page.ts";

type Look = NonNullable<Drawn["look"]>;
const fill: Look = { "background-color": "rgb(0, 0, 255)" };

/** Two boxes in one parent, and which of them covers the other. */
function above(first: (page: SmallPage) => RawBox, second: (page: SmallPage) => RawBox) {
  const page = new SmallPage();
  const root = page.box([0, 0, 200, 100], { look: { ...fill } }, [first(page), second(page)]);
  const drafter = new Drafter({
    ...{ reading: page.reading(root), palette: smallPalette(), odd: () => {} },
  });
  const [draft] = drafter.draft(root, true) as BoxDraft[];
  const order = new Order((one) => one.is !== "box" || drafter.paints(one.look, one.box));
  const [a, b] = draft?.kids ?? [];
  if (!a || !b) throw new Error("two things are needed");
  return { above: order.above(a, b), sorted: order.sorted([a, b])[0] === a ? "as is" : "turned" };
}
const box = (at: Rect, look: Look = {}, kids: (page: SmallPage) => RawBox[] = () => []) => {
  return (page: SmallPage) => page.box(at, { look: { ...fill, ...look } }, kids(page));
};

describe("of two things that lie over one another", () => {
  it("the later one covers the earlier one", () => {
    expect(above(box([0, 0, 50, 50]), box([40, 0, 50, 50]))).toEqual({
      ...{ above: "second", sorted: "as is" },
    });
  });

  it("one with a position covers one without, wherever it comes", () => {
    const lifted = box([0, 0, 50, 50], { position: "relative" });
    expect(above(lifted, box([40, 0, 50, 50]))).toEqual({ above: "first", sorted: "turned" });
  });

  it("the higher z-index wins, and one below 0 is under the page's flow", () => {
    const at = (index: string) => box([0, 0, 50, 50], { position: "relative", "z-index": index });
    expect(above(at("2"), at("1")).above).toBe("first");
    expect(above(box([0, 0, 50, 50]), at("-1")).above).toBe("first");
  });

  it("a thing deep in the one takes part, unless it is sorted within something around it", () => {
    // An open tab: only it, and not its list, lies over the panel's line.
    const tab = (page: SmallPage) => [
      page.box([10, 10, 30, 41], { look: { ...fill, position: "relative", "z-index": "1" } }),
    ];
    const list = box([0, 0, 100, 50], {}, tab);
    const apart = box([0, 0, 100, 50], { isolation: "isolate" }, tab);
    const panel = box([0, 50, 100, 50], { position: "relative" });
    expect(above(list, panel).above).toBe("first");
    expect(above(apart, panel).above).toBe("second");
  });
});

it("things beside one another have no order", () => {
  const raised = box([0, 0, 50, 50], { position: "relative", "z-index": "5" });
  expect(above(raised, box([50, 0, 50, 50]))).toEqual({ above: undefined, sorted: "as is" });
});

it("a ring around a thing counts, for it lies over its neighbour", () => {
  const ringed = box([0, 0, 50, 50], {
    ...{ position: "relative", "z-index": "1" },
    "box-shadow": "rgb(255, 0, 0) 0px 0px 0px 3px",
  });
  expect(above(ringed, box([50, 0, 50, 50])).above).toBe("first");
});

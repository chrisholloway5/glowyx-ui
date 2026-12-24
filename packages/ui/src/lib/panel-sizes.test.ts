import { describe, expect, it } from "vitest";
import {
  changedSizes,
  flexOf,
  isPanelSize,
  lineLimits,
  movePanels,
  type PanelBox,
  type PanelSize,
  squeeze,
} from "./panel-sizes.js";

const box = (size: number, more: Partial<PanelBox> = {}): PanelBox => ({
  size,
  min: 100,
  max: Number.POSITIVE_INFINITY,
  open: true,
  collapsible: false,
  collapsedSize: 0,
  ...more,
});
const sizes = (boxes: PanelBox[], line: number, by: number) =>
  movePanels(boxes, line, by).map(({ size, open }) => (open ? size : `closed ${size}`));

describe("movePanels", () => {
  it("takes from the neighbour, and gives to it", () => {
    expect(sizes([box(200), box(400)], 0, 50)).toEqual([250, 350]);
    expect(sizes([box(200), box(400)], 0, -50)).toEqual([150, 450]);
  });

  it("stops at the smallest and the largest size", () => {
    expect(sizes([box(200), box(400)], 0, -500)).toEqual([100, 500]);
    expect(sizes([box(200, { max: 260 }), box(400)], 0, 500)).toEqual([260, 340]);
  });

  it("goes on to the next one when the neighbour is at its smallest", () => {
    expect(sizes([box(200), box(150), box(300)], 0, 120)).toEqual([320, 100, 230]);
    expect(sizes([box(300), box(150), box(200)], 1, -120)).toEqual([230, 100, 320]);
  });

  it("closes below half of the smallest size, and holds until then", () => {
    const files = box(200, { collapsible: true });
    expect(sizes([files, box(400)], 0, -140)).toEqual([100, 500]);
    expect(sizes([files, box(400)], 0, -160)).toEqual(["closed 0", 600]);
    expect(sizes([box(400), files], 0, 160)).toEqual([600, "closed 0"]);
    const rail = box(200, { collapsible: true, collapsedSize: 40 });
    expect(sizes([rail, box(400)], 0, -125)).toEqual([100, 500]);
    expect(sizes([rail, box(400)], 0, -135)).toEqual(["closed 40", 560]);
  });

  it("opens one that is closed at half its smallest size, and takes the room from the others", () => {
    const closed = box(0, { open: false, collapsible: true });
    expect(sizes([closed, box(600)], 0, 40)).toEqual(["closed 0", 600]);
    expect(sizes([closed, box(600)], 0, 60)).toEqual([100, 500]);
    expect(sizes([closed, box(600)], 0, 180)).toEqual([180, 420]);
    expect(sizes([closed, box(150)], 0, 180)).toEqual(["closed 0", 150]);
  });

  it("doesn't close one whose room the other can't take", () => {
    const boxes = [box(200, { max: 300 }), box(200, { collapsible: true })];
    expect(sizes(boxes, 0, 190)).toEqual([300, 100]);
  });

  it("leaves a panel alone that closes only by its own border", () => {
    const boxes = [box(200, { collapsible: true }), box(150), box(200)];
    expect(sizes(boxes, 1, -500)).toEqual([100, 100, 350]);
  });

  it("keeps the total, wherever the border goes", () => {
    const boxes = [box(200, { collapsible: true }), box(150, { max: 250 }), box(250)];
    for (const line of [0, 1]) {
      for (let by = -700; by <= 700; by += 35) {
        const moved = movePanels(boxes, line, by);
        expect(moved.reduce((sum, { size }) => sum + size, 0)).toBe(600);
      }
    }
  });

  it("says how far a border can go", () => {
    expect(lineLimits([box(200), box(150), box(300)], 0)).toEqual({ min: 100, max: 450 });
    expect(lineLimits([box(200, { collapsible: true }), box(150)], 0)).toEqual({
      min: 100,
      max: 250,
    });
  });
});

describe("sizes in their units", () => {
  const panel = (id: string, size: PanelSize, px: number) => ({ id, size, box: box(px) });

  it("writes each in the unit it had, and only what has changed", () => {
    const panels = [panel("a", 200, 200), panel("b", "30%", 300), panel("c", "fill", 500)];
    const moves = [220, 280, 500].map((size) => ({ size, open: true }));
    expect(changedSizes(panels, moves, 1000)).toEqual({ a: 220, b: "28%" });
  });

  it("leaves the only one that fills as it is, and shares out between several", () => {
    const one = [panel("a", 200, 200), panel("b", "fill", 400)];
    expect(
      changedSizes(
        one,
        [
          { size: 300, open: true },
          { size: 300, open: true },
        ],
        600,
      ),
    ).toEqual({ a: 300 });
    const two = [panel("a", "fill", 300), panel("b", "1fr", 300)];
    expect(
      changedSizes(
        two,
        [
          { size: 450, open: true },
          { size: 150, open: true },
        ],
        600,
      ),
    ).toEqual({ a: "1.5fr", b: "0.5fr" });
  });

  it("leaves the share of one that has not moved", () => {
    const three = [panel("a", 200, 200), panel("b", "fill", 400), panel("c", "fill", 400)];
    const moves = [300, 300, 400].map((size) => ({ size, open: true }));
    expect(changedSizes(three, moves, 1000)).toEqual({ a: 300, b: "0.75fr" });
  });

  it("keeps the size of one that has closed", () => {
    const panels = [panel("a", 200, 200), panel("b", "fill", 400)];
    const moves = [
      { size: 0, open: false },
      { size: 600, open: true },
    ];
    expect(changedSizes(panels, moves, 600)).toEqual({});
  });

  it("writes them as CSS", () => {
    expect(flexOf(240)).toBe("0 1 240px");
    expect(flexOf(240, true)).toBe("1 1 240px");
    expect(flexOf("30%")).toBe("0 1 30%");
    expect(flexOf("fill")).toBe("100 1 0px");
    expect(flexOf("0.4fr")).toBe("40 1 0px");
  });

  it("knows a size from something else", () => {
    expect([0, 12.5, "fill", "30%", "1.5fr"].every(isPanelSize)).toBe(true);
    expect([-1, Number.NaN, "", "30", "calc(1px)", null, {}].some(isPanelSize)).toBe(false);
  });

  it("takes room from the end when there is too little", () => {
    expect(squeeze([100, 200, 100], 400)).toBeNull();
    expect(squeeze([100, 200, 100], 350)).toEqual([100, 200, 50]);
    expect(squeeze([100, 200, 100], 150)).toEqual([100, 50, 0]);
  });
});

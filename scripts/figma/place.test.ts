import { describe, expect, it } from "vitest";
import type { KitFrame, KitNode } from "../../apps/figma/src/kit.ts";
import { Drafter } from "./draft.ts";
import type { RawBox, Rect } from "./page/read.ts";
import { Placer } from "./place.ts";
import { type Drawn, SmallPage, smallPalette } from "./small-page.ts";
import { makeBench, Ruler, settle } from "./try.ts";

const page = () => new SmallPage();

/** Makes layers of an element, tries them in the stand-in, and says which frames had to give up their layout. */
async function layersOf(from: SmallPage, root: RawBox) {
  const odd: string[] = [];
  const say = (what: string) => void odd.push(what);
  const drafter = new Drafter({ reading: from.reading(root), palette: smallPalette(), odd: say });
  const [draft] = drafter.draft(root, true);
  if (draft?.is !== "box") throw new Error("nothing to draw");
  const node = { ...new Placer(drafter, say).root(draft), x: 0, y: 0 };
  const ruler = new Ruler();
  ruler.note(node);
  const { kit, gave } = await settle(await makeBench(ruler), node);
  return { kit, gave, odd };
}
const frame = (node: KitNode | undefined): KitFrame => {
  if (node?.kind !== "frame") throw new Error(`a ${node?.kind} is no frame`);
  return node;
};
const flex = { display: "flex", "align-items": "center" };
const fill = { "background-color": "rgb(0, 0, 255)" };
const pads = (y: number, x: number) => ({
  "padding-top": `${y}px`,
  "padding-bottom": `${y}px`,
  "padding-right": `${x}px`,
  "padding-left": `${x}px`,
});

describe("the layers of a button", () => {
  const button = async (look: Drawn["look"] = {}) => {
    const from = page();
    const icon = from.box([32, 22, 16, 16], {
      look: { ...fill, "said-width": "16px", "said-height": "16px" },
    });
    const label = from.box([56, 20, 32, 20], {}, [from.text("Save", [56, 21, 32])]);
    return layersOf(
      from,
      from.box(
        [20, 12, 80, 36],
        {
          look: {
            ...flex,
            ...fill,
            ...pads(0, 12),
            "column-gap": "8px",
            "said-height": "36px",
            ...look,
          },
        },
        [icon, label],
      ),
    );
  };

  it("are a row that is as wide as what is in it, with the sheet's gap and paddings", async () => {
    const { kit, gave } = await button();
    expect(gave).toEqual([]);
    expect(kit).toMatchObject({
      across: "HUG",
      down: "FIXED",
      height: 36,
      layout: { direction: "HORIZONTAL", gap: 8, padding: [0, 12, 0, 12], cross: "CENTER" },
    });
    expect(kit.children.map(({ kind }) => kind)).toEqual(["rect", "text"]);
  });

  it("keep how see-through it is, and its corners", async () => {
    const corner = Object.fromEntries(
      ["top-left", "top-right", "bottom-right", "bottom-left"].map((at) => [
        `border-${at}-radius`,
        "8px",
      ]),
    );
    const { kit } = await button({ opacity: "0.5", ...corner });
    expect(kit).toMatchObject({ opacity: 0.5, radius: [8, 8, 8, 8] });
  });

  it("take in a border, which in CSS has its room inside the box", async () => {
    const line = Object.assign(
      {},
      ...["top", "right", "bottom", "left"].map((side) => ({
        [`border-${side}-style`]: "solid",
        [`border-${side}-width`]: "1px",
        [`border-${side}-color`]: "rgb(255, 0, 0)",
      })),
    );
    const { kit, gave } = await button({ ...line, ...pads(0, 11) });
    expect(gave).toEqual([]);
    expect(kit.layout?.padding).toEqual([0, 11, 0, 11]);
    expect(kit.stroke).toMatchObject({ align: "INSIDE", weight: 1 });
  });
});

describe("a column", () => {
  const row = (from: SmallPage, y: number, words: string, width: number) =>
    from.box([10, y, 180, 20], {}, [from.text(words, [10, y + 1, width])]);

  it("of lines as wide as the widest keeps that width, and the lines fill it", async () => {
    // A menu: in Figma a frame can't be as wide as its children while they are as wide as it.
    const from = page();
    const menu = from.box(
      [0, 0, 200, 60],
      { look: { display: "flex", "flex-direction": "column", ...pads(10, 10) } },
      [row(from, 10, "Copy", 30), row(from, 30, "A much longer entry", 130)],
    );
    const { kit, gave } = await layersOf(from, menu);
    expect(gave).toEqual([]);
    expect(kit.across).toBe("FIXED");
    expect(kit.layout?.direction).toBe("VERTICAL");
    for (const child of kit.children) expect(child.across).toBe("FILL");
  });
});

describe("a child that lies elsewhere than its neighbours", () => {
  it("is held there by a frame, for Figma lines up all children alike", async () => {
    const from = page();
    const block = (box: Rect) =>
      from.box(box, { look: { ...fill, "said-width": "40px", "said-height": "20px" } });
    const root = from.box(
      [0, 0, 200, 60],
      { look: { display: "flex", "flex-direction": "column", "said-width": "200px" } },
      [block([0, 0, 40, 20]), block([0, 20, 40, 20]), block([160, 40, 40, 20])],
    );
    const { kit, gave } = await layersOf(from, root);
    expect(gave).toEqual([]);
    const place = frame(kit.children[2]);
    expect(place).toMatchObject({ name: "place", across: "FILL", layout: { main: "MAX" } });
  });
});

describe("what lies over the others", () => {
  it("takes no room beside them and holds on to the edge it is near", async () => {
    const from = page();
    const dot = from.box([92, -4, 12, 12], { look: { ...fill, position: "absolute" } });
    const words = from.box([0, 0, 100, 20], {}, [from.text("Inbox", [0, 1, 38])]);
    const { kit } = await layersOf(
      from,
      from.box([0, 0, 100, 20], { look: { "said-width": "100px" } }, [words, dot]),
    );
    expect(kit.children[1]).toMatchObject({ loose: true, x: 92, y: -4, hold: ["MAX", "MIN"] });
  });
});

describe("rings", () => {
  const ring = { "box-shadow": "rgba(255, 0, 0, 0.3) 0px 0px 0px 3px" };
  it("are lines outside the box", async () => {
    const from = page();
    const { kit } = await layersOf(from, from.box([0, 0, 40, 20], { look: { ...fill, ...ring } }));
    expect(kit.stroke ?? kit.children.at(-1)).toMatchObject({ align: "OUTSIDE", weight: 3 });
  });
  it("show around a frame that cuts off what is in it", async () => {
    const from = page();
    const long = from.box([0, 0, 90, 20], {}, [from.text("Far too long", [0, 1, 90])]);
    const look = {
      ...fill,
      ...ring,
      "overflow-x": "hidden",
      "said-width": "40px",
      "border-top-style": "none",
    };
    const lined = Object.assign(
      { ...look },
      ...["top", "right", "bottom", "left"].map((side) => ({
        [`border-${side}-style`]: "solid",
        [`border-${side}-width`]: "1px",
      })),
    );
    const { kit } = await layersOf(from, from.box([0, 0, 40, 20], { look: lined }, [long]));
    expect(kit.clips).toBeUndefined();
    expect(kit.children.map(({ name }) => name)).toEqual(["content", "ring"]);
    expect(frame(kit.children[0]).clips).toBe(true);
  });
});

describe("a shadow inside a box that is thicker than the box", () => {
  it("is a tint under the words, where Figma would draw the shadow over them", async () => {
    const from = page();
    const root = from.box(
      [0, 0, 40, 20],
      { look: { ...fill, "box-shadow": "rgba(0, 0, 0, 0.2) 0px 0px 0px 999px inset" } },
      [from.text("Save", [0, 1, 32])],
    );
    const { kit } = await layersOf(from, root);
    expect(kit.fills?.map((paint) => paint.kind === "solid" && paint.color)).toEqual([
      [0, 0, 1, 1],
      [0, 0, 0, 0.2],
    ]);
    expect(kit.children.map(({ kind }) => kind)).toEqual(["text"]);
    expect(kit.shadows).toBeUndefined();
  });
});

describe("words", () => {
  it("in several looks are one text", async () => {
    const from = page();
    const bold = from.box([24, 1, 30, 17], { look: { display: "inline", "font-weight": "700" } }, [
      from.text("now", [24, 1, 30]),
    ]);
    const root = from.box([0, 0, 60, 20], {}, [from.text("Pay ", [0, 1, 24]), bold]);
    const { kit } = await layersOf(from, root);
    expect(kit.children).toHaveLength(1);
    const [text] = kit.children;
    expect(text?.kind === "text" && text.runs.map(({ text, weight }) => [text, weight])).toEqual([
      ["Pay ", 400],
      ["now", 700],
    ]);
  });
});

describe("what Figma has nothing for", () => {
  it("is said, so that the component is left out", async () => {
    const from = page();
    const canvas = from.box([0, 0, 40, 20], { look: fill }, [], { tag: "canvas" });
    const slider = from.box([0, 0, 40, 20], { look: fill }, [], { tag: "input", native: true });
    const { odd } = await layersOf(
      from,
      from.box([0, 0, 40, 20], { look: { filter: "blur(4px)" } }, [canvas, slider]),
    );
    expect(odd.sort()).toEqual(["a canvas", "a control that the browser draws", "a filter"]);
  });
});

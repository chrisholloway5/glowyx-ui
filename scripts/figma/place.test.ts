import { describe, expect, it } from "vitest";
import type { KitFrame, KitNode } from "../../apps/figma/src/kit.ts";
import type { RawBox, RawKid, RawShape, RawText, Rect, Turned } from "./page/read.ts";
import { type Drawn, layersOf, SmallPage } from "./small-page.ts";

const page = () => new SmallPage();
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

describe("a line that is half a pixel higher than its words", () => {
  it("keeps its height, so that the lines under it stay where they are", async () => {
    const from = page();
    const line = (y: number) =>
      from.box(
        [0, y, 100, 28],
        { look: { ...flex, ...pads(4, 12), "min-height": "28px", "line-height": "19.5px" } },
        [from.text("Today", [12, y + 5.5, 40])],
      );
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 100, 88], { look: { display: "grid", "row-gap": "2px" } }, [
        line(0),
        line(30),
        line(60),
      ]),
    );
    expect(gave).toEqual([]);
    expect(kit.children.map(({ y, height }) => [y, height])).toEqual([
      [0, 28],
      [30, 28],
      [60, 28],
    ]);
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

  it("lies beyond the edge when the sheet pulls it there, and the others keep their layout", async () => {
    const from = page();
    const block = (box: Rect, height: number) =>
      from.box(box, { look: { ...fill, "said-width": "90px", "said-height": `${height}px` } });
    const root = from.box(
      [0, 0, 200, 60],
      { look: { display: "flex", "flex-direction": "column", "said-width": "200px" } },
      [block([0, 0, 90, 20], 20), block([-10, 20, 90, 40], 40)],
    );
    const { kit, gave } = await layersOf(from, root);
    expect(gave).toEqual([]);
    expect(kit.layout?.direction).toBe("VERTICAL");
    expect(frame(kit.children[1]).children[0]).toMatchObject({ x: -10, y: 0 });
  });
});

describe("a row", () => {
  const cell = (from: SmallPage, box: Rect, look: Drawn["look"] = {}) =>
    from.box(box, { look: { ...fill, ...look } });
  const sized = { "said-width": "200px", "said-height": "40px" };

  it("takes what is pulled into its padding out of the padding", async () => {
    // A field with a button whose negative margin brings it nearer to the edge.
    const from = page();
    const field = cell(from, [12, 10, 150, 20], { "flex-grow": "1" });
    const button = cell(from, [170, 10, 26, 20], { "said-width": "26px" });
    const look = { ...flex, ...pads(10, 12), ...sized, "column-gap": "8px" };
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 200, 40], { look }, [field, button]),
    );
    expect(gave).toEqual([]);
    expect(kit.layout?.padding).toEqual([10, 4, 10, 12]);
    expect(kit.children.map(({ across }) => across)).toEqual(["FILL", "FIXED"]);
  });

  it("with room left over has nothing in it that fills the room", async () => {
    const from = page();
    const only = cell(from, [0, 0, 90, 40], { "said-width": "100%" });
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 200, 40], { look: { ...sized, display: "grid" } }, [only]),
    );
    expect(gave).toEqual([]);
    expect(kit.children[0]?.across).toBe("FIXED");
  });

  it("puts a word that could grow and didn't at the end", async () => {
    const from = page();
    const label = from.box([0, 0, 50, 20], {}, [from.text("Volume", [0, 1, 50])]);
    const value = from.box([180, 0, 20, 20], { look: { "flex-grow": "1" } }, [
      from.text("40", [180, 1, 20]),
    ]);
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 200, 20], { look: { ...flex, "said-width": "200px" } }, [label, value]),
    );
    expect(gave).toEqual([]);
    expect(kit.layout?.main).toBe("SPACE_BETWEEN");
  });

  it("keeps the room before what fills the rest of it", async () => {
    const from = page();
    const rest = cell(from, [40, 0, 160, 40], { "flex-grow": "1" });
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 200, 40], { look: { ...flex, ...sized } }, [rest]),
    );
    expect(gave).toEqual([]);
    expect(kit.layout).toMatchObject({ main: "MIN", padding: [0, 0, 0, 40] });
    expect(kit.children[0]?.across).toBe("FILL");
  });

  it("doesn't stretch what is a hair smaller than it on both sides", async () => {
    const from = page();
    const inner = cell(from, [0, 0.5, 64, 39]);
    const { kit, gave } = await layersOf(
      from,
      from.box([0, 0, 200, 40], { look: { ...flex, ...sized } }, [inner]),
    );
    expect(gave).toEqual([]);
    expect(kit.children[0]).toMatchObject({ down: "FIXED", height: 39 });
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
  it("inside a box begin where its border ends", async () => {
    const from = page();
    const sides = ["top", "right", "bottom", "left"].map((side) => ({
      [`border-${side}-style`]: "solid",
      [`border-${side}-width`]: "1px",
    }));
    const look = { "box-shadow": "rgb(0, 0, 255) 0px 0px 0px 1px inset" };
    const { kit } = await layersOf(
      from,
      from.box([0, 0, 40, 20], { look: Object.assign(look, ...sides) }),
    );
    const ring = kit.children.find(({ name }) => name === "ring");
    expect(ring).toMatchObject({ x: 1, y: 1, width: 38, height: 18, stroke: { align: "INSIDE" } });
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
    expect(kit.children.map(({ name }) => name)).toEqual(["ring", "content"]);
    expect(frame(kit.children[1]).clips).toBe(true);
  });

  it("lie under what is in the box when they are shadows, and over it when they are outlines", async () => {
    const from = page();
    const dot = from.box([30, 10, 20, 20], { look: { ...fill, position: "absolute" } });
    const ringed = (look: Drawn["look"]) =>
      layersOf(from, from.box([0, 0, 40, 20], { look: { ...fill, ...look } }, [dot]));
    const names = ({ kit }: { kit: KitFrame }) => kit.children.map(({ name }) => name);
    const shadow = "rgb(255, 0, 0) 0px 0px 0px 2px, rgb(0, 128, 0) 0px 0px 0px 4px";
    expect(names(await ringed({ "box-shadow": shadow }))).toEqual(["ring", "div"]);
    const outline = {
      "outline-style": "solid",
      "outline-width": "2px",
      "outline-offset": "2px",
      "outline-color": "rgb(255, 0, 0)",
    };
    expect(names(await ringed(outline))).toEqual(["div", "ring"]);
  });
});

describe("a background that is no fill of Figma's", () => {
  const stripes = {
    "background-image":
      "repeating-linear-gradient(90deg, rgb(255, 0, 0) 0px, rgb(255, 0, 0) 2px, rgba(0, 0, 0, 0) 2px, rgba(0, 0, 0, 0) 6px)",
  };
  const shown = async (look: Drawn["look"]) => {
    const from = page();
    const words = from.text("40", [4, 1, 16]);
    return layersOf(from, from.box([0, 0, 24, 20], { look: { ...fill, ...look } }, [words]));
  };
  it("lies under what is in the box", async () => {
    const { kit, odd } = await shown(stripes);
    expect(odd).toEqual([]);
    expect(kit.fills).toHaveLength(1);
    expect(kit.children).toMatchObject([
      { kind: "vector", name: "pattern", loose: true, x: 0, width: 20, height: 20 },
      { kind: "text" },
    ]);
  });
  it("is cut off by round corners, inside the border", async () => {
    const sides = ["top", "right", "bottom", "left"].map((side) => ({
      [`border-${side}-style`]: "solid",
      [`border-${side}-width`]: "1px",
    }));
    const corner = { "border-top-left-radius": "6px" };
    const { kit } = await shown(Object.assign({}, stripes, corner, ...sides));
    expect(kit.children[0]).toMatchObject({
      ...{ kind: "frame", name: "background", clips: true, x: 1, y: 1, width: 22, height: 18 },
      radius: [5, 0, 0, 0],
      children: [{ kind: "vector", x: 0, y: 0 }],
    });
  });
  it("may fill only a part of the box", async () => {
    const { kit } = await shown({
      "background-image": "linear-gradient(rgb(255, 0, 0), rgb(255, 0, 0))",
      ...{ "background-size": "100% 50%", "background-position": "0% 100%" },
      "background-repeat": "no-repeat",
    });
    expect(kit.children[0]).toMatchObject({
      ...{ kind: "rect", y: 10, width: 24, height: 10, hold: ["SCALE", "SCALE"] },
      fills: [{ color: [1, 0, 0, 1] }],
    });
  });
});

describe("a frame with round corners that cuts off what is in it", () => {
  const cut = async (
    corner: string,
    within = (_: SmallPage, picture: RawBox): RawBox => picture,
  ) => {
    const from = page();
    const round = (length: string) =>
      Object.fromEntries(
        ["top-left", "top-right", "bottom-right", "bottom-left"].map((at) => [
          `border-${at}-radius`,
          length,
        ]),
      );
    const picture = from.box([0, 0, 40, 40], { look: { ...fill, ...round(corner) } });
    const look = { "overflow-x": "hidden", ...round("8px") };
    return (await layersOf(from, from.box([0, 0, 40, 40], { look }, [within(from, picture)]))).kit;
  };
  it("cuts a picture that fills it, but not one that is as round as it", async () => {
    expect((await cut("0px")).clips).toBe(true);
    expect((await cut("8px")).clips).toBeUndefined();
  });
  it("cuts one that lies in a frame with square corners, which cuts it too", async () => {
    const wide = await cut("0px", (from, picture) => {
      const [x, y, width, height] = picture.box;
      const wider = { ...picture, box: [x - 5, y, width + 10, height] as Rect };
      return from.box([0, 0, 40, 40], { look: { "overflow-x": "hidden" } }, [wider]);
    });
    expect(frame(wide.children[0]).clips).toBe(true);
    expect(wide.clips).toBe(true);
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

describe("a shadow inside a box with a border", () => {
  it("is as much wider as the border, which Figma draws over it", async () => {
    const from = page();
    const sides = ["top", "right", "bottom", "left"].map((side) => ({
      [`border-${side}-style`]: "solid",
      [`border-${side}-width`]: "1px",
    }));
    const look = { ...fill, "box-shadow": "rgb(255, 255, 255) 0px 1px 0px 0px inset" };
    const lined = Object.assign({}, look, ...sides);
    const shadowOf = async (look: Drawn["look"]) =>
      (await layersOf(from, from.box([0, 0, 40, 20], { look }))).kit.shadows;
    expect(await shadowOf(look)).toMatchObject([{ inner: true, y: 1, spread: 0 }]);
    expect(await shadowOf(lined)).toMatchObject([{ inner: true, y: 1, spread: 1 }]);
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

  it("have a box where a line goes round some of them", async () => {
    const from = page();
    const line = { "outline-style": "solid", "outline-width": "3px" };
    const look = { display: "inline", ...line, "outline-color": "rgb(0, 0, 255)" };
    const link = from.box([24, 1, 30, 17], { look }, [from.text("now", [24, 1, 30])]);
    const root = from.box([0, 0, 60, 20], {}, [from.text("Pay ", [0, 1, 24]), link]);
    const { kit } = await layersOf(from, root);
    expect(kit.children.map(({ kind }) => kind)).toEqual(["text", "frame"]);
    expect(JSON.stringify(kit)).toContain('"weight":3,"align":"OUTSIDE"');
  });

  it("are shared out between their lines as the sheet says, where they can break", async () => {
    const from = page();
    const look = { "text-wrap-style": "balance" };
    const line = (y: number, width: number): Rect => [0, y, width, 17];
    const title = from.box([0, 0, 200, 40], { look: { ...look, "said-width": "200px" } }, [
      {
        ...from.text("A heading that needs two", [0, 1, 110]),
        lines: [line(1, 110), line(21, 90)],
      },
    ]);
    const tag = from.box([0, 40, 24, 20], { look }, [from.text("New", [0, 41, 24])]);
    const row = from.box([0, 40, 60, 20], { look: { ...flex, ...fill } }, [tag]);
    const { kit } = await layersOf(from, from.box([0, 0, 200, 60], {}, [title, row]));
    expect(kit.children[0]).toMatchObject({ kind: "text", lines: 2, wrap: "BALANCE" });
    const [short] = frame(kit.children[1]).children;
    expect(short).toMatchObject({ kind: "text", across: "HUG" });
    expect(short).not.toHaveProperty("wrap");
  });

  it("are underlined as the element says that draws the line", async () => {
    const from = page();
    const lined = {
      "text-decoration-line": "underline",
      "text-underline-offset": "4px",
      "text-decoration-thickness": "auto",
      "text-decoration-style": "dotted",
    };
    const bold = from.box([0, 1, 30, 17], { look: { display: "inline", "font-weight": "700" } }, [
      from.text("Read", [0, 1, 30]),
    ]);
    const link = from.box([0, 1, 60, 17], { look: { display: "inline", ...lined } }, [
      from.text(" more", [30, 1, 30]),
    ]);
    const under = (kid: RawKid) => ({ ...(kid as RawText), lined: link.key });
    const kids = [{ ...bold, kids: bold.kids.map(under) }, ...link.kids.map(under)];
    const { kit } = await layersOf(from, from.box([0, 0, 90, 20], {}, [{ ...link, kids }]));
    const [text] = kit.children;
    const runs = text?.kind === "text" ? text.runs : [];
    expect(runs.map(({ underline, underlined }) => [underline, underlined])).toEqual([
      [true, { offset: 4, style: "DOTTED" }],
      [true, { offset: 4, style: "DOTTED" }],
    ]);
  });

  it("in a field of one line have the font's own line, whatever the sheet says", async () => {
    const from = page();
    const field = { text: "Porto", placeholder: false, width: 36, height: 17 };
    const fieldOf = async (tag: string) => {
      const look = { ...fill, "line-height": "20px" };
      const { kit } = await layersOf(from, from.box([0, 0, 200, 40], { look }, [], { tag, field }));
      return kit.children[0];
    };
    const line = (node: KitNode | undefined) => node?.kind === "text" && node.runs[0]?.line;
    expect(line(await fieldOf("input"))).toBeUndefined();
    expect(line(await fieldOf("textarea"))).toBe(20);
  });

  it("in an empty field are there only where its sheet shows them", async () => {
    const field = { text: "Name", placeholder: true, width: 36, height: 17 };
    const drawn = async (color: string) => {
      const from = page();
      const box = from.box([0, 0, 200, 40], { look: fill }, [], { tag: "input", field });
      return (await layersOf(from, from.hint(box, { color }))).kit;
    };
    expect((await drawn("rgb(9, 9, 9)")).children).toHaveLength(1);
    expect((await drawn("rgba(0, 0, 0, 0)")).children).toEqual([]);
  });

  it("keep their side and how see-through they are when what is around them is no layer", async () => {
    const from = page();
    const shy = from.box([0, 0, 100, 20], { look: { opacity: "0.5", "text-align": "right" } }, [
      from.text("Later", [68, 1, 32]),
    ]);
    const below = from.box([0, 24, 100, 20], { look: fill });
    const { kit } = await layersOf(from, from.box([0, 0, 100, 44], {}, [shy, below]));
    expect(kit.children[0]).toMatchObject({ kind: "text", align: "RIGHT", opacity: 0.5 });
  });

  it("lie on a box of their own on each line that a mark runs over", async () => {
    const from = page();
    const words = {
      ...from.text("one two", [60, 1, 30]),
      lines: [[60, 1, 30, 17] as Rect, [0, 21, 30, 17] as Rect],
      broken: ["one ", "two"],
    };
    const mark = {
      ...from.box([0, 0, 90, 40], { look: { display: "inline", ...fill } }, [words]),
      pieces: [[60, 0, 30, 18] as Rect, [0, 20, 30, 18] as Rect],
    };
    const { kit } = await layersOf(from, from.box([0, 0, 90, 40], {}, [mark]));
    const texts = (node: KitNode): string[] =>
      node.kind === "text"
        ? [node.runs.map(({ text }) => text).join("")]
        : node.kind === "frame"
          ? node.children.flatMap(texts)
          : [];
    expect(texts(kit).sort()).toEqual(["one", "two"]);
  });

  it("stay one text where a mark has several boxes on one line, as in a sentence that reads by itself", async () => {
    const from = page();
    const words = from.text("Ana approved", [0, 1, 80]);
    const mark = {
      ...from.box([0, 0, 80, 18], { look: { display: "inline", ...fill } }, [words]),
      pieces: [[0, 0, 24, 18] as Rect, [24, 0, 56, 18] as Rect],
    };
    const { kit } = await layersOf(from, from.box([0, 0, 90, 20], {}, [mark]));
    const [kid] = kit.children;
    expect(kit.children).toHaveLength(1);
    expect(kid).toMatchObject({ children: [{ runs: [{ text: "Ana approved" }] }] });
  });
});

it("words that a sheet writes end in dots where they don't fit", async () => {
  const from = page();
  const look = { "overflow-x": "clip", "text-overflow": "ellipsis", "white-space": "pre" };
  const about = {
    box: [0, 0, 40, 20] as const,
    words: { text: "photos/2026", lines: [[0, 1, 78, 17]] as const },
  };
  const root = from.before(from.box([0, 0, 90, 20], { look: fill }), about, look);
  const { kit } = await layersOf(from, root);
  expect(kit.children).toHaveLength(1);
  expect(kit.children[0]).toMatchObject({ kind: "text", width: 40, cut: 1 });
});

describe("a drawing", () => {
  const ink = { fill: "none", stroke: "rgb(0, 0, 255)", "stroke-width": "2px" };
  const drawn = async (shape: (from: SmallPage) => RawBox["kids"], more: Drawn["look"] = {}) => {
    const from = page();
    const look = { "overflow-x": "hidden", ...more };
    const svg = from.box([10, 10, 20, 20], { look }, [], { tag: "svg", slot: "drawing" });
    const root = from.box([0, 0, 40, 40], {}, [{ ...svg, kids: shape(from) }]);
    const { kit, odd } = await layersOf(from, root);
    const [drawing] = kit.children;
    return { drawing: frame(drawing), odd };
  };

  it("has its lines as one layer when they are drawn alike", async () => {
    const { drawing } = await drawn((from) => [
      from.shape("M2 2L18 2", [10, 10], ink),
      from.shape("M2 9L18 9", [10, 10], ink),
      from.shape("M2 16L18 16", [10, 10], { ...ink, stroke: "rgb(255, 0, 0)" }),
    ]);
    expect(drawing.children.map((child) => child.kind === "vector" && child.paths.length)).toEqual([
      ...[2, 1],
    ]);
    expect(drawing.clips).toBeUndefined();
  });

  it("lies on its own ground, and is cut at its round corners", async () => {
    const full = (from: SmallPage) => [from.shape("M0 0H20V20H0Z", [0, 0], ink)];
    const plain = await drawn(full);
    expect(plain.drawing.fills).toBeUndefined();
    const { drawing } = await drawn(full, {
      ...{ ...fill, "overflow-x": "hidden", "border-top-left-radius": "8px" },
    });
    expect(drawing).toMatchObject({ clips: true, radius: [8, 0, 0, 0] });
    expect(drawing.fills).toHaveLength(1);
    expect(drawing.children).toMatchObject([{ kind: "frame", children: [{ kind: "vector" }] }]);
  });

  it("has a fill and a line of its own where only the line stays open", async () => {
    const blue = { fill: "rgb(0, 0, 255)" };
    const shown = async (path: string) => {
      const { drawing } = await drawn((from) => [from.shape(path, [0, 0], { ...ink, ...blue })]);
      return drawing.children.map((one) =>
        one.kind === "vector"
          ? [one.paths[0]?.data, one.fills !== undefined, one.stroke !== undefined]
          : one.kind,
      );
    };
    expect(await shown("M0 0H20V20Z")).toEqual([["M 0 0 L 20 0 L 20 20 Z", true, true]]);
    expect(await shown("M0 0H20V20")).toEqual([
      ["M 0 0 L 20 0 L 20 20 Z", true, false],
      ["M 0 0 L 20 0 L 20 20", false, true],
    ]);
    // Dots are lines without a length, and have no inside.
    expect(await shown("M2 2h.01M9 9h.01")).toEqual([
      ["M 0 0 L 0.01 0 M 7 7 L 7.01 7", false, true],
    ]);
  });

  it("is cut off at its edge like on the page", async () => {
    const wide = (from: SmallPage) => [from.shape("M-9 5L40 5", [10, 10], ink)];
    expect((await drawn(wide)).drawing.clips).toBe(true);
    expect((await drawn(wide, { "overflow-x": "visible" })).drawing.clips).toBeUndefined();
  });

  it("has a frame where a rectangle cuts some of it, and can't be cut to another shape", async () => {
    const cut = (...clips: NonNullable<RawShape["clips"]>) =>
      drawn((from) => [from.shape("M0 5L20 5", [10, 10], ink, { clips })]);
    const { drawing, odd } = await cut([14, 10, 12, 20]);
    expect(drawing.children[0]).toMatchObject({
      kind: "frame",
      x: 4,
      y: 0,
      width: 12,
      clips: true,
    });
    expect(odd).toEqual([]);
    expect((await cut([10, 10, 20, 20])).drawing.children[0]?.kind).toBe("vector");
    // One rectangle in another leaves what is in both.
    const both = await cut([14, 10, 12, 20], [10, 10, 10, 20]);
    expect(both.drawing.children[0]).toMatchObject({ x: 4, width: 6, clips: true });
    expect((await cut("strange")).odd).toEqual(["a clip path"]);
  });

  it("has a mask where other shapes cut it, or a drawing hides it where that is dark", async () => {
    const line = (from: SmallPage, more: Partial<RawShape>) => [
      from.shape("M0 5L20 5", [10, 10], ink, more),
    ];
    const round = {
      data: "M0 0L20 0L10 20Z",
      matrix: [1, 0, 0, 1, 10, 10],
      rule: "NONZERO",
    } as const;
    const cut = await drawn((from) => line(from, { clips: [{ shapes: [round] }] }));
    expect(cut.odd).toEqual([]);
    expect(cut.drawing.children[0]).toMatchObject({
      kind: "frame",
      children: [
        { kind: "vector", masks: "ALPHA", paths: [{ data: "M 0 0 L 20 0 L 10 20 Z" }] },
        { kind: "frame", children: [{ kind: "vector" }] },
      ],
    });

    const white = { fill: "rgb(255, 255, 255)" };
    const all = (from: SmallPage) => from.shape("M0 0H20V20H0Z", [10, 10], white);
    const gap = (from: SmallPage) =>
      from.shape("M4 0L4 20", [10, 10], { ...ink, stroke: "rgb(0, 0, 0)" });
    const masked = await drawn((from) =>
      line(from, { mask: { key: "1", kids: [all(from), gap(from)] } }),
    );
    expect(masked.drawing.children[0]).toMatchObject({
      children: [
        {
          kind: "frame",
          name: "mask",
          masks: "LUMINANCE",
          children: [{ fills: [{}] }, { stroke: {} }],
        },
        { kind: "frame" },
      ],
    });
    // One that is light all over hides nothing.
    const open = await drawn((from) => line(from, { mask: { key: "1", kids: [all(from)] } }));
    expect(open.drawing.children[0]?.kind).toBe("vector");
    // And one with nothing in it hides all, as an empty pie does.
    const shut = await drawn((from) => [
      ...line(from, { mask: { key: "1", kids: [] } }),
      from.shape("M0 0L20 0", [10, 10], ink),
    ]);
    expect(shut.drawing.children).toHaveLength(1);
  });

  it("has its words cut like its shapes", async () => {
    const words = (from: SmallPage, more: Pick<RawShape, "clips">) => [
      from.label("28", [12, 12, 16, 16], { fill: "rgb(0, 0, 255)" }, more),
    ];
    const half = await drawn((from) => words(from, { clips: [[10, 10, 20, 10]] }));
    expect(half.drawing.children[0]).toMatchObject({
      ...{ kind: "frame", clips: true, height: 10 },
      children: [{ kind: "frame", children: [{ kind: "text" }] }],
    });
    const wave = (matrix: RawShape["matrix"]) => ({
      shapes: [{ data: "M0 0L20 5V20H0Z", matrix, rule: "NONZERO" as const }],
    });
    // What two clip paths leave is what a mask in the frame of another lets through.
    const twice = await drawn((from) =>
      words(from, { clips: [wave([1, 0, 0, 1, 10, 10]), wave([1, 0, 0, 1, 10, 15])] }),
    );
    expect(twice.odd).toEqual([]);
    expect(twice.drawing.children[0]).toMatchObject({
      kind: "frame",
      children: [{ masks: "ALPHA" }, { kind: "frame" }],
    });
    expect((await drawn((from) => words(from, {}))).drawing.children[0]?.kind).toBe("text");
  });

  it("has a ring only as far as its first dash goes", async () => {
    const ring = "M20 10A10 10 0 1 1 0 10A10 10 0 1 1 20 10Z";
    const dashes = { pattern: [Math.PI * 10, 100], offset: 0 };
    const { drawing } = await drawn((from) => [from.shape(ring, [10, 10], ink, { dashes })]);
    expect(drawing.children[0]).toMatchObject({
      ...{ x: 0, width: 20 },
      ...{ y: expect.closeTo(10, 1), height: expect.closeTo(10, 1) },
    });
  });
});

it("things that pass before and behind something are layers beside it", async () => {
  const from = page();
  const at = (level: string, box: Rect) =>
    from.box(box, { look: { ...fill, position: "absolute", "z-index": level } });
  const [behind, before] = [at("-1", [20, 0, 20, 20]), at("1", [20, 40, 20, 20])];
  const ring = from.box([0, 0, 60, 60], { look: { position: "absolute" } }, [behind, before]);
  const middle = from.box([15, 15, 30, 30], { look: { ...fill, position: "relative" } });
  const { kit } = await layersOf(from, from.box([0, 0, 60, 60], { look: fill }, [ring, middle]));
  expect(kit.children.map(({ y }) => y)).toEqual([0, 15, 40]);
  // Without anything in the middle they stay together.
  const alone = await layersOf(from, from.box([0, 0, 60, 60], { look: fill }, [ring]));
  expect(alone.kit.children).toHaveLength(1);
});

it("words that are positioned lie over a bar that comes before them", async () => {
  const kinds = async (look: Drawn["look"]) => {
    const from = page();
    const bar = from.box([0, 2, 30, 16], { look: { ...fill, position: "absolute" } });
    const words = from.box([10, 1, 24, 17], { look: { display: "inline", ...look } }, [
      from.text("1,200", [10, 1, 24]),
    ]);
    const { kit } = await layersOf(from, from.box([0, 0, 40, 20], { look: fill }, [bar, words]));
    return kit.children.map(({ kind }) => kind);
  };
  expect(await kinds({ position: "relative" })).toEqual(["rect", "text"]);
  expect(await kinds({})).toEqual(["text", "rect"]);
});

describe("a box that is turned", () => {
  const side = Math.SQRT1_2;
  const turned = { matrix: [side, side, -side, side], size: [10, 10] } as const;

  it("is a shape as it stands there, when nothing is in it", async () => {
    const from = page();
    const diamond = from.box([3, 3, 14.142, 14.142], { look: fill }, [], { turned });
    const { kit, odd } = await layersOf(from, from.box([0, 0, 40, 20], {}, [diamond]));
    const vector = JSON.stringify(kit).match(/M [^"]*Z/)?.[0] ?? "";
    const corners = vector.match(/-?[\d.]+ -?[\d.]+/g)?.map((pair) => pair.split(" ").map(Number));
    expect(corners?.map((corner) => corner.map(Math.round))).toEqual([
      ...[
        [7, 0],
        [14, 7],
        [7, 14],
        [0, 7],
      ],
    ]);
    expect(odd).toEqual([]);
  });

  it("has a line on one side as a strip that is turned with it", async () => {
    const from = page();
    const line = { "border-left-style": "solid", "border-left-width": "2px" };
    const look = { ...line, "border-left-color": "rgb(0, 0, 255)" };
    const leaning = { matrix: [1, 0, 0.5, 1], size: [20, 10] } as const;
    const root = from.box([0, 0, 40, 20], { look: fill }, [
      from.box([0, 0, 25, 10], { look }, [], { turned: leaning }),
    ]);
    const { kit, odd } = await layersOf(from, root);
    expect(JSON.stringify(kit)).toContain("M 0 0 L 2 0 L 7 10 L 5 10 Z");
    expect(odd).toEqual([]);
  });

  it("can't be shown with words in it", async () => {
    const from = page();
    const root = from.box([0, 0, 40, 40], {}, [
      from.box([0, 0, 30, 30], { look: fill }, [from.text("New", [5, 5, 20])], { turned }),
    ]);
    expect((await layersOf(from, root)).odd).toEqual(["turned words"]);
  });

  it("has what is turned back in it over its shape, as it lies there", async () => {
    const from = page();
    const dot = from.box([8, 8, 4, 4], { look: fill });
    const diamond = from.box([3, 3, 14.142, 14.142], { look: fill }, [dot], { turned });
    const { kit, odd } = await layersOf(from, from.box([0, 0, 40, 20], {}, [diamond]));
    const [frame] = kit.children;
    expect(frame).toMatchObject({ kind: "frame", x: 3, y: 3 });
    expect(frame?.kind === "frame" && [frame.fills, frame.children]).toMatchObject([
      undefined,
      [{ name: "surface" }, { kind: "rect", x: 5, y: 5, width: 4, height: 4 }],
    ]);
    expect(odd).toEqual([]);
  });

  it("is no layer when it shows nothing and holds one thing", async () => {
    const from = page();
    const dot = from.box([8, 8, 4, 4], { look: fill });
    const around = from.box([3, 3, 14.142, 14.142], {}, [dot], { turned });
    const { kit } = await layersOf(from, from.box([0, 0, 40, 20], { look: fill }, [around]));
    expect(kit.children).toMatchObject([{ kind: "rect", x: 8, y: 8 }]);
  });

  it("cuts its content off along its own sides", async () => {
    const from = page();
    const cutting = (matrix: Turned["matrix"], size: Turned["size"]) => {
      const long = from.box([0, 0, 40, 4], { look: fill });
      const look = { ...fill, "overflow-x": "hidden" };
      return from.box([0, 0, 20, 10], { look }, [long], { turned: { matrix, size } });
    };
    const inside = async (box: RawBox) => {
      const { kit } = await layersOf(from, from.box([0, 0, 60, 60], { look: fill }, [box]));
      const [frame] = kit.children;
      return frame?.kind === "frame" ? frame.children[1] : undefined;
    };
    const flipped = await inside(cutting([1, 0, 0, -1], [20, 10]));
    expect(flipped).toMatchObject({ name: "content", clips: true, width: 20, height: 10 });
    const askew = await inside(cutting([1, 0, 0.5, 1], [15, 10]));
    expect(askew?.kind === "frame" && askew.children[0]).toMatchObject({ masks: "ALPHA" });
  });

  it("is cut to a shape that is turned with it", async () => {
    const from = page();
    const look = { ...fill, "clip-path": "polygon(0% 0%, 100% 0%, 100% 100%)" };
    const root = from.box([0, 0, 40, 20], { look: fill }, [
      from.box([0, 0, 20, 10], { look }, [], { turned: { matrix: [1, 0, 0, -1], size: [20, 10] } }),
    ]);
    expect(JSON.stringify((await layersOf(from, root)).kit)).toContain("M 0 10 L 20 10 L 20 0 Z");
  });
});

describe("a box that is made smaller", () => {
  it("has smaller letters, corners and paddings than its sheet says", async () => {
    const from = page();
    const look = { ...fill, ...flex, ...pads(4, 8), "border-top-left-radius": "8px" };
    const root = from.box([0, 0, 40, 14], { look }, [from.text("Save", [4, 2, 16, 8.5])]);
    const drafted = await layersOf(from, root, { scales: { [root.key]: 0.5 } });
    expect(drafted.kit).toMatchObject({ layout: { padding: [2, 4, 2, 4] }, radius: [4, 0, 0, 0] });
    const [text] = drafted.kit.children;
    expect(text?.kind === "text" && text.runs[0]).toMatchObject({ size: 7, line: 10 });
  });
});

describe("an element that is hidden in part", () => {
  const fade = {
    "mask-image": "linear-gradient(to right, rgb(0, 0, 0) 60%, rgba(0, 0, 0, 0))",
  };
  const hidden = async (look: Drawn["look"], inner: Drawn["look"] = {}) => {
    const from = page();
    const kid = from.box([0, 0, 60, 20], { look: { ...fill, ...inner } });
    const own = from.box([0, 0, 40, 20], { look: { ...fill, opacity: "0.5", ...look } }, [kid]);
    const { kit, odd } = await layersOf(from, from.box([0, 0, 90, 20], { look: flex }, [own]));
    return { pane: frame(kit.children[0]), odd };
  };

  it("lies over its mask, in a frame that has its place in the row", async () => {
    const { pane, odd } = await hidden(fade);
    expect(odd).toEqual([]);
    expect(pane).toMatchObject({
      ...{ width: 40, height: 20, opacity: 0.5 },
      children: [
        { kind: "rect", name: "mask", masks: "ALPHA", width: 40, hold: ["STRETCH", "STRETCH"] },
        { kind: "frame", fills: [{ kind: "solid" }], hold: ["STRETCH", "STRETCH"] },
      ],
    });
    expect(pane).not.toHaveProperty("fills");
    expect(pane.children[1]).not.toHaveProperty("opacity");
  });

  it("is in a frame of its own when it cuts something off, for no mask hides one that does", async () => {
    const { pane } = await hidden({ ...fade, "overflow-x": "hidden" });
    expect(pane.children[1]).toMatchObject({
      kind: "frame",
      children: [{ kind: "frame", name: "content", clips: true }],
    });
    expect(pane.children[1]).not.toHaveProperty("clips");
  });

  it("is cut by a frame where a rectangle is left of it, and by a mask where another shape is", async () => {
    const half = await hidden({ "clip-path": "inset(0px 50% 0px 0px)" });
    expect(half.pane).toMatchObject({ clips: true, width: 20 });
    const { pane, odd } = await hidden({ "clip-path": "polygon(50% 0%, 100% 100%, 0% 100%)" });
    expect(odd).toEqual([]);
    expect(pane.children[0]).toMatchObject({
      ...{ kind: "vector", masks: "ALPHA", width: 40 },
      paths: [{ data: "M 20 0 L 40 20 L 0 20 Z" }],
    });
  });

  it("cuts what sticks out of its box, and is no layer where nothing does", async () => {
    const cut = async (width: number) => {
      const from = page();
      const kid = from.box([0, 0, width, 20], { look: fill });
      const look = { ...fill, "clip-path": "inset(-16px 0px)" };
      const zoomed = from.box([0, 0, 40, 20], { look }, [kid]);
      const { kit } = await layersOf(from, from.box([0, 0, 90, 20], {}, [zoomed]));
      return frame(kit.children[0]);
    };
    expect(await cut(60)).toMatchObject({ clips: true, y: -16, width: 40, height: 52 });
    expect((await cut(40)).clips).toBeUndefined();
  });

  it("isn't there at all when nothing of it is let through", async () => {
    const from = page();
    const none = "linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))";
    const gone = from.box([0, 0, 40, 20], { look: { ...fill, "mask-image": none } });
    expect((await layersOf(from, from.box([0, 0, 90, 20], {}, [gone]))).kit.children).toEqual([]);
  });
});

describe("the line under a row of a table", () => {
  const row = async (look?: Drawn["look"]) => {
    const from = page();
    const line = { "border-bottom-style": "solid", "border-bottom-width": "1px" };
    const cell = from.box([0, 0, 40, 20], { look: { display: "table-cell", ...look } }, [
      from.text("Paid", [0, 1, 24]),
    ]);
    const root = from.box([0, 0, 40, 21], { look: { display: "table-row", ...line } }, [cell]);
    return (await layersOf(from, root)).kit;
  };
  it("is the line of the row, unless a cell has a ground that would cover it", async () => {
    expect((await row()).stroke).toMatchObject({ weight: [0, 0, 1, 0] });
    const kit = await row(fill);
    expect(kit.stroke).toBeUndefined();
    expect(kit.children.at(-1)).toMatchObject({
      ...{ kind: "rect", name: "line", hold: ["STRETCH", "STRETCH"] },
      stroke: { weight: [0, 0, 1, 0] },
    });
  });
});

describe("the shadow of a box without a fill", () => {
  const shadowed = async (shadow: string, more: Drawn["look"] = {}) => {
    const from = page();
    const look = { "box-shadow": shadow, "border-top-left-radius": "4px", ...more };
    const { kit, odd } = await layersOf(from, from.box([0, 0, 40, 20], { look }));
    expect(odd).toEqual([]);
    return kit;
  };

  it("comes from a plate that a mask hides, for in Figma it would be one of what is in the box", async () => {
    const kit = await shadowed("rgba(0, 0, 0, 0.3) 0px 2px 8px 1px");
    expect(kit).not.toHaveProperty("shadows");
    const [shadow] = kit.children;
    expect(frame(shadow)).toMatchObject({
      ...{ name: "shadow", x: 0, y: 0, width: 40, height: 20 },
      children: [
        { kind: "vector", masks: "ALPHA", x: -16, y: -16, width: 72, height: 52 },
        { kind: "rect", radius: [4, 0, 0, 0], shadows: [{ y: 2, blur: 8, spread: 1 }] },
      ],
    });
    const [mask] = frame(shadow).children;
    expect(mask).toMatchObject({ paths: [{ rule: "EVENODD" }] });
  });

  it("inside it is a soft frame round a hole", async () => {
    const line = Object.fromEntries(
      ["top", "right", "bottom", "left"].flatMap((side) => [
        [`border-${side}-width`, "1px"],
        [`border-${side}-style`, "solid"],
      ]),
    );
    const kit = await shadowed("rgba(0, 0, 0, 0.3) 0px 2px 8px 0px inset", line);
    expect(frame(kit.children[0])).toMatchObject({
      name: "shadow",
      children: [
        { kind: "vector", masks: "ALPHA", x: 1, y: 1, width: 38, height: 18 },
        {
          kind: "vector",
          blur: 8,
          fills: [{ color: [0, 0, 0, 0.3] }],
          paths: [{ rule: "EVENODD" }],
        },
      ],
    });
  });
});

describe("a filter", () => {
  const glow = "drop-shadow(rgb(0, 0, 255) 0px 0px 5px)";

  it("gives a box a shadow or a blur, and one that only wraps another gives them to that", async () => {
    const from = page();
    const lamp = from.box([10, 0, 20, 20], { look: { ...fill, filter: glow } });
    const wrap = from.box([40, 0, 20, 20], { look: { filter: "blur(3px)" } }, [
      from.box([40, 0, 20, 20], { look: fill }),
    ]);
    const { kit, odd } = await layersOf(from, from.box([0, 0, 90, 20], {}, [lamp, wrap]));
    expect(odd).toEqual([]);
    expect(kit.children).toMatchObject([
      { kind: "rect", drops: [{ blur: 10, color: [0, 0, 1, 1] }] },
      { kind: "rect", fills: [{}], blur: 6 },
    ]);
  });

  it("changes the colours of all that is in it, words and pictures too", async () => {
    const from = page();
    const words = from.box([0, 0, 32, 20], { look: { color: "rgb(0, 0, 255)" } }, [
      from.text("Sold", [0, 1, 32]),
    ]);
    const photo = from.box([40, 0, 20, 20], {}, [], { tag: "img", image: "data:image/png,x" });
    const sold = from.box([0, 0, 60, 20], { look: { filter: "grayscale(1)" } }, [words, photo]);
    const root = from.box([0, 0, 90, 20], {}, [sold, from.box([70, 0, 20, 20], { look: fill })]);
    const { kit, pictures, odd } = await layersOf(from, root);
    expect(odd).toEqual([]);
    const grey = [0.0722, 0.0722, 0.0722, 1];
    expect(frame(kit.children[0]).children[0]).toMatchObject({ runs: [{ fill: { color: grey } }] });
    expect(kit.children[1]).toMatchObject({ fills: [{ color: [0, 0, 1, 1] }] });
    expect(pictures).toMatchObject([{ filter: "grayscale(1)", width: 20 }]);
  });

  it("isn't needed for an opacity that is another by night: the colours have that in them", async () => {
    const from = page();
    const glow = (day: string, night: string) =>
      from.box([0, 0, 40, 20], {
        look: { ...fill, opacity: day },
        night: { opacity: night },
      });
    const { kit } = await layersOf(from, from.box([0, 0, 90, 20], {}, [glow("0.25", "0.5")]));
    expect(kit.children[0]).toMatchObject({
      fills: [{ color: [0, 0, 1, 0.25], variable: "mixed-0000ff40-0000ff80" }],
    });
    expect(kit.children[0]).not.toHaveProperty("opacity");
    const same = await layersOf(from, from.box([0, 0, 90, 20], {}, [glow("0.5", "0.5")]));
    expect(same.kit.children[0]).toMatchObject({ opacity: 0.5, fills: [{ color: [0, 0, 1, 1] }] });
  });

  it("on a group of a drawing is one of a frame with its shapes", async () => {
    const from = page();
    const svg = from.box([0, 0, 20, 20], {}, [], { tag: "svg" });
    const group = from.box([0, 0, 20, 20], { look: { filter: "blur(2px)" } });
    const line = (y: number, within: string[]) =>
      from.shape(`M0 ${y}H20V${y + 2}H0Z`, [0, 0], fill, { within });
    const kids = [line(0, []), line(5, [group.key]), line(10, [group.key]), line(15, [])];
    const { kit } = await layersOf(from, from.box([0, 0, 90, 20], {}, [{ ...svg, kids }]));
    expect(frame(kit.children[0]).children).toMatchObject([
      { kind: "vector" },
      { kind: "frame", blur: 4, children: [{ kind: "vector" }, { kind: "vector" }] },
      { kind: "vector" },
    ]);
  });
});

describe("what Figma has nothing for", () => {
  it("is said, so that the component is left out", async () => {
    const from = page();
    const canvas = from.box([0, 0, 40, 20], { look: fill }, [], { tag: "canvas" });
    const slider = from.box([0, 0, 40, 20], { look: fill }, [], {
      ...{ tag: "input", odd: ["a control that the browser draws"] },
    });
    const { odd } = await layersOf(
      from,
      from.box([0, 0, 40, 20], { look: { filter: "hue-rotate(90deg)" } }, [canvas, slider]),
    );
    expect(odd.sort()).toEqual(["a canvas", "a control that the browser draws", "a filter"]);
  });
});

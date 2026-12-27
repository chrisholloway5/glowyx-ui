import { describe, expect, it } from "vitest";
import type { KitFrame, KitNode } from "../../apps/figma/src/kit.ts";
import { familyOf } from "./draft.ts";
import type { RawBox } from "./page/read.ts";
import { type Drawn, layersOf, SmallPage } from "./small-page.ts";
import { unfit } from "./unfit.ts";

const fill = { "background-color": "rgb(0, 0, 255)" };
const textsOf = (node: KitNode): string[] =>
  node.kind === "text"
    ? [node.runs.map(({ text }) => text).join("")]
    : node.kind === "frame"
      ? node.children.flatMap(textsOf)
      : [];
const only = (kit: KitFrame) => {
  expect(kit.children).toHaveLength(1);
  return kit.children[0];
};

it.each([
  ["Inter", "sans"],
  ['"Source Serif 4"', "serif"],
  ['"JetBrains Mono", monospace', "mono"],
  ['Charter, "Bitstream Charter", Cambria, serif', "serif"],
  ['Monaco, "Lucida Console", monospace', "mono"],
  ['"Gill Sans", Candara, sans-serif', "sans"],
  ['"Microsoft Sans Serif"', "sans"],
])("%s is a %s font", (css, kind) => {
  expect(familyOf(css)).toBe(kind);
});

describe("the marks round a quotation", () => {
  const quoted = async (look: Drawn["look"] = {}) => {
    const from = new SmallPage();
    const quote = from.box([0, 0, 80, 20], { look: fill }, [from.text("Tide", [8, 1, 30])]);
    const about = {
      box: [0, 1, 8, 17] as const,
      words: { text: "“", lines: [[0, 1, 8, 17]] as const },
    };
    return layersOf(from, from.before(quote, about, { display: "inline", ...look }));
  };

  it("are part of its words, so that they stay beside them when a designer writes others", async () => {
    const { kit } = await quoted();
    expect(textsOf(kit)).toEqual(["“Tide"]);
  });

  it("are a text of their own when they are larger", async () => {
    const { kit } = await quoted({ "font-size": "28px" });
    expect(textsOf(kit).sort()).toEqual(["Tide", "“"]);
  });
});

it("a block whose first line stands further in has a text for each line", async () => {
  const from = new SmallPage();
  const words = {
    ...from.text("One two three", [0, 1, 50]),
    lines: [
      [20, 1, 40, 17],
      [0, 21, 50, 17],
    ],
    broken: ["One", "two three"],
  } as ReturnType<SmallPage["text"]>;
  const { kit } = await layersOf(
    from,
    from.box([0, 0, 60, 40], { look: { ...fill, "text-indent": "20px" } }, [words]),
  );
  expect(textsOf(kit)).toEqual(["One", "two three"]);
  const [first, second] = kit.children;
  // A frame holds the first line there, since the two don't begin at one place.
  expect(first).toMatchObject({ kind: "frame", x: 0, children: [{ kind: "text", x: 20 }] });
  expect(second).toMatchObject({ kind: "text", x: 0 });
});

describe("letters with a line round them", () => {
  const letters = async (look: Drawn["look"]) => {
    const from = new SmallPage();
    const line = {
      "-webkit-text-stroke-width": "4px",
      "-webkit-text-stroke-color": "rgb(255, 0, 0)",
      "-webkit-text-fill-color": "rgb(255, 255, 255)",
    };
    const box = from.box([0, 0, 60, 20], { look: { ...fill, ...line, ...look } }, [
      from.text("Tide", [0, 1, 30]),
    ]);
    return only((await layersOf(from, box)).kit);
  };

  it("have it over their own colour", async () => {
    const node = await letters({});
    expect(node).toMatchObject({ kind: "text", stroke: { weight: 4, align: "CENTER" } });
    expect(node).toMatchObject({ runs: [{ fill: { color: [1, 1, 1, 1] } }] });
  });

  it("have half of it, outside them, where the letters are painted over it", async () => {
    const node = await letters({ "paint-order": "stroke" });
    expect(node).toMatchObject({ stroke: { weight: 2, align: "OUTSIDE" } });
  });
});

describe("letters that a background shows through", () => {
  const through = async (image: string, words: Drawn["look"] = {}) => {
    const from = new SmallPage();
    const look = {
      "background-image": image,
      "background-clip": "text",
      "-webkit-text-fill-color": "rgba(0, 0, 0, 0)",
    };
    const inner = from.box([20, 0, 30, 20], { look: { display: "inline", ...words } }, [
      from.text("Tide", [20, 1, 30]),
    ]);
    const box = from.box([0, 0, 100, 20], { look }, [inner]);
    return layersOf(from, box);
  };
  const across = "linear-gradient(90deg, rgb(255, 0, 0), rgb(0, 0, 255))";

  it("have the part of its gradient that lies behind them, and the box has none", async () => {
    const { kit } = await through(across, { "-webkit-text-fill-color": "rgba(0, 0, 0, 0)" });
    expect(kit.fills).toBeUndefined();
    const text = only(kit);
    if (text?.kind !== "text") throw new Error("no text");
    const [run] = text.runs;
    if (run?.fill.kind !== "linear") throw new Error("no gradient");
    const [[scale, , from]] = run.fill.transform;
    expect(from).toBeCloseTo(text.x / 100);
    expect(scale).toBeCloseTo(text.width / 100);
  });

  it("keep a colour of their own", async () => {
    const { kit } = await through(across, { "-webkit-text-fill-color": "rgb(255, 255, 255)" });
    expect(only(kit)).toMatchObject({ runs: [{ fill: { color: [1, 1, 1, 1] } }] });
  });

  it("keep their colour where there is none", async () => {
    const { kit, odd } = await through("none", { "-webkit-text-fill-color": "rgb(255, 0, 0)" });
    expect(only(kit)).toMatchObject({ runs: [{ fill: { color: [1, 0, 0, 1] } }] });
    expect(odd).toEqual([]);
  });

  it("are named as missing where it is more than one gradient", async () => {
    const { odd } = await through(`${across}, ${across}`);
    expect(odd).toContain("letters with a background");
  });
});

describe("words that a sheet writes into a box that is cut", () => {
  it("are seen where the cut leaves them", async () => {
    const from = new SmallPage();
    const inside = from.box([0, 0, 60, 20], { look: { "clip-path": "inset(-4px)" } });
    const about = {
      box: [0, 1, 30, 17] as const,
      words: { text: "Tide", lines: [[0, 1, 30, 17]] as const },
    };
    from.before(inside, about, { display: "inline" });
    const { kit } = await layersOf(from, from.box([0, 0, 60, 20], { look: fill }, [inside]));
    expect(textsOf(kit)).toEqual(["Tide"]);
  });
});

describe("a picture that is smaller than its place", () => {
  const picture = async (look: Drawn["look"], natural: RawBox["natural"]) => {
    const from = new SmallPage();
    const raw = from.box([0, 0, 100, 60], { look }, [], { tag: "img", image: "AAAA", natural });
    return (await layersOf(from, from.box([0, 0, 100, 60], { look: fill }, [raw]))).kit;
  };

  it("keeps its size, in the middle", async () => {
    const kit = await picture({ "object-fit": "none" }, [20, 30]);
    const flat = (node: KitNode): KitNode[] =>
      node.kind === "frame" ? [node, ...node.children.flatMap(flat)] : [node];
    expect(flat(kit).some(({ width, height }) => width === 20 && height === 30)).toBe(true);
  });
});

it("a picture that isn't there is no layer, and the look is left out for it", async () => {
  const from = new SmallPage();
  const image = { tag: "img", image: "data:image/png;base64,", natural: [0, 0] } as const;
  const raw = from.box([0, 0, 40, 20], {}, [], { ...image, missing: true });
  const words = from.text("New this week", [0, 21, 90]);
  const { pictures, odd } = await layersOf(
    from,
    from.box([0, 0, 90, 40], { look: fill }, [raw, words]),
  );
  expect(pictures).toEqual([]);
  expect(unfit(odd)).toEqual(["a picture that isn't there"]);
});

it("a space that a line ends at is still one between the words", async () => {
  const from = new SmallPage();
  const part = from.box([0, 20, 40, 20], { look: { display: "inline" } }, [
    from.text("(45 g)", [0, 21, 40]),
  ]);
  const gap = { ...from.text(" ", [0, 0, 0]), lines: [] };
  const words = [from.text("Per portion", [0, 1, 70]), gap, part];
  const { kit } = await layersOf(from, from.box([0, 0, 70, 40], { look: fill }, words));
  expect(textsOf(kit)).toEqual(["Per portion (45 g)"]);
});

describe("a border that can't be seen, over a background that reaches under it", () => {
  const ringed = async (tint: string) => {
    const from = new SmallPage();
    const sides = ["top", "right", "bottom", "left"].flatMap((side) => [
      [`border-${side}-style`, "solid"],
      [`border-${side}-width`, "1px"],
      [`border-${side}-color`, "rgba(0, 0, 0, 0)"],
    ]);
    const look = {
      ...Object.fromEntries(sides),
      "background-image": `linear-gradient(${tint} 0px, ${tint} 0px), linear-gradient(90deg, rgb(0, 0, 255) 0%, rgb(255, 0, 0) 100%)`,
      "background-clip": "padding-box, border-box",
      "background-origin": "padding-box, border-box",
    };
    return (await layersOf(from, from.box([0, 0, 40, 20], { look }, [from.text("AI", [5, 1, 20])])))
      .kit;
  };

  it("is a line with the colours of what lies under it", async () => {
    const kit = await ringed("rgb(255, 255, 255)");
    expect(kit.stroke).toMatchObject({ weight: 1, align: "INSIDE", paint: { kind: "linear" } });
    expect(kit.fills).toMatchObject([{ kind: "solid", color: [1, 1, 1, 1] }]);
  });

  it("is no line where the colours shine through all of the box", async () => {
    const kit = await ringed("rgba(255, 255, 255, 0.5)");
    expect(kit.fills).toMatchObject([{ kind: "linear" }, { kind: "solid" }]);
  });
});

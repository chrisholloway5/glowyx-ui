import { describe, expect, it } from "vitest";
import type {
  ComponentNode,
  Effect,
  FrameNode,
  TextNode,
  Variable,
} from "../../../apps/figma/src/api.ts";
import { plans } from "./document.ts";
import { makeStandIn } from "./figma.ts";
import type { StandInFrame, StandInVector } from "./nodes.ts";
import { Picture } from "./picture.ts";

const INTER = { family: "Inter", style: "Regular" };
const RED = { type: "SOLID", color: { r: 1, g: 0, b: 0 } } as const;
const SHADOW: Effect = {
  type: "DROP_SHADOW",
  color: { r: 0, g: 0, b: 0, a: 0.5 },
  offset: { x: 0, y: 0 },
  radius: 4,
  spread: 2,
  visible: true,
  blendMode: "NORMAL",
};

/** A row that is as large as what is in it. */
function row() {
  const { figma, document } = makeStandIn();
  const frame = figma.createFrame();
  frame.layoutMode = "HORIZONTAL";
  frame.layoutSizingHorizontal = "HUG";
  frame.layoutSizingVertical = "HUG";
  const child = figma.createRectangle();
  frame.appendChild(child);
  return { figma, document, frame, child };
}

describe("the stand-in refuses what Figma refuses", () => {
  it("a text whose font isn't loaded", async () => {
    const { figma } = makeStandIn();
    const text = figma.createText();
    expect(() => {
      text.characters = "Save";
    }).toThrow(/unloaded font "Inter Regular"/);
    await figma.loadFontAsync(INTER);
    text.characters = "Save";
    expect(() => text.setRangeFontName(0, 4, { ...INTER, style: "Bold" })).toThrow(/unloaded/);
  });

  it("to say how a line is drawn that isn't there", async () => {
    const { figma } = makeStandIn();
    const text = figma.createText();
    await figma.loadFontAsync(INTER);
    text.characters = "Read more";
    const away = { value: 4, unit: "PIXELS" } as const;
    expect(() => text.setRangeTextDecorationOffset(0, 4, away)).toThrow(/isn't underlined/);
    text.setRangeTextDecoration(0, 4, "UNDERLINE");
    text.setRangeTextDecorationOffset(0, 4, away);
    expect(() => text.setRangeTextDecorationOffset(0, 9, away)).toThrow(/isn't underlined/);
  });

  it("a font that isn't there", async () => {
    const { figma } = makeStandIn();
    await expect(figma.loadFontAsync({ family: "Nowhere", style: "Regular" })).rejects.toThrow(
      /could not be loaded/,
    );
  });

  it("more modes, pages or variables than there may be", () => {
    const { figma } = makeStandIn({ plan: plans.starter });
    const collection = figma.variables.createVariableCollection("Colours");
    expect(() => collection.addMode("Dark")).toThrow("in addMode: Limited to 1 modes only");
    figma.createPage();
    figma.createPage();
    expect(() => figma.createPage()).toThrow(/only comes with 3 pages/);
    for (let at = 0; at < 5000; at++)
      figma.variables.createVariable(`size/${at}`, collection, "FLOAT");
    expect(() => figma.variables.createVariable("one/more", collection, "FLOAT")).toThrow(/5,000/);
  });

  it("two variables of one name, and names it can't write", () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Colours");
    figma.variables.createVariable("core/primary", collection, "COLOR");
    expect(() => figma.variables.createVariable("core/primary", collection, "COLOR")).toThrow();
    expect(() => figma.variables.createVariable("a.b", collection, "COLOR")).toThrow(/invalid/);
  });

  it("a variable offered where its type has no place, or in the same place twice", () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Theme");
    const make = (type: "COLOR" | "FLOAT" | "STRING") =>
      figma.variables.createVariable(type.toLowerCase(), collection, type);
    const [colour, size, font] = [make("COLOR"), make("FLOAT"), make("STRING")];
    expect(() => {
      colour.scopes = ["GAP"];
    }).toThrow(/no scope of a COLOR/);
    expect(() => {
      font.scopes = ["FONT_SIZE"];
    }).toThrow(/no scope of a STRING/);
    expect(() => {
      size.scopes = ["GAP", "GAP"];
    }).toThrow(/twice/);
    expect(() => {
      colour.scopes = ["ALL_FILLS", "TEXT_FILL"];
    }).toThrow(/ALL_FILLS can't stand beside/);
    colour.scopes = ["ALL_FILLS", "STROKE_COLOR"];
    size.scopes = [];
    expect([colour.scopes, size.scopes]).toEqual([["ALL_FILLS", "STROKE_COLOR"], []]);
  });

  it("a picture with more pixels on a side than it takes, or that is none", () => {
    const { figma } = makeStandIn();
    const png = (width: number, height: number) => {
      const data = new Uint8Array(33);
      data.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
      new DataView(data.buffer).setUint32(16, width);
      new DataView(data.buffer).setUint32(20, height);
      return data;
    };
    expect(figma.createImage(png(4096, 1)).hash).toBeTruthy();
    expect(() => figma.createImage(png(1, 4097))).toThrow(/too large/);
    expect(() => figma.createImage(new Uint8Array([1, 2, 3]))).toThrow(/unsupported/);
  });

  it("a part of a colour that is no part, or of what is no colour", () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Colours");
    const [blue, faint, size] = (["COLOR", "COLOR", "FLOAT"] as const).map((type, at) =>
      figma.variables.createVariable(`one/${at}`, collection, type),
    ) as [Variable, Variable, Variable];
    const set = (of: Variable, opacity: number) => () =>
      faint.setValueForMode(collection.defaultModeId, {
        color: figma.variables.createVariableAlias(of),
        opacity,
      });
    expect(set(blue, 40)).not.toThrow();
    expect(set(blue, 140)).toThrow(/0 to 100/);
    expect(set(size, 40)).toThrow(/same type/);
    expect(set(faint, 40)).toThrow(/follow itself/);
  });

  it("a page that hasn't been loaded", () => {
    const { figma } = makeStandIn();
    const page = figma.createPage();
    expect(() => page.children).toThrow(/not been explicitly loaded/);
    expect(() => page.appendChild(figma.createFrame())).toThrow(/not been explicitly loaded/);
  });

  it("a layer in the wrong place", () => {
    const { figma } = makeStandIn();
    const component = figma.createComponent();
    const frame = figma.createFrame();
    expect(() => frame.appendChild(figma.createSection())).toThrow(/section/i);
    expect(() => component.appendChild(figma.createComponent())).toThrow(/component/);
    expect(() => frame.appendChild(frame)).toThrow(/itself/);
    const set = figma.combineAsVariants([component], figma.currentPage);
    expect(() => set.appendChild(frame)).toThrow(/only have components/);
  });

  it("a set of nothing, or of what is no component", () => {
    const { figma } = makeStandIn();
    expect(() => figma.combineAsVariants([], figma.currentPage)).toThrow(/empty/);
    const frame = figma.createFrame() as unknown as ComponentNode;
    expect(() => figma.combineAsVariants([frame], figma.currentPage)).toThrow(/component/);
  });

  it("a set on one page of components that lie on another, as every new one does", async () => {
    const { figma } = makeStandIn();
    const page = figma.createPage();
    await page.loadAsync();
    const node = figma.createComponent();
    expect(() => figma.combineAsVariants([node], page)).toThrow(/same page as the parent/);
    page.appendChild(node);
    expect(figma.combineAsVariants([node], page).parent?.id).toBe(page.id);
  });

  it("the properties of a set whose variants have unequal ones or are there twice", () => {
    const { figma } = makeStandIn();
    const nodes = ["size=sm", "size=md, state=default"].map((name) => {
      const node = figma.createComponent();
      node.name = name;
      return node;
    });
    const set = figma.combineAsVariants(nodes, figma.currentPage);
    expect(() => set.componentPropertyDefinitions).toThrow(/existing errors/);
    if (nodes[1]) nodes[1].name = "size=sm";
    expect(() => set.componentPropertyDefinitions).toThrow(/existing errors/);
    if (nodes[1]) nodes[1].name = "size=md";
    expect(set.componentPropertyDefinitions).toHaveProperty("size");
  });

  it("to fill a parent without auto layout, and to hug without a layout of its own", () => {
    const { figma, child } = row();
    const loose = figma.createRectangle();
    expect(() => {
      loose.layoutSizingHorizontal = "FILL";
    }).toThrow();
    expect(() => {
      child.layoutSizingHorizontal = "HUG";
    }).toThrow();
    expect(() => {
      figma.createFrame().layoutSizingVertical = "HUG";
    }).toThrow();
  });

  it("a size of nothing, a colour from 0 to 255, and a colour of three with an opacity in it", () => {
    const { figma } = makeStandIn();
    const node = figma.createRectangle();
    expect(() => node.resize(0, 10)).toThrow();
    expect(() => {
      node.fills = [{ type: "SOLID", color: { r: 255, g: 0, b: 0 } }];
    }).toThrow(/0 to 1/);
    expect(() => {
      node.fills = [{ type: "SOLID", color: { r: 1, g: 0, b: 0, a: 1 } as never }];
    }).toThrow(/r, g, b/);
  });

  it("path data that it can't read", () => {
    const { figma } = makeStandIn();
    const node = figma.createVector();
    const draw = (data: string) => () => {
      node.vectorPaths = [{ windingRule: "NONZERO", data }];
    };
    expect(draw("M0 0L10 10")).toThrow();
    expect(draw("M 0 0 A 5 5 0 0 1 10 10")).toThrow(/Invalid command at A/);
    expect(draw("M 0 0 L 10 10 Z")).not.toThrow();
  });

  it("the shadow with a spread on a frame that neither has a fill nor cuts", () => {
    const { figma } = makeStandIn();
    const frame = figma.createFrame();
    frame.fills = [];
    expect(() => {
      frame.effects = [SHADOW];
    }).toThrow(/spread/);
    frame.fills = [RED];
    frame.clipsContent = true;
    frame.effects = [SHADOW];
    expect(frame.effects).toHaveLength(1);
  });

  it("a shadow inside a layer that should show behind it", () => {
    const { figma } = makeStandIn();
    const frame = figma.createFrame();
    const glow = { ...SHADOW, spread: 0, showShadowBehindNode: true } as const;
    frame.effects = [glow];
    expect(() => {
      frame.effects = [{ ...glow, type: "INNER_SHADOW" }];
    }).toThrow(/showShadowBehindNode/);
  });

  it("a paint or shadow that is tied again to the variable it has: it would keep the colour it was given", async () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Colours");
    const variable = figma.variables.createVariable("core/primary", collection, "COLOR");
    const red = figma.variables.setBoundVariableForPaint(RED, "color", variable);
    const frame = figma.createFrame();
    frame.fills = [red];
    expect(() => {
      frame.fills = [red];
    }).toThrow(/is tied to "core\/primary" already/);
    frame.fills = [];
    frame.fills = [red];

    const shadow = figma.variables.setBoundVariableForEffect(SHADOW, "color", variable) as Effect;
    frame.effects = [shadow];
    expect(() => {
      frame.effects = [shadow];
    }).toThrow(/already/);

    await figma.loadFontAsync(INTER);
    const text = figma.createText();
    text.characters = "Save";
    text.setRangeFills(0, 4, [red]);
    expect(() => text.setRangeFills(0, 2, [red])).toThrow(/already/);
    text.fills = [];
    text.setRangeFills(0, 2, [red]);
  });

  it("whatever is done to a layer that was removed", () => {
    const { figma } = makeStandIn();
    const frame = figma.createFrame();
    frame.remove();
    expect(() => {
      frame.name = "ghost";
    }).toThrow(/does not exist/);
  });

  it("an entry of data that is too large", () => {
    const { figma } = makeStandIn();
    const long = "x".repeat(101 * 1024);
    expect(() => figma.createFrame().setSharedPluginData("some_kit", "print", long)).toThrow(
      /100 kB/,
    );
  });
});

describe("the stand-in changes what Figma changes unasked", () => {
  it("takes the spread from a shadow that is tied to a variable", () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Colours");
    const variable = figma.variables.createVariable("core/shadow", collection, "COLOR");
    const shadow = figma.variables.setBoundVariableForEffect(SHADOW, "color", variable);
    expect(shadow).toMatchObject({ radius: 4, spread: 0 });
  });

  it("unties the weights of a line that is taken away", () => {
    const { figma } = makeStandIn();
    const collection = figma.variables.createVariableCollection("Sizes");
    const variable = figma.variables.createVariable("line", collection, "FLOAT");
    const frame = figma.createFrame();
    frame.strokes = [RED];
    frame.setBoundVariable("strokeTopWeight", variable);
    frame.strokes = [];
    expect(frame.boundVariables).toEqual({});
  });
});

describe("the stand-in lays out as Figma does", () => {
  const sized = (frame: FrameNode) => [frame.width, frame.height];

  it("makes a frame as large as its children, paddings and lines", () => {
    const { frame, child } = row();
    child.resize(40, 20);
    frame.paddingLeft = 10;
    frame.paddingRight = 10;
    expect(sized(frame)).toEqual([60, 20]);
    frame.strokes = [RED];
    for (const side of ["Top", "Right", "Bottom", "Left"] as const)
      frame[`stroke${side}Weight`] = 1;
    frame.strokesIncludedInLayout = true;
    expect(sized(frame)).toEqual([62, 22]);
    expect([child.x, child.y]).toEqual([11, 1]);
  });

  it("shares what is left among the children that fill", () => {
    const { figma, frame, child } = row();
    frame.layoutSizingHorizontal = "FIXED";
    frame.resize(200, 50);
    child.resize(50, 20);
    const others = [figma.createRectangle(), figma.createRectangle()];
    for (const one of others) {
      frame.appendChild(one);
      one.layoutSizingHorizontal = "FILL";
    }
    frame.itemSpacing = 10;
    expect(others.map(({ x, width }) => [x, width])).toEqual([
      [60, 65],
      [135, 65],
    ]);
  });

  it("puts children in the middle or at the end, and leaves loose ones where they are", () => {
    const { figma, frame, child } = row();
    frame.layoutSizingHorizontal = "FIXED";
    frame.layoutSizingVertical = "FIXED";
    frame.resize(100, 100);
    child.resize(20, 20);
    frame.primaryAxisAlignItems = "CENTER";
    frame.counterAxisAlignItems = "MAX";
    expect([child.x, child.y]).toEqual([40, 80]);
    const loose = figma.createRectangle();
    frame.appendChild(loose);
    loose.layoutPositioning = "ABSOLUTE";
    loose.x = 3;
    expect([loose.x, child.x]).toEqual([3, 40]);
  });

  it("draws what is in a frame over its line, and under it when the frame cuts off", () => {
    const { frame, document } = row();
    frame.strokes = [RED];
    frame.strokeTopWeight = 2;
    frame.clipsContent = false;
    const parts = () =>
      [
        ...new Picture(document, "Light")
          .draw(frame as StandInFrame)
          .matchAll(/data-name="Rectangle|evenodd/g),
      ].map(([part]) => part.slice(0, 4));
    expect(parts()).toEqual(["even", "data"]);
    frame.clipsContent = true;
    expect(parts()).toEqual(["data", "even"]);
  });

  it("draws what lies over a mask through it, up to a frame that cuts off", () => {
    const { figma, document } = makeStandIn();
    const around = figma.createFrame();
    const [mask, box, cutting] = [
      figma.createRectangle(),
      figma.createRectangle(),
      figma.createFrame(),
    ];
    for (const [name, node] of Object.entries({ mask, box, cutting })) {
      node.name = name;
      around.appendChild(node);
    }
    const parts = () => {
      const drawn = new Picture(document, "Light").draw(around as StandInFrame);
      return [...drawn.matchAll(/mask-mode:\w+|data-name="(?:box|cutting)/g)].map(([part]) => part);
    };
    expect(parts()).toEqual(['data-name="box', 'data-name="cutting']);
    mask.isMask = true;
    expect(parts()).toEqual(["mask-mode:alpha", 'data-name="box', 'data-name="cutting']);
    const open = new Picture(document, "Light").draw(around as StandInFrame);
    cutting.clipsContent = false;
    // The frame is now masked too, and stands further in.
    const deep = (html: string) => {
      const before = html.slice(0, html.indexOf('data-name="cutting'));
      return before.split("<div").length - before.split("</div").length;
    };
    expect(deep(new Picture(document, "Light").draw(around as StandInFrame)) - deep(open)).toBe(2);
    mask.maskType = "LUMINANCE";
    expect(parts()[0]).toBe("mask-mode:luminance");
  });

  it("draws every fill of a vector, the first at the bottom, and its line over them", () => {
    const { figma, document } = makeStandIn();
    const vector = figma.createVector();
    vector.vectorPaths = [{ data: "M 0 0 L 10 0 L 10 10 Z", windingRule: "NONZERO" }];
    vector.fills = [RED, { ...RED, color: { r: 0, g: 0, b: 1 } }];
    vector.strokes = [RED];
    const drawn = new Picture(document, "Light").draw(vector as StandInVector);
    const paths = [...drawn.matchAll(/<path [^>]*>/g)].map(([path]) => path);
    expect(paths).toHaveLength(3);
    expect(paths.map((path) => path.includes("stroke="))).toEqual([false, false, true]);
    expect(paths[0]).not.toBe(paths[1]);
  });

  it("asks how large a text is, and breaks it at the width it is given", async () => {
    const { figma } = makeStandIn({
      measure: ({ characters }, wide) =>
        wide === null
          ? [characters.length * 10, 20]
          : [wide, 20 * Math.ceil((characters.length * 10) / wide)],
    });
    await figma.loadFontAsync(INTER);
    const text: TextNode = figma.createText();
    text.characters = "Hello there";
    expect(text.width).toBe(110);
    text.textAutoResize = "HEIGHT";
    text.resize(60, 20);
    expect([text.width, text.height]).toEqual([60, 40]);
  });

  it("leaves a text at the height that it is given, whatever is written in it then", async () => {
    const { figma } = makeStandIn();
    await figma.loadFontAsync(INTER);
    const text = figma.createText();
    text.characters = "Hello there";
    text.textAutoResize = "HEIGHT";
    text.resize(60, text.height);
    expect(text.textAutoResize).toBe("HEIGHT");
    text.resize(60, 90);
    expect([text.textAutoResize, text.height]).toEqual(["NONE", 90]);
  });
});

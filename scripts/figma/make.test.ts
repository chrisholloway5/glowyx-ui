import { describe, expect, it } from "vitest";
import type { SolidPaint } from "../../apps/figma/src/api.ts";
import type {
  Kit,
  KitFrame,
  KitNode,
  KitPart,
  KitVariable,
  KitVariant,
} from "../../apps/figma/src/kit.ts";
import { makeKit, type Wish } from "../../apps/figma/src/make.ts";
import { markOf } from "../../apps/figma/src/marks.ts";
import { sourceOf } from "./gather.ts";
import { button, buttonSet, icon, smallKit, variant, words } from "./small-kit.ts";
import { type Document, plans } from "./stand-in/document.ts";
import { makeStandIn, type StandIn, type StandInOptions } from "./stand-in/figma.ts";
import {
  type StandInComponent,
  StandInComponentSet,
  type StandInFrame,
  type StandInNode,
  StandInSection,
  type StandInText,
} from "./stand-in/nodes.ts";

const all: Wish = { icons: true, components: "all", dark: true };
const run = ({ figma }: StandIn, kit: Kit = smallKit(), wish: Wish = all) =>
  makeKit(figma, sourceOf(kit), wish);
async function made(options: StandInOptions = {}, kit?: Kit) {
  const standIn = makeStandIn(options);
  const report = await run(standIn, kit);
  return { ...standIn, report };
}

/** Every layer of a file, from the outside in. */
function layers({ pages }: Document): StandInNode[] {
  const under = (nodes: readonly StandInNode[]): StandInNode[] =>
    nodes.flatMap((node) => [
      node,
      ...("children" in node ? under((node as StandInFrame).children) : []),
    ]);
  return pages.flatMap(({ children }) => under(children));
}
const marked = (document: Document, is: string) => {
  const found = layers(document).filter((node) => markOf(node) === is);
  if (found.length !== 1) throw new Error(`${found.length} layers are marked "${is}"`);
  return found[0] as StandInComponentSet;
};
/** A set's variants by their names. */
const variants = (set: StandInComponentSet) =>
  new Map(set.children.map((child) => [child.name, child as StandInComponent]));
/** The small kit with another card in it. */
function only(node: KitFrame): Kit {
  const kit = smallKit();
  const [set] = kit.parts.card?.component.sets ?? [];
  const component = {
    ...kit.parts.card?.component,
    sets: [{ ...set, variants: [variant({}, node)] }],
  };
  return smallKit({ parts: { ...kit.parts, card: { component, pictures: {} } } as Kit["parts"] });
}
/** The small kit with a tenth of its main colour, which the library has no variable for. */
function withPart(): Kit {
  const kit = smallKit();
  const part: KitVariable = {
    ...{ name: "mixed-primary-10", path: "mixed/primary-10", collection: "Colours" },
    ...{ type: "COLOR", description: "10% of --primary.", scopes: ["ALL_SCOPES"], made: true },
    ...{ light: [0.2, 0.2, 0.2, 0.1], dark: [0.8, 0.8, 0.8, 0.1] },
    thin: { of: "primary", percent: 10 },
  };
  return smallKit({ variables: [...kit.variables, part] });
}
/** Everything there is, as a person sees it: names, and how it lies together. */
const outline = (document: Document) =>
  JSON.stringify([
    layers(document).map(({ id, type, name, x, y, width, height }) => [
      ...[id, type, name],
      ...[x, y, width, height].map(Math.round),
    ]),
    document.pages.map(({ id, name }) => [id, name]),
    document.variables.map(({ id, name }) => [id, name]),
    document.textStyles.map(({ id, name }) => [id, name]),
    document.effectStyles.map(({ id, name }) => [id, name]),
  ]);

describe("where a plan has modes and pages enough", () => {
  it("makes one collection of colours with a mode for the day and one for the night", async () => {
    const { document, report } = await made();
    expect(document.collections.map(({ name }) => name)).toEqual([
      ...["Colours", "Sizes", "Spaces", "Corners", "Type"],
    ]);
    const [colours] = document.collections;
    expect(colours?.modes.map(({ name }) => name)).toEqual(["Light", "Dark"]);
    const primary = document.variables.find(({ name }) => name === "core/primary");
    expect(primary?.value("Light")).toMatchObject({ r: 0.2 });
    expect(primary?.value("Dark")).toMatchObject({ r: 0.8 });
    expect(primary?.codeSyntax.WEB).toBe("var(--primary)");
    expect(report.notes).toEqual([]);
  });

  it("lets a variable follow the one that it repeats", async () => {
    const { document } = await made();
    const [ring, primary] = ["core/ring", "core/primary"].map((name) =>
      document.variables.find((one) => one.name === name),
    );
    expect([...(ring?.values.values() ?? [])]).toEqual([
      { type: "VARIABLE_ALIAS", id: primary?.id },
      { type: "VARIABLE_ALIAS", id: primary?.id },
    ]);
  });

  it.each([["professional"], ["starter"]] as const)(
    "lets a part of a colour follow that colour, on the %s plan",
    async (plan) => {
      const { document } = await made({ plan: plans[plan] }, withPart());
      const parts = document.variables.filter(({ name }) => name === "mixed/primary-10");
      const shown = parts.flatMap((one) => [one.value("Light"), one.value("Dark")]);
      expect(shown).toContainEqual({ r: 0.2, g: 0.2, b: 0.2, a: 0.1 });
      expect(shown).toContainEqual({ r: 0.8, g: 0.8, b: 0.8, a: 0.1 });
      const [primary] = document.variables.filter(({ name }) => name === "core/primary");
      const [mode = ""] = primary?.values.keys() ?? [];
      primary?.setValueForMode(mode, { r: 1, g: 0, b: 0, a: 1 });
      expect(parts.map((one) => one.value("Light"))).toContainEqual({ r: 1, g: 0, b: 0, a: 0.1 });
    },
  );

  it("gives a part of a colour its value where Figma can't take a part of another", async () => {
    const { document, report } = await made({ parts: false }, withPart());
    const part = document.variables.find(({ name }) => name === "mixed/primary-10");
    expect(part?.value("Dark")).toEqual({ r: 0.8, g: 0.8, b: 0.8, a: 0.1 });
    expect(report.notes).toEqual([]);
  });

  it("makes a page for each category, with one set for each component", async () => {
    const { document } = await made();
    expect(document.pages.map(({ name }) => name)).toEqual([
      ...["Glowyx UI", "Icons", "Forms", "Layout"],
    ]);
    const set = marked(document, "set:button");
    expect(set).toBeInstanceOf(StandInComponentSet);
    expect(set.name).toBe("Button");
    expect(set.description).toBe("Starts something.");
    expect([...variants(set).keys()]).toEqual([
      ...["variant=default, size=md", "variant=default, size=sm"],
      ...["variant=outline, size=md", "variant=outline, size=sm"],
    ]);
  });

  it("puts what nobody chooses at the top left, for Figma takes that for the default", async () => {
    const { document } = await made();
    const [first, ...others] = marked(document, "set:button").children;
    if (!first) throw new Error("the set is empty");
    expect(first.name).toBe("variant=default, size=md");
    for (const { x, y } of others) expect(y > first.y || (y === first.y && x > first.x)).toBe(true);
  });

  it("makes a component without variants a component of its own", async () => {
    const { document } = await made();
    expect(marked(document, "set:card").type).toBe("COMPONENT");
  });

  it("ties colours, sizes and corners to their variables", async () => {
    const { document } = await made();
    const node = variants(marked(document, "set:button")).get("variant=default, size=md");
    const [fill] = (node?.fills ?? []) as SolidPaint[];
    const nameOf = (id = "") => document.variable(id)?.name;
    expect(nameOf(fill?.boundVariables?.color?.id)).toBe("core/primary");
    expect(node?.bound.get("height")?.name).toBe("sizes/control");
    expect(node?.bound.get("topLeftRadius")?.name).toBe("sizes/corner");
    expect(node?.effectStyleId).toBe(document.effectStyles[0]?.id);
  });

  it("puts the upper of two shadows last, as Figma stacks them, and each keeps its spread", async () => {
    const shadow = (spread: number) => ({
      ...{ inner: false, x: 0, y: 2, blur: 4, spread, color: [0, 0, 0, 1] as const },
      variable: "border",
    });
    const node = button([], { shadows: [shadow(1), shadow(3)], clips: true });
    const { document } = await made({}, only(node));
    expect(marked(document, "set:card").effects).toMatchObject([{ spread: 3 }, { spread: 1 }]);
  });

  it("gives letters a shadow that shows through them, and blurs a layer with all in it", async () => {
    const glow = { inner: false, x: 0, y: 0, blur: 10, spread: 0, color: [0, 0, 1, 0.4] } as const;
    const kit = only(button([{ ...words("Save"), drops: [glow] }], { blur: 6 }));
    const { document } = await made({}, kit);
    const card = marked(document, "set:card") as unknown as StandInComponent;
    expect(card.effects).toEqual([
      { type: "LAYER_BLUR", blurType: "NORMAL", radius: 6, visible: true },
    ]);
    expect((card.children[0] as StandInText).effects).toMatchObject([
      { type: "DROP_SHADOW", radius: 10, showShadowBehindNode: true },
    ]);
  });

  it("lets a text that is as wide as its frame grow with its words", async () => {
    const size = { width: 60, height: 41, across: "FIXED" } as const;
    const text = words("Hello there", { ...size, lines: 2, wrap: "BALANCE" });
    const { document } = await made({}, only(button([text])));
    const [node] = marked(document, "set:card").children as unknown as StandInText[];
    expect([node?.width, node?.textAutoResize]).toEqual([60, "HEIGHT"]);
    expect(node?.textWrapStyle).toBe("BALANCE");
  });

  it("draws a heading though Figma can't share its words out between the lines", async () => {
    const text = words("Hello there", { width: 60, height: 41, across: "FIXED", wrap: "BALANCE" });
    const { document, report } = await made({ wraps: false }, only(button([text])));
    const [node] = marked(document, "set:card").children as unknown as StandInText[];
    expect(node?.characters).toBe("Hello there");
    expect(report.notes).toEqual([]);
  });

  it("offers words that are the same in every variant as a property", async () => {
    const { document } = await made();
    const set = marked(document, "set:button");
    const [[name, about] = []] = Object.entries(set.componentPropertyDefinitions).filter(
      ([, { type }]) => type === "TEXT",
    );
    expect(name).toMatch(/^label#/);
    expect(about?.defaultValue).toBe("Save");
    for (const node of set.children) {
      const [text] = (node as StandInFrame).children as unknown as StandInText[];
      expect(text?.componentPropertyReferences).toEqual({ characters: name });
    }
  });

  it("makes a set for each icon with its styles, and its words for the search", async () => {
    const { document } = await made();
    const set = marked(document, "icon:square");
    expect(set.children.map(({ name }) => name)).toEqual(
      ["outline", "thin", "bold", "solid", "duotone"].map((style) => `style=${style}`),
    );
    expect(set.description).toBe("square, shape");
    const duotone = set.children[4] as unknown as StandInFrame;
    expect(duotone.children.map(({ name, opacity }) => [name, opacity])).toEqual([
      ["tone", 0.3],
      ["ink", 1],
    ]);
  });
});

describe("on the free plan", () => {
  const starter = { plan: plans.starter };

  it("gives the night variables of its own, for a collection has one mode there", async () => {
    const { document, report } = await made(starter);
    expect(document.collections.map(({ name }) => name)).toContain("Colours, dark");
    const both = document.variables.filter(({ name }) => name === "core/primary");
    expect(both.map((one) => (one.value("Light") as { r: number }).r).sort()).toEqual([0.2, 0.8]);
    expect(report.notes.join(" ")).toMatch(/one mode/);
  });

  it("gives the night components of its own, tied to the night's variables", async () => {
    const { document } = await made(starter);
    const set = marked(document, "set:button/dark");
    expect(set.name).toBe("Button, dark");
    const [node] = set.children as unknown as StandInComponent[];
    const [fill] = (node?.fills ?? []) as SolidPaint[];
    expect(fill?.color).toEqual({ r: 0.8, g: 0.8, b: 0.8 });
    const variable = document.variable(fill?.boundVariables?.color?.id ?? "");
    expect(variable?.collection.name).toBe("Colours, dark");
  });

  it("leaves the night's components away when nobody wants them, or as they are", async () => {
    const light = { ...all, dark: false };
    const standIn = makeStandIn(starter);
    const marks = () => layers(standIn.document).map((node) => markOf(node));
    await run(standIn, undefined, light);
    expect(marks()).toContain("set:button");
    expect(marks()).not.toContain("set:button/dark");
    await run(standIn);
    const { id } = marked(standIn.document, "set:button/dark");
    await run(standIn, undefined, light);
    expect(marked(standIn.document, "set:button/dark").id).toBe(id);
  });

  it("has only the variants that aren't spare, and says so in the description", async () => {
    const set = buttonSet({ id: "button", brief: "Fewer of them." });
    const [first, ...others] = set.variants;
    const kit = smallKit();
    const component = {
      ...(kit.parts.button?.component as KitPart["component"]),
      sets: [
        { ...set, variants: [first, ...others.map((one) => ({ ...one, spare: true as const }))] },
      ],
    } as KitPart["component"];
    const parts = { ...kit.parts, button: { component, pictures: {} } };
    const free = await made(starter, smallKit({ parts }));
    for (const mark of ["set:button", "set:button/dark"]) {
      expect(marked(free.document, mark).children).toHaveLength(1);
      expect(marked(free.document, mark).description).toBe("Fewer of them.");
    }
    const paid = await made({}, smallKit({ parts }));
    expect(marked(paid.document, "set:button").children).toHaveLength(set.variants.length);
    expect(marked(paid.document, "set:button").description).toBe(set.description);
  });

  it("puts everything on three pages, with a section for each category", async () => {
    const { document, report } = await made(starter);
    expect(document.pages.map(({ name }) => name)).toEqual(["Glowyx UI", "Icons", "Components"]);
    const sections = document.pages[2]?.children.filter((node) => node instanceof StandInSection);
    expect(sections?.map(({ name }) => name)).toEqual(["Forms", "Layout"]);
    expect(report.components).toBe(2);
    expect(report.notes.join(" ")).toMatch(/too few pages/);
  });

  it("keeps a page with everything on it inside Figma's canvas", async () => {
    const wide = (id: string) => ({
      component: {
        ...{ id, title: id, category: "" },
        sets: [
          buttonSet({
            ...{ id, texts: {} },
            variants: [variant({}, button([], { width: 9000, height: 3000, across: "FIXED" }))],
          }),
        ],
      },
      pictures: {},
    });
    const categories = Array.from({ length: 15 }, (_, at) => ({
      ...{ id: `c${at}`, title: `Category ${at}` },
      components: Array.from({ length: 4 + (at % 5) }, (_, own) => `c${at}-${own}`),
    }));
    const parts = Object.fromEntries(
      categories.flatMap(({ components }) => components.map((id) => [id, wide(id)])),
    );
    const { document } = await made(starter, smallKit({ categories, parts }));
    const [, , page] = document.pages;
    expect(page?.children).toHaveLength(15);
    for (const { x, y, width, height, name } of page?.children ?? []) {
      // It goes 65,000 pixels from its middle to each side.
      for (const side of [x, y, x + width, y + height])
        expect(Math.abs(side), name).toBeLessThan(65_000);
    }
  });

  it("stays with what it began with when the plan gets better", async () => {
    const standIn = await made(starter);
    const better = Object.assign(standIn.document, { plan: plans.professional });
    const before = layers(better).length;
    await run(standIn);
    expect(layers(better)).toHaveLength(before);
    expect(better.collections.map(({ name }) => name)).toContain("Colours, dark");
  });
});

describe("a second run", () => {
  it.each([["professional"], ["starter"]] as const)(
    "changes nothing when nothing has changed, on the %s plan",
    async (plan) => {
      const standIn = await made({ plan: plans[plan] });
      const before = outline(standIn.document);
      const report = await run(standIn);
      expect(report.drawn).toBe(0);
      expect(outline(standIn.document)).toBe(before);
    },
  );

  it("draws only the variant that has changed, in its place", async () => {
    const standIn = await made();
    const { document } = standIn;
    const name = "variant=outline, size=sm";
    const before = variants(marked(document, "set:button")).get(name);
    const [text] = before?.children ?? [];
    const kit = smallKit();
    const set = buttonSet();
    const changed = set.variants.map((one) =>
      one.values.variant === "outline" && one.values.size === "sm"
        ? variant(one.values, { ...one.node, height: 28, radius: [4, 4, 4, 4] })
        : one,
    );
    const component = { ...kit.parts.button?.component, sets: [{ ...set, variants: changed }] };
    const parts = { ...kit.parts, button: { component, pictures: {} } } as Kit["parts"];
    const report = await run(standIn, smallKit({ parts }));
    expect(report.drawn).toBe(1);
    const after = variants(marked(document, "set:button")).get(name);
    expect(after?.id).toBe(before?.id);
    expect(after?.children[0]?.id).toBe(text?.id);
    expect(after?.bottomRightRadius).toBe(4);
  });

  it("changes a layer for one of another kind and keeps those beside it", async () => {
    const line = { kind: "rect", name: "line", x: 0, y: 0, width: 9, height: 9 } as const;
    const middle: KitNode[] = [
      { ...line, across: "FIXED", down: "FIXED" },
      button([], { name: "box" }),
    ];
    const card = (at: number) =>
      only(button([words("One"), ...middle.slice(at, at + 1), words("Two")]));
    const standIn = await made({}, card(0));
    const layersOf = () =>
      marked(standIn.document, "set:card").children.map(({ id, type }) => ({ id, type }));
    const before = layersOf();
    await run(standIn, card(1));
    const after = layersOf();
    expect(after.map(({ type }) => type)).toEqual(["TEXT", "FRAME", "TEXT"]);
    expect([after[0], after[2]]).toEqual([before[0], before[2]]);
    await run(standIn, only(button([words("One")])));
    expect(layersOf()).toEqual([before[0]]);
  });

  it("ties the colours of a changed variant anew, the line under a word too", async () => {
    const link = (width: number, style?: "DOTTED") => {
      const text = words("Read more");
      const [run] = text.runs as [(typeof text.runs)[number]];
      const paint = { kind: "solid", color: [0.9, 0.9, 0.9, 1], variable: "border" } as const;
      const line = { paint, weight: 1, align: "INSIDE" as const };
      const runs = [
        { ...run, underline: true as const, underlined: { paint, ...(style && { style }) } },
      ];
      const shadows = [{ ...{ inner: true, x: 0, y: 1, blur: 0, spread: 0 }, ...paint }];
      return button([{ ...text, runs }], { width, stroke: line, shadows, across: "FIXED" });
    };
    const standIn = await made({}, only(link(80, "DOTTED")));
    const drawn = () =>
      (marked(standIn.document, "set:card").children[0] as StandInText).letters[0]?.underline.style;
    expect(drawn()).toBe("DOTTED");
    const report = await run(standIn, only(link(90)));
    expect(report).toMatchObject({ drawn: 1, notes: [] });
    expect(drawn()).toBe("SOLID");
    expect(marked(standIn.document, "set:card").width).toBe(90);
  });

  it("makes a layer a mask, and lets it be none again", async () => {
    const shade = (more: Partial<KitNode>): KitNode => ({
      ...{ kind: "rect", name: "shade", x: 0, y: 0, width: 80, height: 36 },
      ...{ across: "FIXED", down: "FIXED", loose: true },
      ...(more as object),
    });
    const card = (more: Partial<KitNode>) =>
      only(button([shade(more), words("Hello")], { name: "card" }));
    const standIn = await made({}, card({ masks: "LUMINANCE" }));
    const [mask] = marked(standIn.document, "set:card").children as unknown as StandInFrame[];
    expect(mask).toMatchObject({ isMask: true, maskType: "LUMINANCE" });
    await run(standIn, card({}));
    expect(mask?.isMask).toBe(false);
  });

  it("adds a variant and takes away one that is gone, and leaves a designer's own alone", async () => {
    const standIn = await made();
    const { document, figma } = standIn;
    const set = marked(document, "set:button");
    const own = figma.createComponent() as unknown as StandInComponent;
    set.appendChild(own);
    own.name = "variant=mine, size=md";
    const node = button([words("Save", { property: "label" })]);
    const kept = buttonSet().variants.filter(({ values }) => values.size === "md");
    const next = buttonSet({
      variants: [...kept, variant({ variant: "ghost", size: "md" }, node)],
    });
    const kit = smallKit();
    const component = { ...kit.parts.button?.component, sets: [next] };
    const parts = { ...kit.parts, button: { component, pictures: {} } } as Kit["parts"];
    await run(standIn, smallKit({ parts }));
    expect([...variants(set).keys()].sort()).toEqual([
      ...["variant=default, size=md", "variant=ghost, size=md"],
      ...["variant=mine, size=md", "variant=outline, size=md"],
    ]);
  });

  it("keeps the variants there were when a component gets one more property", async () => {
    const standIn = await made();
    const { document } = standIn;
    const before = [...variants(marked(document, "set:button")).values()].map(({ id }) => id);
    const grown = buttonSet().variants.flatMap(({ values, node }) =>
      ["default", "disabled"].map((state) => variant({ ...values, state }, node)),
    );
    const kit = smallKit();
    const component = { ...kit.parts.button?.component, sets: [buttonSet({ variants: grown })] };
    const parts = { ...kit.parts, button: { component, pictures: {} } } as Kit["parts"];
    await run(standIn, smallKit({ parts }));
    const after = variants(marked(document, "set:button"));
    expect(after.size).toBe(8);
    expect(after.get("variant=default, size=md, state=default")?.id).toBe(before[0]);
    expect(before.every((id) => [...after.values()].some((node) => node.id === id))).toBe(true);
  });

  it("finds its work again under another name and on another page", async () => {
    const standIn = await made();
    const { document } = standIn;
    const set = marked(document, "set:button");
    const count = layers(document).length;
    set.name = "Our button";
    document.pages[0]?.appendChild(set);
    await run(standIn);
    expect(layers(document)).toHaveLength(count);
    expect(set.name).toBe("Button");
    expect(document.variables).toHaveLength(8);
  });

  it("tells its work from the copies that somebody made of it", async () => {
    const standIn = await made();
    const { document } = standIn;
    /** In Figma a copy carries the marks of what it was copied from. */
    const marks = (of: StandInNode, node: StandInNode) => {
      for (const key of ["is", "id", "print"])
        node.setSharedPluginData("glowyx_ui", key, of.getSharedPluginData("glowyx_ui", key));
    };
    const copy = (of: StandInNode, name: string) => {
      const node = standIn.figma.createComponent() as unknown as StandInComponent;
      marks(of, node);
      node.name = name;
      return node;
    };
    const card = marked(document, "set:card");
    const [before, after] = [copy(card, "Card of mine"), copy(card, "Another")];
    document.pages[0]?.insertChild(0, before);
    document.pages.at(-1)?.appendChild(after);
    const set = marked(document, "set:button");
    const [first] = set.children;
    if (!first) throw new Error("the set is empty");
    const own = copy(first, "variant=mine, size=md");
    set.appendChild(own);
    const section = standIn.figma.createSection() as unknown as StandInSection;
    marks(set.parent as StandInSection, section);
    (set.parent as StandInSection).parent?.appendChild(section);
    section.x = -700;

    const kit = only(button([words("Goodbye")], { name: "card" }));
    const report = await run(standIn, kit);
    expect(report).toMatchObject({ drawn: 1, notes: [] });
    expect([before.name, after.name, own.name]).toEqual([
      ...["Card of mine", "Another", "variant=mine, size=md"],
    ]);
    expect([before, after, own].flatMap(({ children }) => children)).toEqual([]);
    expect([set.children.length, section.x]).toEqual([5, -700]);
    const [text] = card.children as unknown as StandInText[];
    expect(text?.characters).toBe("Goodbye");
  });

  it("draws an icon again only when its drawing has changed", async () => {
    const standIn = await made();
    const iconSets = { shapes: [icon("square"), icon("box", "M 0 0 L 9 0 L 9 9 Z")] };
    const report = await run(standIn, smallKit({ iconSets }));
    expect(report.drawn).toBe(1);
    expect(report.kept).toBe(2 + 5 - 1);
  });

  it("makes only what is asked for, and the rest later", async () => {
    const standIn = makeStandIn();
    const first = await run(standIn, smallKit(), {
      icons: false,
      components: ["button"],
      dark: true,
    });
    expect(first).toMatchObject({ icons: 0, components: 1 });
    const second = await run(standIn);
    expect(second).toMatchObject({ icons: 2, components: 2 });
    expect(() => marked(standIn.document, "set:button")).not.toThrow();
  });
});

describe("when something is in the way", () => {
  it("stops where it is told to and goes on from there", async () => {
    const standIn = makeStandIn();
    const source = sourceOf(smallKit());
    const report = await makeKit(
      standIn.figma,
      source,
      all,
      async (what) => !what.startsWith("Layout"),
    );
    expect(report).toMatchObject({ stopped: true, components: 1 });
    const rest = await run(standIn);
    expect(rest).toMatchObject({ stopped: false, components: 2, drawn: 1 });
  });

  it("rests between the icons of a large category, where it can be stopped too", async () => {
    const many = Array.from({ length: 90 }, (_, at) => icon(`square-${at}`));
    const kit = smallKit({ iconSets: { shapes: many } });
    const standIn = makeStandIn();
    let rests = 0;
    const report = await makeKit(standIn.figma, sourceOf(kit), all, async (what) => {
      if (what.startsWith("Icons")) rests += 1;
      return rests < 3;
    });
    expect(report).toMatchObject({ stopped: true, icons: 80, drawn: 80, components: 0 });
    expect(await run(standIn, kit)).toMatchObject({ stopped: false, icons: 90 });
  });

  it("names a component that fails and makes the others", async () => {
    const kit = smallKit();
    const parts = { button: kit.parts.button } as Kit["parts"];
    const { report } = await made({}, smallKit({ parts }));
    expect(report.components).toBe(1);
    expect(report.notes).toEqual([expect.stringMatching(/^card could not be made: /)]);
  });

  it("leaves nothing behind of a component whose drawing fails, and makes it in the next run", async () => {
    const kit = smallKit();
    const [first, ...rest] = buttonSet().variants as [KitVariant, ...KitVariant[]];
    const broken: KitNode = {
      ...{ kind: "vector", name: "shape", x: 0, y: 0, width: 10, height: 10 },
      ...{ across: "FIXED", down: "FIXED", paths: [{ data: "H 10", rule: "NONZERO" }] },
    };
    const bad = variant(rest.at(-1)?.values ?? {}, button([broken]));
    const parts = {
      ...kit.parts,
      button: {
        ...kit.parts.button,
        component: {
          ...kit.parts.button?.component,
          sets: [buttonSet({ variants: [first, ...rest.slice(0, -1), bad] })],
        },
      },
    } as Kit["parts"];
    const standIn = makeStandIn();
    const report = await run(standIn, smallKit({ parts }));
    expect(report.notes).toEqual([expect.stringMatching(/^button could not be made: .*path/)]);
    const strays = () =>
      layers(standIn.document).filter(
        (node) => node.type === "COMPONENT" && node.parent?.type !== "COMPONENT_SET",
      );
    expect(strays().map(({ name }) => name)).toEqual(["Card"]);
    expect((await run(standIn)).notes).toEqual([]);
    expect(marked(standIn.document, "set:button").children).toHaveLength(4);
    expect(strays()).toHaveLength(1);
  });

  it("makes the components though the icons of a category fail", async () => {
    const kit = smallKit({ iconSets: { shapes: [icon("square"), icon("box", "A 1 2 3")] } });
    const { report } = await made({}, kit);
    expect(report).toMatchObject({ components: 2, stopped: false });
    expect(report.notes).toEqual([expect.stringMatching(/^The icons "Shapes" could not all/)]);
  });

  it("shows another font's texts in Inter and says so", async () => {
    const text = words("npm");
    const [run] = text.runs as [(typeof text.runs)[number]];
    const kit = only(button([{ ...text, runs: [{ ...run, family: "mono" }] }]));
    const fonts = makeStandIn().document.fonts.filter(({ family }) => family === "Inter");
    const { report } = await made({ fonts }, kit);
    expect(report.notes.join(" ")).toMatch(/JetBrains Mono isn't there/);
  });
});

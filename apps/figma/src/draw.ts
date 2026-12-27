/**
 * Draws the kit's layers in Figma. What is there already from an earlier run is changed in its place,
 * layer by layer, so that instances in somebody's designs keep what was changed on them.
 */
import type {
  BoxNode,
  ComponentNode,
  DrawnNode,
  FontName,
  FrameNode,
  NodeField,
  PaintedNode,
  Parent,
  RectangleNode,
  SceneNode,
  TextNode,
  VectorNode,
} from "./api.ts";
import type { Fonts } from "./fonts.ts";
import type {
  Hold,
  KitFrame,
  KitNode,
  KitRect,
  KitStroke,
  KitText,
  KitUnderline,
  KitVector,
} from "./kit.ts";
import { effectsOf, type Light, paintOf, type Supply } from "./paint.ts";
import type { EffectStyles } from "./styles.ts";

const kinds = { frame: "FRAME", rect: "RECTANGLE", text: "TEXT", vector: "VECTOR" } as const;

/** Every field that the kit ties to a variable, so that one it no longer ties is let go. */
const fields: readonly NodeField[] = [
  ...(["width", "height", "strokeTopWeight", "strokeRightWeight"] as const),
  ...(["strokeBottomWeight", "strokeLeftWeight", "topLeftRadius", "topRightRadius"] as const),
  ...(["bottomRightRadius", "bottomLeftRadius"] as const),
];
const layoutFields: readonly NodeField[] = [
  ...(["itemSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"] as const),
];

const fits = (size: number) => Math.max(0.01, size);

type FilledNode = FrameNode | RectangleNode | TextNode | VectorNode;

export class Pen {
  readonly #supply: Supply;
  readonly #fonts: Fonts;
  readonly #styles: EffectStyles;
  readonly #light: Light;
  /** Texts that a property of the component gives the words of, by the property's name. */
  readonly texts = new Map<string, TextNode[]>();

  constructor(supply: Supply, fonts: Fonts, styles: EffectStyles, light: Light) {
    this.#supply = supply;
    this.#fonts = fonts;
    this.#styles = styles;
    this.#light = light;
  }

  /** Draws a component, or the whole of any other frame that stands by itself. */
  async draw(frame: FrameNode | ComponentNode, kit: KitFrame): Promise<void> {
    this.#clear(frame);
    frame.opacity = kit.opacity ?? 1;
    await this.#frame(frame, kit);
    await this.#effects(frame, kit);
    this.#hug(frame, kit);
    this.#tie(frame, kit, [...fields, ...(kit.layout ? layoutFields : [])]);
  }

  /** Makes a layer in a parent, or changes the one that an earlier run put in its place. */
  async #child(
    parent: FrameNode,
    at: number,
    kit: KitNode,
    old: SceneNode | undefined,
  ): Promise<DrawnNode> {
    const same =
      old?.type === kinds[kit.kind] && (await this.#canChange(old, kit)) ? old : undefined;
    const node = (same ?? this.#make(kit)) as DrawnNode;
    if (same) this.#clear(same as FilledNode);
    else {
      old?.remove();
      parent.insertChild(at, node as SceneNode);
    }
    const layout = parent.layoutMode !== "NONE";
    node.name = kit.name || kit.kind;
    node.opacity = kit.opacity ?? 1;
    if (layout) {
      const position = kit.loose ? "ABSOLUTE" : "AUTO";
      if (node.layoutPositioning !== position) node.layoutPositioning = position;
    }
    const constraints = (node as PaintedNode).constraints;
    const [horizontal, vertical] = kit.hold ?? ["MIN", "MIN"];
    if (constraints.horizontal !== horizontal || constraints.vertical !== vertical)
      (node as PaintedNode).constraints = { horizontal, vertical };
    this.#mask(node as PaintedNode, kit);

    /** Whether nothing but the kit says where it lies. */
    const free = !layout || kit.loose === true;
    if (kit.kind === "frame") await this.#frame(node as FrameNode, kit);
    else if (kit.kind === "rect") this.#rect(node as RectangleNode, kit);
    else if (kit.kind === "text") await this.#text(node as TextNode, kit);
    else this.#vector(node as VectorNode, kit);
    // One with a fill has to be cut before its shadow may be wider than it is, so it comes last.
    await this.#effects(node as PaintedNode, kit);
    if (free) {
      node.x = kit.x;
      node.y = kit.y;
    }

    if (layout && !kit.loose) {
      if (kit.across === "FILL") node.layoutSizingHorizontal = "FILL";
      if (kit.down === "FILL") node.layoutSizingVertical = "FILL";
    }
    if (kit.kind === "frame") this.#hug(node as FrameNode, kit);
    const tied = kit.kind === "frame" && kit.layout ? [...fields, ...layoutFields] : fields;
    if (kit.kind === "frame" || kit.kind === "rect") this.#tie(node as BoxNode, kit, tied);
    return node;
  }

  #mask(node: PaintedNode, { masks }: KitNode): void {
    if (node.isMask !== (masks !== undefined)) node.isMask = masks !== undefined;
    if (masks && node.maskType !== masks) node.maskType = masks;
  }

  /** A text can only be changed once its fonts are loaded. One whose fonts aren't there is made anew. */
  async #canChange(old: SceneNode, kit: KitNode): Promise<boolean> {
    if (kit.kind !== "text") return true;
    const { characters, fontName } = old as TextNode;
    const fonts =
      characters === ""
        ? [fontName as FontName]
        : (old as TextNode).getRangeAllFontNames(0, characters.length);
    const there = await Promise.all(fonts.map((font) => this.#fonts.has(font)));
    return there.every(Boolean);
  }

  /**
   * Takes its colours from what an earlier run drew. Figma keeps the colour of then when a paint is tied
   * to the same variable once more, and a shadow of then may need the fill that goes now.
   */
  #clear(node: FilledNode): void {
    if (node.effects.length > 0) node.effects = [];
    node.fills = [];
    node.strokes = [];
  }

  #make(kit: KitNode): SceneNode {
    const { figma } = this.#supply;
    if (kit.kind === "frame") return figma.createFrame();
    if (kit.kind === "rect") return figma.createRectangle();
    return kit.kind === "text" ? figma.createText() : figma.createVector();
  }

  #hug(frame: FrameNode, kit: KitFrame): void {
    if (!kit.layout) return;
    if (kit.across === "HUG") frame.layoutSizingHorizontal = "HUG";
    if (kit.down === "HUG") frame.layoutSizingVertical = "HUG";
  }

  /** Ties numbers to their variables, and unties those that have none any more. */
  #tie(node: BoxNode, kit: KitFrame | KitRect, all: readonly NodeField[]): void {
    const wanted = { ...kit.bound };
    if (wanted.strokeWeight) {
      for (const side of ["Top", "Right", "Bottom", "Left"])
        wanted[`stroke${side}Weight`] = wanted.strokeWeight;
      delete wanted.strokeWeight;
    }
    const tied: object = node.boundVariables ?? {};
    for (const field of all) {
      const name = wanted[field];
      const variable = name ? this.#supply.variable(name, this.#light) : undefined;
      if (variable) node.setBoundVariable(field, variable);
      else if (field in tied) node.setBoundVariable(field, null);
    }
  }

  #strokes(node: PaintedNode, stroke: KitStroke | undefined): void {
    if (!stroke) {
      if (node.strokes.length > 0) node.strokes = [];
      return;
    }
    node.strokes = [paintOf(this.#supply, stroke.paint, this.#light)];
    node.strokeAlign = stroke.align;
    node.dashPattern = [...(stroke.dash ?? [])];
  }

  /** What frames and rectangles have in common: fill, line, corners. Shadows come last. */
  #box(node: FrameNode | RectangleNode, kit: KitFrame | KitRect): void {
    node.fills = (kit.fills ?? []).map((paint) => paintOf(this.#supply, paint, this.#light));
    this.#strokes(node, kit.stroke);
    const weight = kit.stroke?.weight ?? 0;
    const [top, right, bottom, left] =
      typeof weight === "number" ? [weight, weight, weight, weight] : weight;
    node.strokeTopWeight = top;
    node.strokeRightWeight = right;
    node.strokeBottomWeight = bottom;
    node.strokeLeftWeight = left;
    const [a, b, c, d] = kit.radius ?? [0, 0, 0, 0];
    node.topLeftRadius = a;
    node.topRightRadius = b;
    node.bottomRightRadius = c;
    node.bottomLeftRadius = d;
  }

  /** Shadows and blurs. A style is all of a layer's effects, so it is only for one that has no others. */
  async #effects(node: PaintedNode, kit: KitNode): Promise<void> {
    const { shadowStyle, backdrop } = "shadowStyle" in kit || "backdrop" in kit ? kit : {};
    const isPlain = backdrop === undefined && kit.blur === undefined && !kit.drops;
    const key = `${shadowStyle}${this.#light === "dark" ? "/dark" : ""}`;
    const style = shadowStyle && isPlain ? this.#styles.get(key) : undefined;
    if (style) {
      await node.setEffectStyleIdAsync(style.id);
      return;
    }
    const effects = effectsOf(this.#supply, kit, this.#light);
    if (node.effects.length + effects.length > 0) node.effects = effects;
  }

  #rect(node: RectangleNode, kit: KitRect): void {
    this.#box(node, kit);
    node.resize(fits(kit.width), fits(kit.height));
  }

  async #frame(node: FrameNode, kit: KitFrame): Promise<void> {
    this.#box(node, kit);
    node.clipsContent = kit.clips ?? false;
    const { layout } = kit;
    node.layoutMode = layout?.direction ?? "NONE";
    if (layout) {
      node.layoutSizingHorizontal = "FIXED";
      node.layoutSizingVertical = "FIXED";
      node.primaryAxisAlignItems = layout.main;
      node.counterAxisAlignItems = layout.cross;
      node.itemSpacing = layout.gap;
      node.itemReverseZIndex = layout.firstOnTop ?? false;
      const [top, right, bottom, left] = layout.padding;
      node.paddingTop = top;
      node.paddingRight = right;
      node.paddingBottom = bottom;
      node.paddingLeft = left;
      // A border takes room in CSS.
      node.strokesIncludedInLayout = kit.stroke?.align === "INSIDE";
    }
    if (node.minHeight !== (kit.minHeight ?? null)) node.minHeight = kit.minHeight ?? null;
    node.resize(fits(kit.width), fits(kit.height));
    const before = (node as Parent).children;
    const nodes: DrawnNode[] = [];
    for (const [at, child] of kit.children.entries())
      nodes.push(await this.#child(node, at, child, before[at]));
    for (const old of before.slice(kit.children.length)) old.remove();
    // Now that the frame has its size, what lies loose in it finds its place.
    for (const [at, child] of kit.children.entries())
      if (child.loose || !layout) this.#hold(node, nodes[at] as DrawnNode, child, kit);
  }

  /** Letters are not to the hair as wide in Figma as in a browser, and what holds on to an edge goes with it. */
  #hold(parent: FrameNode, node: DrawnNode, kit: KitNode, around: KitFrame): void {
    if (!kit.hold) return;
    const place = (hold: Hold, at: number, size: number, had: number, has: number) => {
      const more = has - had;
      if (hold === "MAX") return [at + more, size] as const;
      if (hold === "CENTER") return [at + more / 2, size] as const;
      return [at, hold === "STRETCH" ? size + more : size] as const;
    };
    const [x, width] = place(kit.hold[0], kit.x, kit.width, around.width, parent.width);
    const [y, height] = place(kit.hold[1], kit.y, kit.height, around.height, parent.height);
    if (Math.abs(width - node.width) > 0.01 || Math.abs(height - node.height) > 0.01) {
      if (kit.kind === "frame" || kit.kind === "rect") node.resize(fits(width), fits(height));
    }
    node.x = x;
    node.y = y;
  }

  #vector(node: VectorNode, kit: KitVector): void {
    node.vectorPaths = kit.paths.map(({ data, rule }) => ({ data, windingRule: rule }));
    node.fills = (kit.fills ?? []).map((paint) => paintOf(this.#supply, paint, this.#light));
    this.#strokes(node, kit.stroke);
    if (kit.stroke) {
      node.strokeWeight = kit.stroke.weight as number;
      node.strokeCap = kit.stroke.cap ?? "NONE";
      node.strokeJoin = kit.stroke.join ?? "MITER";
    }
  }

  /** What isn't said is as the font has it, and in the colour of the letters. */
  #underline(node: TextNode, start: number, end: number, how: KitUnderline): void {
    const length = (value: number | undefined) =>
      value === undefined ? { unit: "AUTO" as const } : { value, unit: "PIXELS" as const };
    node.setRangeTextDecorationStyle(start, end, how.style ?? "SOLID");
    node.setRangeTextDecorationOffset(start, end, length(how.offset));
    node.setRangeTextDecorationThickness(start, end, length(how.weight));
    // As with all colours, what an earlier run tied has to go first.
    node.setRangeTextDecorationColor(start, end, { value: "AUTO" });
    const paint = how.paint && paintOf(this.#supply, how.paint, this.#light);
    if (paint?.type === "SOLID") node.setRangeTextDecorationColor(start, end, { value: paint });
  }

  async #text(node: TextNode, kit: KitText): Promise<void> {
    if (node.componentPropertyReferences?.characters) node.componentPropertyReferences = null;
    const runs = await Promise.all(
      kit.runs.map(async (run) => ({ run, font: await this.#fonts.get(run) })),
    );
    const [first] = runs;
    if (first) node.fontName = first.font;
    node.characters = kit.runs.map(({ text }) => text).join("");
    let start = 0;
    for (const { run, font } of runs) {
      const end = start + run.text.length;
      node.setRangeFontName(start, end, font);
      node.setRangeFontSize(start, end, run.size);
      node.setRangeLetterSpacing(start, end, { value: run.spacing ?? 0, unit: "PIXELS" });
      node.setRangeLineHeight(
        start,
        end,
        run.line === undefined ? { unit: "AUTO" } : { value: run.line, unit: "PIXELS" },
      );
      node.setRangeFills(start, end, [paintOf(this.#supply, run.fill, this.#light)]);
      node.setRangeTextDecoration(
        start,
        end,
        run.underline ? "UNDERLINE" : run.strike ? "STRIKETHROUGH" : "NONE",
      );
      if (run.underline) this.#underline(node, start, end, run.underlined ?? {});
      node.setRangeTextCase(start, end, run.upper ? "UPPER" : "ORIGINAL");
      const size = run.sizeVariable && this.#supply.variable(run.sizeVariable, this.#light);
      if (size) node.setRangeBoundVariable(start, end, "fontSize", size);
      start = end;
    }
    this.#strokes(node, kit.stroke);
    if (kit.stroke) node.strokeWeight = kit.stroke.weight as number;
    node.textAlignHorizontal = kit.align ?? "LEFT";
    node.textTruncation = kit.cut ? "ENDING" : "DISABLED";
    if (kit.cut) node.maxLines = kit.cut;
    const wrap = kit.wrap ?? "AUTO";
    if (node.textWrapStyle !== undefined && node.textWrapStyle !== wrap) node.textWrapStyle = wrap;
    if (kit.across === "HUG") node.textAutoResize = "WIDTH_AND_HEIGHT";
    else {
      node.textAutoResize = "HEIGHT";
      // Given another height it would keep that one, and no longer take it from its lines.
      node.resize(fits(kit.width), node.height);
    }
    if (kit.property) {
      const list = this.texts.get(kit.property) ?? [];
      list.push(node);
      this.texts.set(kit.property, list);
    }
  }
}

/**
 * The layers of the stand-in. They keep what they are given, work out what auto layout makes of it, and
 * refuse what Figma refuses. What Figma sets by itself on a new layer (a white fill, cut edges, Inter)
 * is set here too, so that a plugin which forgets something is found out.
 */
import type {
  Constraint,
  Effect,
  FontName,
  LetterSpacing,
  LineHeight,
  LineLength,
  NodeField,
  Paint,
  PropertyDefinitions,
  PropertyReferences,
  Sizing,
  SolidPaint,
  TextField,
  VectorPath,
} from "../../../apps/figma/src/api.ts";
import type { Document } from "./document.ts";
import { lay } from "./layout.ts";
import { checkEffects, checkNumber, checkPaints, checkPath, Refused } from "./rules.ts";
import type { StandInVariable } from "./variables.ts";

const MOST_DATA = 100 * 1024;

/** What has a name, an id and a place for marks. */
export class Marked {
  readonly id: string;
  #name: string;
  readonly #data = new Map<string, string>();
  removed = false;

  constructor(id: string, name: string) {
    this.id = id;
    this.#name = name;
  }
  /** Throws when it was removed. */
  alive(where: string): void {
    if (this.removed) throw new Refused(where, `The node with id "${this.id}" does not exist`);
  }
  get name(): string {
    return this.#name;
  }
  set name(name: string) {
    this.alive("set_name");
    if (typeof name !== "string") throw new Refused("set_name", "expected a string");
    this.#name = name;
  }
  getSharedPluginData(namespace: string, key: string): string {
    this.alive("getSharedPluginData");
    return this.#data.get(`${namespace}/${key}`) ?? "";
  }
  setSharedPluginData(namespace: string, key: string, value: string): void {
    this.alive("setSharedPluginData");
    if (!/^[A-Za-z0-9_.]{3,}$/.test(namespace))
      throw new Refused("setSharedPluginData", "a namespace has three letters or more");
    if (typeof value !== "string") throw new Refused("setSharedPluginData", "expected a string");
    if (new TextEncoder().encode(value).length + key.length > MOST_DATA)
      throw new Refused("setSharedPluginData", "an entry can't be larger than 100 kB");
    if (value === "") this.#data.delete(`${namespace}/${key}`);
    else this.#data.set(`${namespace}/${key}`, value);
  }
  remove(): void {
    this.removed = true;
  }
}

export type AnyParent = StandInPage | StandInSection | StandInFrame;

/** The page that a layer is on, or null for one that is on none. */
export function pageOf(node: AnyParent | StandInNode): StandInPage | null {
  let at: AnyParent | StandInNode | null = node;
  while (at && at.type !== "PAGE") at = (at as StandInNode).parent;
  return at as StandInPage | null;
}

/** Whether a layer is in a component, or is one. */
const inComponent = (node: AnyParent | null): boolean => {
  for (
    let at: AnyParent | null = node;
    at;
    at = at.type === "PAGE" ? null : (at as StandInNode).parent
  )
    if (at.type === "COMPONENT") return true;
  return false;
};

/** The rules of who may lie in whom. */
function checkParent(parent: AnyParent, child: StandInNode): void {
  const where = "appendChild";
  parent.alive(where);
  child.alive(where);
  const no = (why: string) => new Refused(where, `Cannot move node. ${why}`);
  if (parent.type === "PAGE" && !(parent as StandInPage).loaded)
    throw no("The page has not been explicitly loaded. Call page.loadAsync() first.");
  if (parent.type === "COMPONENT_SET" && child.type !== "COMPONENT")
    throw no("A component set can only have components in it");
  if (child.type === "SECTION" && parent.type !== "PAGE" && parent.type !== "SECTION")
    throw no("A section node can only be a child of a section or a page");
  const holds = (node: StandInNode): boolean =>
    node.type === "COMPONENT" ||
    node.type === "COMPONENT_SET" ||
    ("children" in node && (node as StandInFrame).children.some(holds));
  if (parent.type !== "COMPONENT_SET" && inComponent(parent) && holds(child))
    throw no("A component can't be placed in a component");
  for (
    let at: AnyParent | null = parent;
    at;
    at = at.type === "PAGE" ? null : (at as StandInNode).parent
  )
    if ((at as unknown) === child) throw no("A node can't be placed in itself");
}

function insert(parent: AnyParent, list: StandInNode[], child: StandInNode, index: number): void {
  checkParent(parent, child);
  if (!Number.isInteger(index) || index < 0 || index > list.length)
    throw new Refused("insertChild", `index ${index} is out of 0 to ${list.length}`);
  const at = list.indexOf(child);
  child.leave();
  list.splice(at >= 0 && at < index ? index - 1 : index, 0, child);
  child.enter(parent);
}

export class StandInPage extends Marked {
  readonly type = "PAGE";
  readonly document: Document;
  readonly list: StandInNode[] = [];
  loaded = false;

  constructor(document: Document, name: string) {
    super(document.id(), name);
    this.document = document;
  }
  async loadAsync(): Promise<void> {
    this.loaded = true;
  }
  get children(): readonly StandInNode[] {
    if (!this.loaded)
      throw new Refused(
        "get_children",
        "The page has not been explicitly loaded. Call `await page.loadAsync()` first.",
      );
    return [...this.list];
  }
  appendChild(child: StandInNode): void {
    insert(this, this.list, child, this.list.length);
  }
  insertChild(index: number, child: StandInNode): void {
    insert(this, this.list, child, index);
  }
  override remove(): void {
    if (this.document.pages.length === 1)
      throw new Refused("remove", "The document has to have a page");
    super.remove();
    this.document.pages.splice(this.document.pages.indexOf(this), 1);
  }
}

/** What every layer has. */
export class StandInNode extends Marked {
  readonly type: string;
  readonly document: Document;
  parent: AnyParent | null = null;
  /** Its size and place have to be worked out again. */
  stale = false;
  readonly sizes: [number, number] = [100, 100];
  readonly spot: [number, number] = [0, 0];
  readonly bound = new Map<string, StandInVariable>();
  #positioning: "AUTO" | "ABSOLUTE" = "AUTO";
  #opacity = 1;
  #constraints: { horizontal: Constraint; vertical: Constraint } = {
    horizontal: "MIN",
    vertical: "MIN",
  };
  protected sizing: [Sizing, Sizing] = ["FIXED", "FIXED"];

  constructor(document: Document, type: string, name: string) {
    super(document.id(), name);
    this.document = document;
    this.type = type;
  }

  // Where it is in the tree.
  leave(): void {
    if (!this.parent) return;
    const { list } = this.parent;
    list.splice(list.indexOf(this), 1);
    const from = this.parent;
    this.parent = null;
    if (from.type !== "PAGE") {
      const node = from as StandInNode & { list: StandInNode[] };
      node.touch();
      // Figma has no empty component sets.
      if (node.type === "COMPONENT_SET" && node.list.length === 0) node.remove();
    }
  }
  enter(parent: AnyParent): void {
    this.parent = parent;
    if (!this.flows()) {
      this.#positioning = this.inLayout() ? this.#positioning : "AUTO";
      this.sizing = this.sizing.map((each) => (each === "FILL" ? "FIXED" : each)) as [
        Sizing,
        Sizing,
      ];
    }
    this.touch();
  }
  override remove(): void {
    this.alive("remove");
    this.leave();
    super.remove();
  }
  protected inLayout(): boolean {
    return this.parent !== null && "layoutMode" in this.parent && this.parent.layoutMode !== "NONE";
  }
  /** Whether an auto layout moves it. */
  flows(): boolean {
    return this.inLayout() && this.#positioning === "AUTO";
  }
  /** Something about it changed that the layout goes by. */
  touch(): void {
    let node: StandInNode = this;
    node.stale = true;
    while (node.flows()) {
      node = node.parent as StandInFrame;
      node.stale = true;
    }
  }
  /** Works out everything that its size and place depend on, from the outside in. */
  settle(): void {
    const above: StandInNode[] = [];
    for (let at: AnyParent | null = this as unknown as StandInFrame; at && at.type !== "PAGE"; ) {
      above.push(at as StandInNode);
      at = (at as StandInNode).parent;
    }
    for (const node of above.reverse()) if (node.stale && !node.flows()) lay(node);
  }
  takeSize(axis: 0 | 1, length: number): void {
    this.sizes[axis] = length;
  }
  takePlace([x, y]: readonly [number, number]): void {
    this.spot[0] = x;
    this.spot[1] = y;
  }

  // Its size and place.
  get x(): number {
    this.settle();
    return this.spot[0];
  }
  set x(x: number) {
    this.#move(0, x);
  }
  get y(): number {
    this.settle();
    return this.spot[1];
  }
  set y(y: number) {
    this.#move(1, y);
  }
  #move(axis: 0 | 1, to: number): void {
    this.alive(axis === 0 ? "set_x" : "set_y");
    checkNumber(axis === 0 ? "set_x" : "set_y", to);
    // Figma doesn't complain, but the layer stays where the layout has it.
    if (this.flows())
      throw new Refused(
        axis === 0 ? "set_x" : "set_y",
        "the auto layout around it says where it lies",
      );
    this.spot[axis] = to;
  }
  get width(): number {
    this.settle();
    return this.sizes[0];
  }
  get height(): number {
    this.settle();
    return this.sizes[1];
  }
  resize(width: number, height: number): void {
    this.alive("resize");
    checkNumber("resize", width, 0.01);
    checkNumber("resize", height, 0.01);
    this.settle();
    this.bound.delete("width");
    this.bound.delete("height");
    if (width !== this.sizes[0]) this.sizing[0] = "FIXED";
    if (height !== this.sizes[1]) this.sizing[1] = "FIXED";
    this.takeSize(0, width);
    this.takeSize(1, height);
    this.touch();
  }
  get opacity(): number {
    return this.#opacity;
  }
  set opacity(value: number) {
    if (!(value >= 0 && value <= 1))
      throw new Refused("set_opacity", "an opacity goes from 0 to 1");
    this.#opacity = value;
  }
  get constraints() {
    return this.#constraints;
  }
  set constraints(value: { horizontal: Constraint; vertical: Constraint }) {
    this.alive("set_constraints");
    this.#constraints = { ...value };
  }
  get layoutPositioning(): "AUTO" | "ABSOLUTE" {
    return this.#positioning;
  }
  set layoutPositioning(value: "AUTO" | "ABSOLUTE") {
    this.alive("set_layoutPositioning");
    if (value === "ABSOLUTE" && !this.inLayout())
      throw new Refused(
        "set_layoutPositioning",
        "Can only set layoutPositioning = ABSOLUTE if the parent node has layoutMode !== NONE",
      );
    this.touch();
    this.#positioning = value;
    this.sizing = this.sizing.map((each) => (each === "FILL" ? "FIXED" : each)) as [Sizing, Sizing];
    this.touch();
  }
  /** Whether it can be as large as its content. */
  protected canHug(): boolean {
    return false;
  }
  #size(axis: 0 | 1, value: Sizing): void {
    const where = axis === 0 ? "set_layoutSizingHorizontal" : "set_layoutSizingVertical";
    this.alive(where);
    if (value === "HUG" && !this.canHug())
      throw new Refused(where, "HUG can only be set on auto-layout frames or text nodes");
    if (value === "FILL") {
      if (!this.flows())
        throw new Refused(where, "FILL can only be set on children of auto-layout frames");
      // Figma turns one of the two to a fixed size and doesn't say which: the kit never asks.
      if ((this.parent as StandInFrame).sizing[axis] === "HUG")
        throw new Refused(where, "a child can't fill a frame that hugs it");
    }
    if (!this.canHug() && value === "FIXED" && !this.inLayout() && !("layoutMode" in this))
      throw new Refused(where, "this node has no auto layout and isn't in one");
    this.settle();
    this.bound.delete(axis === 0 ? "width" : "height");
    this.sizing[axis] = value;
    this.touch();
  }
  get layoutSizingHorizontal(): Sizing {
    return this.sizing[0];
  }
  set layoutSizingHorizontal(value: Sizing) {
    this.#size(0, value);
  }
  get layoutSizingVertical(): Sizing {
    return this.sizing[1];
  }
  set layoutSizingVertical(value: Sizing) {
    this.#size(1, value);
  }

  // Variables.
  protected fields(): readonly string[] {
    return ["width", "height"];
  }
  get boundVariables(): Record<string, { type: "VARIABLE_ALIAS"; id: string }> {
    return Object.fromEntries(
      [...this.bound].map(([field, { id }]) => [field, { type: "VARIABLE_ALIAS" as const, id }]),
    );
  }
  setBoundVariable(field: NodeField, variable: StandInVariable | null): void {
    const where = "setBoundVariable";
    this.alive(where);
    if (typeof variable === "string")
      throw new Refused(
        where,
        "Cannot call with documentAccess: dynamic-page. Pass a Variable instead.",
      );
    if (!this.fields().includes(field))
      throw new Refused(where, `the field "${field}" is not one of a ${this.type}`);
    if (variable === null) {
      this.bound.delete(field);
      return;
    }
    variable.alive(where);
    if (variable.resolvedType !== "FLOAT")
      throw new Refused(
        where,
        `"${variable.name}" is a ${variable.resolvedType}, and ${field} needs a FLOAT`,
      );
    if (field === "width" || field === "height") {
      const axis = field === "width" ? 0 : 1;
      if (this.sizing[axis] !== "FIXED") throw new Refused(where, `the ${field} isn't fixed`);
      this.settle();
      this.takeSize(axis, variable.number());
      this.touch();
    } else {
      (this as unknown as Record<string, number>)[field] = variable.number();
    }
    this.bound.set(field, variable);
  }
}

const cornerFields = ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"];
const strokeFields = [
  "strokeTopWeight",
  "strokeRightWeight",
  "strokeBottomWeight",
  "strokeLeftWeight",
];

/** What can be painted. */
export class StandInPainted extends StandInNode {
  #fills: readonly Paint[];
  #strokes: readonly Paint[] = [];
  #effects: readonly Effect[] = [];
  effectStyleId = "";
  #dash: readonly number[] = [];
  strokeAlign: "INSIDE" | "CENTER" | "OUTSIDE" = "INSIDE";
  #masks = false;
  #maskType: "ALPHA" | "VECTOR" | "LUMINANCE" = "ALPHA";

  constructor(document: Document, type: string, name: string, fill: readonly Paint[]) {
    super(document, type, name);
    this.#fills = fill;
  }
  get fills(): readonly Paint[] {
    return this.#fills;
  }
  set fills(paints: readonly Paint[]) {
    this.alive("set_fills");
    checkPaints("set_fills", paints);
    this.document.checkBound("set_fills", paints, this.#fills);
    this.#fills = structuredClone(paints);
  }
  get strokes(): readonly Paint[] {
    return this.#strokes;
  }
  set strokes(paints: readonly Paint[]) {
    this.alive("set_strokes");
    checkPaints("set_strokes", paints);
    this.document.checkBound("set_strokes", paints, this.#strokes);
    this.#strokes = structuredClone(paints);
    // Without a line its weights are no longer tied.
    if (paints.length === 0) for (const field of strokeFields) this.bound.delete(field);
    this.touch();
  }
  get isMask(): boolean {
    return this.#masks;
  }
  set isMask(value: boolean) {
    this.alive("set_isMask");
    if (typeof value !== "boolean") throw new Refused("set_isMask", "expected a boolean");
    this.#masks = value;
  }
  get maskType(): "ALPHA" | "VECTOR" | "LUMINANCE" {
    return this.#maskType;
  }
  set maskType(value: "ALPHA" | "VECTOR" | "LUMINANCE") {
    this.alive("set_maskType");
    if (!["ALPHA", "VECTOR", "LUMINANCE"].includes(value))
      throw new Refused("set_maskType", `no kind of mask: ${value}`);
    this.#maskType = value;
  }
  get dashPattern(): readonly number[] {
    return this.#dash;
  }
  set dashPattern(dashes: readonly number[]) {
    for (const dash of dashes) checkNumber("set_dashPattern", dash, 0);
    this.#dash = [...dashes];
  }
  get effects(): readonly Effect[] {
    return this.#effects;
  }
  set effects(effects: readonly Effect[]) {
    this.alive("set_effects");
    checkEffects("set_effects", effects);
    this.document.checkBound("set_effects", effects, this.#effects);
    this.checkSpread("set_effects", effects);
    this.#effects = structuredClone(effects);
    this.effectStyleId = "";
  }
  /** Which layers may have a shadow that is wider or narrower than they are. */
  protected checkSpread(_where: string, _effects: readonly Effect[]): void {}
  async setEffectStyleIdAsync(id: string): Promise<void> {
    this.alive("setEffectStyleIdAsync");
    if (id === "") {
      this.effectStyleId = "";
      return;
    }
    const style = this.document.effectStyles.find((each) => each.id === id);
    if (!style) throw new Refused("setEffectStyleIdAsync", `no style has the id "${id}"`);
    this.checkSpread("setEffectStyleIdAsync", style.effects);
    this.#effects = structuredClone(style.effects);
    this.effectStyleId = id;
  }
}

export class StandInBox extends StandInPainted {
  protected readonly numbers: Record<string, number> = Object.fromEntries([
    ...cornerFields.map((field) => [field, 0]),
    ...strokeFields.map((field) => [field, 1]),
  ]);

  /** Sets a number that takes a part in the layout or the look, and unties it from its variable. */
  protected put(field: string, value: number, least = 0): void {
    this.alive(`set_${field}`);
    checkNumber(`set_${field}`, value, least);
    this.numbers[field] = value;
    this.bound.delete(field);
    this.touch();
  }
  protected override fields(): readonly string[] {
    return [...super.fields(), ...cornerFields, ...strokeFields, "strokeWeight"];
  }
  get topLeftRadius() {
    return this.numbers.topLeftRadius ?? 0;
  }
  set topLeftRadius(value: number) {
    this.put("topLeftRadius", value);
  }
  get topRightRadius() {
    return this.numbers.topRightRadius ?? 0;
  }
  set topRightRadius(value: number) {
    this.put("topRightRadius", value);
  }
  get bottomRightRadius() {
    return this.numbers.bottomRightRadius ?? 0;
  }
  set bottomRightRadius(value: number) {
    this.put("bottomRightRadius", value);
  }
  get bottomLeftRadius() {
    return this.numbers.bottomLeftRadius ?? 0;
  }
  set bottomLeftRadius(value: number) {
    this.put("bottomLeftRadius", value);
  }
  get strokeTopWeight() {
    return this.numbers.strokeTopWeight ?? 0;
  }
  set strokeTopWeight(value: number) {
    this.put("strokeTopWeight", value);
  }
  get strokeRightWeight() {
    return this.numbers.strokeRightWeight ?? 0;
  }
  set strokeRightWeight(value: number) {
    this.put("strokeRightWeight", value);
  }
  get strokeBottomWeight() {
    return this.numbers.strokeBottomWeight ?? 0;
  }
  set strokeBottomWeight(value: number) {
    this.put("strokeBottomWeight", value);
  }
  get strokeLeftWeight() {
    return this.numbers.strokeLeftWeight ?? 0;
  }
  set strokeLeftWeight(value: number) {
    this.put("strokeLeftWeight", value);
  }
  set strokeWeight(value: number) {
    for (const field of strokeFields) this.put(field, value);
  }
}

const WHITE: readonly Paint[] = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
const BLACK: readonly Paint[] = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 } }];

export class StandInRectangle extends StandInBox {
  constructor(document: Document) {
    super(document, "RECTANGLE", "Rectangle", [
      { type: "SOLID", color: { r: 0.85, g: 0.85, b: 0.85 } },
    ]);
  }
}

const layoutFields = ["itemSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"];

export class StandInFrame extends StandInBox {
  readonly list: StandInNode[] = [];
  #mode: "NONE" | "HORIZONTAL" | "VERTICAL" | "GRID" = "NONE";
  #main: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN" = "MIN";
  #cross: "MIN" | "CENTER" | "MAX" | "BASELINE" = "MIN";
  #inside = false;
  #turned = false;
  #least: number | null = null;
  #clips = true;

  constructor(document: Document, type: "FRAME" | "COMPONENT" | "COMPONENT_SET" = "FRAME") {
    super(document, type, type === "FRAME" ? "Frame" : "Component", WHITE);
    for (const field of layoutFields) this.numbers[field] = 0;
  }
  get children(): readonly StandInNode[] {
    this.alive("get_children");
    return [...this.list];
  }
  appendChild(child: StandInNode): void {
    insert(this, this.list, child, this.list.length);
  }
  insertChild(index: number, child: StandInNode): void {
    insert(this, this.list, child, index);
  }
  get clipsContent(): boolean {
    return this.#clips;
  }
  set clipsContent(value: boolean) {
    this.#clips = value;
    if (!value) this.checkSpread("set_clipsContent", this.effects);
  }
  protected override checkSpread(where: string, effects: readonly Effect[]): void {
    const spreads = effects.some((effect) => "spread" in effect && effect.spread);
    const shown = this.fills.some(
      (fill) => fill.type !== "SOLID" || fill.opacity === undefined || fill.opacity > 0,
    );
    if (spreads && !(this.#clips && shown))
      throw new Refused(
        where,
        "a shadow's spread is only for frames with a visible fill that clip their content",
      );
  }
  protected override canHug(): boolean {
    return this.#mode !== "NONE";
  }
  get layoutMode(): "NONE" | "HORIZONTAL" | "VERTICAL" | "GRID" {
    return this.#mode;
  }
  set layoutMode(value: "NONE" | "HORIZONTAL" | "VERTICAL" | "GRID") {
    this.alive("set_layoutMode");
    if (this.type === "COMPONENT_SET" && value !== "NONE")
      throw new Refused("set_layoutMode", "the kit lays out a component set by itself");
    if (value === this.#mode) return;
    this.settle();
    // A frame hugs its content as soon as it has a layout, as in Figma.
    if (this.#mode === "NONE") this.sizing = ["HUG", "HUG"];
    this.#mode = value;
    if (value === "NONE") {
      this.sizing = ["FIXED", "FIXED"];
      for (const child of this.list) child.enter(this);
    }
    this.touch();
  }
  #layout(where: string): void {
    this.alive(where);
    if (this.#mode === "NONE") throw new Refused(where, "the frame has no auto layout");
    this.touch();
  }
  get primaryAxisAlignItems() {
    return this.#main;
  }
  set primaryAxisAlignItems(value: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN") {
    this.#layout("set_primaryAxisAlignItems");
    this.#main = value;
  }
  get counterAxisAlignItems() {
    return this.#cross;
  }
  set counterAxisAlignItems(value: "MIN" | "CENTER" | "MAX" | "BASELINE") {
    this.#layout("set_counterAxisAlignItems");
    this.#cross = value;
  }
  get strokesIncludedInLayout(): boolean {
    return this.#inside;
  }
  set strokesIncludedInLayout(value: boolean) {
    this.#layout("set_strokesIncludedInLayout");
    this.#inside = value;
  }
  get itemReverseZIndex(): boolean {
    return this.#turned;
  }
  set itemReverseZIndex(value: boolean) {
    this.#layout("set_itemReverseZIndex");
    this.#turned = value;
  }
  get minHeight(): number | null {
    return this.#least;
  }
  set minHeight(value: number | null) {
    this.alive("set_minHeight");
    if (value !== null) {
      if (this.#mode === "NONE" && !this.inLayout())
        throw new Refused("set_minHeight", "only for auto-layout frames and their children");
      checkNumber("set_minHeight", value, 0.01);
    }
    this.#least = value;
    this.bound.delete("minHeight");
    this.touch();
  }
  protected override fields(): readonly string[] {
    return [...super.fields(), "minHeight", ...(this.#mode === "NONE" ? [] : layoutFields)];
  }
  #space(field: string, value: number, least = 0): void {
    this.#layout(`set_${field}`);
    this.put(field, value, least);
  }
  get itemSpacing() {
    return this.numbers.itemSpacing ?? 0;
  }
  set itemSpacing(value: number) {
    this.#space("itemSpacing", value, Number.NEGATIVE_INFINITY);
  }
  get paddingTop() {
    return this.numbers.paddingTop ?? 0;
  }
  set paddingTop(value: number) {
    this.#space("paddingTop", value);
  }
  get paddingRight() {
    return this.numbers.paddingRight ?? 0;
  }
  set paddingRight(value: number) {
    this.#space("paddingRight", value);
  }
  get paddingBottom() {
    return this.numbers.paddingBottom ?? 0;
  }
  set paddingBottom(value: number) {
    this.#space("paddingBottom", value);
  }
  get paddingLeft() {
    return this.numbers.paddingLeft ?? 0;
  }
  set paddingLeft(value: number) {
    this.#space("paddingLeft", value);
  }
  resizeWithoutConstraints(width: number, height: number): void {
    checkNumber("resizeWithoutConstraints", width, 0.01);
    checkNumber("resizeWithoutConstraints", height, 0.01);
    this.sizing = ["FIXED", "FIXED"];
    this.sizes[0] = width;
    this.sizes[1] = height;
    this.touch();
  }
  /** Children that no layout moves follow their constraints. */
  override takeSize(axis: 0 | 1, length: number): void {
    const before = this.sizes[axis];
    super.takeSize(axis, length);
    const more = length - before;
    if (Math.abs(more) < 1e-9) return;
    for (const child of this.list) {
      if (child.flows()) continue;
      const hold = child.constraints[axis === 0 ? "horizontal" : "vertical"];
      const [size, spot] = [child.sizes[axis], child.spot[axis]];
      const times = before > 0 ? length / before : 1;
      if (hold === "MAX") child.spot[axis] = spot + more;
      if (hold === "CENTER") child.spot[axis] = spot + more / 2;
      if (hold === "SCALE") child.spot[axis] = spot * times;
      if (hold === "STRETCH") child.takeSize(axis, Math.max(0.01, size + more));
      if (hold === "SCALE") child.takeSize(axis, Math.max(0.01, size * times));
      if (hold === "STRETCH" || hold === "SCALE") child.stale = true;
    }
  }
}

/** A component, or a set of them: what can have properties. */
class StandInHolder extends StandInFrame {
  description = "";
  #links: readonly { uri: string }[] = [];
  readonly #texts = new Map<string, string>();

  get documentationLinks(): readonly { uri: string }[] {
    return this.#links;
  }
  set documentationLinks(links: readonly { uri: string }[]) {
    if (links.length > 1 || links.some(({ uri }) => !/^https?:\/\/\S+$/.test(uri)))
      throw new Refused("set_documentationLinks", "one link at most, and it has to be a valid URI");
    this.#links = structuredClone(links);
  }
  /** Throws for one that can't have properties of its own. */
  protected holds(where: string): void {
    this.alive(where);
  }
  protected variants(): PropertyDefinitions {
    return {};
  }
  get componentPropertyDefinitions(): PropertyDefinitions {
    this.holds("get_componentPropertyDefinitions");
    const texts = [...this.#texts].map(
      ([name, defaultValue]) => [name, { type: "TEXT", defaultValue }] as const,
    );
    return { ...this.variants(), ...Object.fromEntries(texts) };
  }
  addComponentProperty(name: string, type: "TEXT", value: string): string {
    this.holds("addComponentProperty");
    if (type !== "TEXT" || typeof value !== "string")
      throw new Refused("addComponentProperty", "the kit only has properties for text");
    if (name === "" || name.includes("#"))
      throw new Refused("addComponentProperty", `"${name}" is no name`);
    const full = `${name}#${this.document.id()}`;
    this.#texts.set(full, value);
    return full;
  }
  #own(where: string, name: string): void {
    this.holds(where);
    if (!this.#texts.has(name))
      throw new Refused(where, `Could not find a component property with name: '${name}'`);
  }
  editComponentProperty(name: string, { defaultValue }: { defaultValue: string }): string {
    this.#own("editComponentProperty", name);
    this.#texts.set(name, defaultValue);
    for (const text of this.#tied(name)) text.show(defaultValue);
    return name;
  }
  deleteComponentProperty(name: string): void {
    this.#own("deleteComponentProperty", name);
    this.#texts.delete(name);
    for (const text of this.#tied(name)) text.componentPropertyReferences = null;
  }
  #tied(name: string, nodes: readonly StandInNode[] = this.list): StandInText[] {
    return nodes.flatMap((node) => {
      if (node instanceof StandInFrame) return this.#tied(name, node.list);
      if (!(node instanceof StandInText)) return [];
      return node.componentPropertyReferences?.characters === name ? [node] : [];
    });
  }
}

export class StandInComponent extends StandInHolder {
  constructor(document: Document) {
    super(document, "COMPONENT");
    this.fills = [];
  }
  protected override holds(where: string): void {
    super.holds(where);
    if (this.parent?.type === "COMPONENT_SET")
      throw new Refused(
        where,
        "Can only be used on a component set or a component that is no variant",
      );
  }
}

/** Reads "variant=outline, size=sm". */
function valuesOf(name: string): Map<string, string> | undefined {
  const pairs = name.split(", ").map((pair) => pair.split("="));
  const fine = (part: string) => part !== "" && part === part.trim();
  return pairs.every((pair) => pair.length === 2 && pair.every(fine))
    ? new Map(pairs as [string, string][])
    : undefined;
}

export class StandInComponentSet extends StandInHolder {
  constructor(document: Document) {
    super(document, "COMPONENT_SET");
    this.fills = [];
  }
  /** What Figma shows as "conflicting" on a component set. */
  conflicts(): string[] {
    const found: string[] = [];
    const all = this.list.map(({ name }) => ({ name, values: valuesOf(name) }));
    const [first] = all;
    const seen = new Set<string>();
    for (const { name, values } of all) {
      if (!values) found.push(`"${name}" is no list of properties`);
      else if (first?.values && [...values.keys()].join() !== [...first.values.keys()].join())
        found.push(`"${name}" has other properties than "${first.name}"`);
      if (seen.has(name)) found.push(`"${name}" is there twice`);
      seen.add(name);
    }
    return found;
  }
  protected override variants(): PropertyDefinitions {
    const [conflict] = this.conflicts();
    if (conflict)
      throw new Refused(
        "get_componentPropertyDefinitions",
        `Component set for node has existing errors: ${conflict}`,
      );
    return Object.fromEntries(
      [...(valuesOf(this.list[0]?.name ?? "") ?? [])].map(([name, defaultValue]) => [
        name,
        { type: "VARIANT", defaultValue },
      ]),
    );
  }
}

export interface Letter {
  font: FontName;
  size: number;
  spacing: LetterSpacing;
  line: LineHeight;
  fills: readonly Paint[];
  decoration: "NONE" | "UNDERLINE" | "STRIKETHROUGH";
  /** How the line under the letter is drawn. Only what is underlined has it. */
  underline: {
    style: "SOLID" | "DOTTED" | "WAVY";
    offset: LineLength;
    thickness: LineLength;
    color: SolidPaint | "AUTO";
  };
  case: "ORIGINAL" | "UPPER";
}

const AUTO: Letter["underline"] = {
  style: "SOLID",
  offset: { unit: "AUTO" },
  thickness: { unit: "AUTO" },
  color: "AUTO",
};
const INTER: FontName = { family: "Inter", style: "Regular" };
export const mixed = Symbol("mixed");

export class StandInText extends StandInPainted {
  #characters = "";
  /** The look of each letter. */
  letters: Letter[] = [];
  #first: Letter = {
    font: INTER,
    size: 12,
    spacing: { value: 0, unit: "PERCENT" },
    line: { unit: "AUTO" },
    fills: BLACK,
    decoration: "NONE",
    underline: AUTO,
    case: "ORIGINAL",
  };
  #align: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFIED" = "LEFT";
  #resizes: "NONE" | "WIDTH_AND_HEIGHT" | "HEIGHT" | "TRUNCATE" = "WIDTH_AND_HEIGHT";
  #truncates: "DISABLED" | "ENDING" = "DISABLED";
  #most: number | null = null;
  #wraps: "AUTO" | "BALANCE" | "PRETTY" = "AUTO";
  #references: PropertyReferences | null = null;
  strokeWeight = 1;

  constructor(document: Document) {
    super(document, "TEXT", "Text", BLACK);
    this.sizing = ["HUG", "HUG"];
    this.sizes[0] = 0;
    this.sizes[1] = 14;
  }
  #font(where: string, more: readonly FontName[] = []): void {
    this.alive(where);
    const used = this.letters.length > 0 ? this.letters : [this.#first];
    for (const font of [...used.map(({ font }) => font), ...more])
      this.document.checkFont(where, font);
  }
  protected override canHug(): boolean {
    return true;
  }
  natural(axis: 0 | 1): number {
    const wide = this.#resizes === "WIDTH_AND_HEIGHT" ? null : this.sizes[0];
    return this.document.measure(this, wide)[axis];
  }
  get characters(): string {
    return this.#characters;
  }
  set characters(text: string) {
    this.#font("set_characters");
    this.show(text);
  }
  /** As a component property does it too. */
  show(text: string): void {
    const look = this.letters[0] ?? this.#first;
    this.#characters = text;
    this.letters = Array.from({ length: text.length }, () => look);
    this.touch();
  }
  override get fills(): readonly Paint[] {
    return this.letters[0]?.fills ?? this.#first.fills;
  }
  override set fills(paints: readonly Paint[]) {
    checkPaints("set_fills", paints);
    this.document.checkBound("set_fills", paints, this.#painted(0, this.letters.length));
    this.#all({ fills: structuredClone(paints) });
  }
  /** What these letters are filled with now. */
  #painted(start: number, end: number): Paint[] {
    const looks = new Set(this.letters.length > 0 ? this.letters.slice(start, end) : [this.#first]);
    return [...looks].flatMap(({ fills }) => fills);
  }
  /** Letters that looked alike go on being one and the same look, for there are thousands of them. */
  #changed(change: Partial<Letter>): (letter: Letter) => Letter {
    const known = new Map<Letter, Letter>();
    return (letter) => {
      const next = known.get(letter) ?? { ...letter, ...change };
      known.set(letter, next);
      return next;
    };
  }
  #all(change: Partial<Letter>): void {
    this.letters = this.letters.map(this.#changed(change));
    this.#first = { ...this.#first, ...change };
    this.touch();
  }
  #range(where: string, start: number, end: number, change: Partial<Letter>, font = true): void {
    if (font) this.#font(where, change.font ? [change.font] : []);
    if (!(start >= 0 && end > start && end <= this.#characters.length))
      throw new Refused(
        where,
        `the range ${start} to ${end} isn't in ${this.#characters.length} letters`,
      );
    const changed = this.#changed(change);
    this.letters = this.letters.map((letter, at) =>
      at >= start && at < end ? changed(letter) : letter,
    );
    this.touch();
  }
  get fontName(): FontName | symbol {
    const [first] = this.letters;
    if (!first) return this.#first.font;
    const same = this.letters.every(
      ({ font }) => font.family === first.font.family && font.style === first.font.style,
    );
    return same ? first.font : mixed;
  }
  set fontName(font: FontName) {
    this.alive("set_fontName");
    this.document.checkFont("set_fontName", font);
    this.#all({ font });
  }
  get fontSize(): number {
    return this.letters[0]?.size ?? this.#first.size;
  }
  set fontSize(size: number) {
    this.#font("set_fontSize");
    checkNumber("set_fontSize", size, 1);
    this.#all({ size });
  }
  getRangeAllFontNames(start: number, end: number): FontName[] {
    this.alive("getRangeAllFontNames");
    if (start >= end || end > this.letters.length)
      throw new Refused("getRangeAllFontNames", `no letters from ${start} to ${end}`);
    const fonts = this.letters.slice(start, end).map(({ font }) => font);
    const same = (a: FontName, b: FontName) => a.family === b.family && a.style === b.style;
    return fonts.filter((font, at) => fonts.findIndex((other) => same(other, font)) === at);
  }
  setRangeFontName(start: number, end: number, font: FontName): void {
    this.#range("setRangeFontName", start, end, { font });
  }
  setRangeFontSize(start: number, end: number, size: number): void {
    checkNumber("setRangeFontSize", size, 1);
    this.#range("setRangeFontSize", start, end, { size });
  }
  setRangeLetterSpacing(start: number, end: number, spacing: LetterSpacing): void {
    checkNumber("setRangeLetterSpacing", spacing.value);
    this.#range("setRangeLetterSpacing", start, end, { spacing });
  }
  setRangeLineHeight(start: number, end: number, line: LineHeight): void {
    if (line.unit !== "AUTO") checkNumber("setRangeLineHeight", line.value, 0);
    this.#range("setRangeLineHeight", start, end, { line });
  }
  setRangeFills(start: number, end: number, fills: Paint[]): void {
    checkPaints("setRangeFills", fills);
    this.document.checkBound("setRangeFills", fills, this.#painted(start, end));
    this.#range("setRangeFills", start, end, { fills: structuredClone(fills) }, false);
  }
  /** How a line was drawn stays when there is one again. */
  setRangeTextDecoration(start: number, end: number, decoration: Letter["decoration"]): void {
    this.#range("setRangeTextDecoration", start, end, { decoration });
  }
  #underline(where: string, start: number, end: number, how: Partial<Letter["underline"]>): void {
    const now = this.letters[start]?.underline ?? AUTO;
    if (this.letters.slice(start, end).some(({ decoration }) => decoration !== "UNDERLINE"))
      throw new Refused(where, "the text isn't underlined");
    this.#range(where, start, end, { underline: { ...now, ...how } });
  }
  setRangeTextDecorationStyle(
    start: number,
    end: number,
    style: Letter["underline"]["style"],
  ): void {
    this.#underline("setRangeTextDecorationStyle", start, end, { style });
  }
  setRangeTextDecorationOffset(start: number, end: number, offset: LineLength): void {
    const where = "setRangeTextDecorationOffset";
    if (offset.unit !== "AUTO") checkNumber(where, offset.value);
    this.#underline(where, start, end, { offset });
  }
  setRangeTextDecorationThickness(start: number, end: number, thickness: LineLength): void {
    const where = "setRangeTextDecorationThickness";
    if (thickness.unit !== "AUTO") checkNumber(where, thickness.value, 0);
    this.#underline(where, start, end, { thickness });
  }
  setRangeTextDecorationColor(
    start: number,
    end: number,
    { value }: { value: SolidPaint | "AUTO" },
  ): void {
    const where = "setRangeTextDecorationColor";
    if (value !== "AUTO") {
      const now = this.letters.slice(start, end).map(({ underline }) => underline.color);
      checkPaints(where, [value]);
      this.document.checkBound(
        where,
        [value],
        [...new Set(now)].filter((color) => color !== "AUTO"),
      );
    }
    this.#underline(where, start, end, { color: value });
  }
  setRangeTextCase(start: number, end: number, value: Letter["case"]): void {
    this.#range("setRangeTextCase", start, end, { case: value });
  }
  setRangeBoundVariable(
    start: number,
    end: number,
    field: TextField,
    variable: StandInVariable | null,
  ): void {
    const where = "setRangeBoundVariable";
    if (variable === null) {
      this.#range(where, start, end, {});
      return;
    }
    variable.alive(where);
    if (variable.resolvedType !== "FLOAT")
      throw new Refused(where, `"${variable.name}" is no number, and ${field} needs one`);
    const value = variable.number();
    if (field === "fontSize") this.#range(where, start, end, { size: value });
    else {
      const [letter] = this.letters.slice(start, end);
      const font = this.document.closest(letter?.font ?? INTER, value);
      this.#range(where, start, end, { font });
    }
    this.bound.set(`${field}/${start}`, variable);
  }
  get textAlignHorizontal() {
    return this.#align;
  }
  set textAlignHorizontal(value: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFIED") {
    this.#font("set_textAlignHorizontal");
    this.#align = value;
  }
  get textAutoResize() {
    return this.#resizes;
  }
  set textAutoResize(value: "NONE" | "WIDTH_AND_HEIGHT" | "HEIGHT" | "TRUNCATE") {
    this.#font("set_textAutoResize");
    this.settle();
    this.#resizes = value;
    this.sizing =
      value === "WIDTH_AND_HEIGHT"
        ? ["HUG", "HUG"]
        : [
            this.sizing[0] === "HUG" ? "FIXED" : this.sizing[0],
            value === "HEIGHT" ? "HUG" : "FIXED",
          ];
    this.touch();
  }
  override get layoutSizingHorizontal(): Sizing {
    return super.layoutSizingHorizontal;
  }
  override set layoutSizingHorizontal(value: Sizing) {
    if (value !== "HUG" && this.#resizes === "WIDTH_AND_HEIGHT")
      throw new Refused(
        "set_layoutSizingHorizontal",
        "the text still takes its width from its letters",
      );
    super.layoutSizingHorizontal = value;
  }
  /** One that is given another height than its letters have keeps it from then on. */
  override resize(width: number, height: number): void {
    this.#font("resize");
    const grows = this.#resizes === "HEIGHT" && Math.abs(height - this.height) < 0.001;
    super.resize(width, height);
    this.#resizes = grows ? "HEIGHT" : "NONE";
    this.sizing[1] = grows ? "HUG" : "FIXED";
  }
  get textTruncation() {
    return this.#truncates;
  }
  set textTruncation(value: "DISABLED" | "ENDING") {
    this.#font("set_textTruncation");
    this.#truncates = value;
    if (value === "DISABLED") this.#most = null;
    this.touch();
  }
  get maxLines(): number | null {
    return this.#most;
  }
  set maxLines(value: number | null) {
    if (value !== null) {
      checkNumber("set_maxLines", value, 1);
      if (this.#truncates !== "ENDING")
        throw new Refused("set_maxLines", "only when textTruncation is ENDING");
    }
    this.#most = value;
    this.touch();
  }
  get textWrapStyle(): "AUTO" | "BALANCE" | "PRETTY" | undefined {
    return this.document.wraps ? this.#wraps : undefined;
  }
  set textWrapStyle(value: "AUTO" | "BALANCE" | "PRETTY") {
    if (!this.document.wraps)
      throw new TypeError("Cannot add property textWrapStyle, object is not extensible");
    this.#font("set_textWrapStyle");
    this.#wraps = value;
    this.touch();
  }
  get componentPropertyReferences(): PropertyReferences | null {
    return this.#references;
  }
  set componentPropertyReferences(value: PropertyReferences | null) {
    const where = "set_componentPropertyReferences";
    this.alive(where);
    if (!inComponent(this.parent)) throw new Refused(where, "the layer isn't in a component");
    const name = value?.characters;
    if (name !== undefined) {
      let holder: AnyParent | null = this.parent;
      while (holder instanceof StandInNode && !(holder instanceof StandInComponent))
        holder = holder.parent;
      if (holder instanceof StandInComponent && holder.parent instanceof StandInComponentSet)
        holder = holder.parent;
      const shown = holder instanceof StandInHolder && holder.componentPropertyDefinitions[name];
      if (!shown)
        throw new Refused(where, `Could not find a component property with name: '${name}'`);
      this.show(String(shown.defaultValue));
    }
    this.#references = value;
  }
}

export class StandInVector extends StandInPainted {
  #paths: readonly VectorPath[] = [];
  strokeWeight = 1;
  strokeCap = "NONE";
  strokeJoin = "MITER";
  constructor(document: Document) {
    super(document, "VECTOR", "Vector", []);
    this.strokes = BLACK;
    this.strokeAlign = "CENTER";
  }
  get vectorPaths(): readonly VectorPath[] {
    return this.#paths;
  }
  /** The layer becomes as large as its paths. */
  set vectorPaths(paths: readonly VectorPath[]) {
    this.alive("set_vectorPaths");
    for (const path of paths) checkPath("set_vectorPaths", path);
    this.#paths = structuredClone(paths);
    const [width, height] = this.document.reach(paths);
    this.sizes[0] = width;
    this.sizes[1] = height;
    this.touch();
  }
}

export class StandInSection extends StandInNode {
  readonly list: StandInNode[] = [];
  #fills: readonly Paint[] = WHITE;
  constructor(document: Document) {
    super(document, "SECTION", "Section");
  }
  get fills(): readonly Paint[] {
    return this.#fills;
  }
  set fills(paints: readonly Paint[]) {
    checkPaints("set_fills", paints);
    this.document.checkBound("set_fills", paints);
    this.#fills = structuredClone(paints);
  }
  get children(): readonly StandInNode[] {
    this.alive("get_children");
    return [...this.list];
  }
  appendChild(child: StandInNode): void {
    insert(this, this.list, child, this.list.length);
  }
  insertChild(index: number, child: StandInNode): void {
    insert(this, this.list, child, index);
  }
  override resize(): void {
    throw new Refused("resize", "a section has no resize(), only resizeWithoutConstraints()");
  }
  resizeWithoutConstraints(width: number, height: number): void {
    checkNumber("resizeWithoutConstraints", width, 0.01);
    checkNumber("resizeWithoutConstraints", height, 0.01);
    this.sizes[0] = width;
    this.sizes[1] = height;
  }
}

/** A text in stretches of letters that look alike. */
export function stretchesOf({
  letters,
  characters,
}: StandInText): { look: Letter; text: string }[] {
  const found: { look: Letter; key: string; text: string }[] = [];
  letters.forEach((look, at) => {
    const last = found.at(-1);
    const letter = characters[at] ?? "";
    const key = last?.look === look ? last.key : JSON.stringify(look);
    if (last?.key === key) last.text += letter;
    else found.push({ look, key, text: letter });
  });
  return found;
}

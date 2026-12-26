/**
 * The part of Figma's plugin API that the kit uses, and nothing more. The plugin is written against
 * this, and so is the stand-in that its tests run in (scripts/figma/stand-in). That it says the same as
 * Figma's own types is checked by scripts/figma/api.test.ts.
 */

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}
export interface Rgb1 extends Rgb {
  readonly a: number;
}

export interface VariableAlias {
  readonly type: "VARIABLE_ALIAS";
  readonly id: string;
}
/** So many percent of another colour. */
export interface ComposedColor {
  readonly color: VariableAlias;
  readonly opacity: number;
}
export type VariableValue = boolean | string | number | Rgb | Rgb1 | VariableAlias | ComposedColor;
export type VariableType = "BOOLEAN" | "COLOR" | "FLOAT" | "STRING";

export interface SolidPaint {
  readonly type: "SOLID";
  readonly color: Rgb;
  readonly opacity?: number;
  readonly boundVariables?: { color?: VariableAlias };
}
export type Transform = [[number, number, number], [number, number, number]];
export interface ColorStop {
  readonly position: number;
  readonly color: Rgb1;
  readonly boundVariables?: { color?: VariableAlias };
}
export interface GradientPaint {
  readonly type: "GRADIENT_LINEAR" | "GRADIENT_RADIAL" | "GRADIENT_ANGULAR";
  readonly gradientTransform: Transform;
  readonly gradientStops: readonly ColorStop[];
}
export interface ImagePaint {
  readonly type: "IMAGE";
  readonly scaleMode: "FILL" | "FIT";
  readonly imageHash: string | null;
}
export type Paint = SolidPaint | GradientPaint | ImagePaint;

export interface ShadowEffect {
  readonly type: "DROP_SHADOW" | "INNER_SHADOW";
  readonly color: Rgb1;
  readonly offset: { readonly x: number; readonly y: number };
  readonly radius: number;
  readonly spread?: number;
  readonly visible: boolean;
  readonly blendMode: "NORMAL";
  /** Only for a shadow under a layer: whether what is see-through in the layer lets it through. */
  readonly showShadowBehindNode?: boolean;
  readonly boundVariables?: { color?: VariableAlias };
}
export interface BlurEffect {
  readonly type: "BACKGROUND_BLUR" | "LAYER_BLUR";
  readonly blurType: "NORMAL";
  readonly radius: number;
  readonly visible: boolean;
}
export type Effect = ShadowEffect | BlurEffect;

export interface FontName {
  readonly family: string;
  readonly style: string;
}

/** What nodes, variables, collections and styles have in common: a place for our marks. */
export interface Marked {
  readonly id: string;
  name: string;
  getSharedPluginData(namespace: string, key: string): string;
  setSharedPluginData(namespace: string, key: string, value: string): void;
  remove(): void;
}

export interface Variable extends Marked {
  description: string;
  readonly variableCollectionId: string;
  readonly resolvedType: string;
  scopes: string[];
  setValueForMode(modeId: string, value: VariableValue): void;
  setVariableCodeSyntax(platform: "WEB", value: string): void;
}
export interface VariableCollection extends Marked {
  readonly modes: { modeId: string; name: string }[];
  readonly defaultModeId: string;
  addMode(name: string): string;
  renameMode(modeId: string, name: string): void;
}

export interface Style extends Marked {
  description: string;
}
export type LetterSpacing = { readonly value: number; readonly unit: "PIXELS" | "PERCENT" };
export type LineHeight =
  { readonly value: number; readonly unit: "PIXELS" | "PERCENT" } | { readonly unit: "AUTO" };
export type TextField = "fontSize" | "fontWeight";
export interface TextStyle extends Style {
  fontName: FontName;
  fontSize: number;
  letterSpacing: LetterSpacing;
  lineHeight: LineHeight;
  setBoundVariable(field: TextField, variable: Variable | null): void;
}
export interface EffectStyle extends Style {
  get effects(): readonly unknown[];
  set effects(effects: readonly Effect[]);
}

export type NodeType =
  | "PAGE"
  | "SECTION"
  | "FRAME"
  | "COMPONENT"
  | "COMPONENT_SET"
  | "RECTANGLE"
  | "TEXT"
  | "VECTOR"
  | "INSTANCE";

export interface BaseNode extends Marked {
  readonly type: string;
  readonly removed: boolean;
}
export interface Parent {
  readonly children: readonly SceneNode[];
  appendChild(child: SceneNode): void;
  insertChild(index: number, child: SceneNode): void;
}
export type Sizing = "FIXED" | "HUG" | "FILL";
export type Constraint = "MIN" | "CENTER" | "MAX" | "STRETCH" | "SCALE";
/** A field that can be bound to a variable. */
export type NodeField =
  | "width"
  | "height"
  | "minHeight"
  | "itemSpacing"
  | "paddingTop"
  | "paddingRight"
  | "paddingBottom"
  | "paddingLeft"
  | "topLeftRadius"
  | "topRightRadius"
  | "bottomRightRadius"
  | "bottomLeftRadius"
  | "strokeWeight"
  | "strokeTopWeight"
  | "strokeRightWeight"
  | "strokeBottomWeight"
  | "strokeLeftWeight";

export interface SceneNode extends BaseNode {
  readonly parent: { readonly id: string } | null;
  x: number;
  y: number;
  readonly width: number;
  readonly height: number;
}

/** What frames, rectangles, texts and vectors share. */
export interface DrawnNode extends SceneNode {
  opacity: number;
  layoutPositioning: "AUTO" | "ABSOLUTE";
  layoutSizingHorizontal: Sizing;
  layoutSizingVertical: Sizing;
  /** The next two are read to see what is bound already. */
  readonly boundVariables?: object;
  setBoundVariable(field: NodeField, variable: Variable | null): void;
  resize(width: number, height: number): void;
}
export interface PaintedNode extends DrawnNode {
  constraints: { readonly horizontal: Constraint; readonly vertical: Constraint };
  get strokes(): readonly unknown[];
  set strokes(paints: readonly Paint[]);
  strokeAlign: "INSIDE" | "CENTER" | "OUTSIDE";
  dashPattern: readonly number[];
  get effects(): readonly unknown[];
  set effects(effects: readonly Effect[]);
  setEffectStyleIdAsync(id: string): Promise<void>;
  /** Whether it hides the layers after it in the same parent. */
  isMask: boolean;
  maskType: "ALPHA" | "VECTOR" | "LUMINANCE";
}
export interface BoxNode extends PaintedNode {
  strokeTopWeight: number;
  strokeRightWeight: number;
  strokeBottomWeight: number;
  strokeLeftWeight: number;
  topLeftRadius: number;
  topRightRadius: number;
  bottomRightRadius: number;
  bottomLeftRadius: number;
}
export interface FrameNode extends BoxNode, Parent {
  /** Figma may give kinds that the kit never writes, or a symbol for several at once. */
  get fills(): readonly unknown[] | symbol;
  set fills(paints: readonly Paint[]);
  clipsContent: boolean;
  layoutMode: "NONE" | "HORIZONTAL" | "VERTICAL" | "GRID";
  get primaryAxisAlignItems(): string;
  set primaryAxisAlignItems(align: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN");
  counterAxisAlignItems: "MIN" | "CENTER" | "MAX" | "BASELINE";
  itemSpacing: number;
  itemReverseZIndex: boolean;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  strokesIncludedInLayout: boolean;
  minHeight: number | null;
  resizeWithoutConstraints(width: number, height: number): void;
}
export interface PropertyReferences {
  characters?: string;
}
export interface Published {
  /** What the search in Figma's list of components looks through, beside the name. */
  description: string;
  documentationLinks: readonly { readonly uri: string }[];
}
export interface PropertyDefinitions {
  readonly [name: string]: {
    readonly type: string;
    readonly defaultValue: unknown;
  };
}
export interface ComponentHolder {
  readonly componentPropertyDefinitions: PropertyDefinitions;
  addComponentProperty(name: string, type: "TEXT", defaultValue: string): string;
  editComponentProperty(name: string, value: { defaultValue: string }): string;
  deleteComponentProperty(name: string): void;
}
/** Properties are for one that stands alone. In a set they are the set's. */
export interface ComponentNode extends FrameNode, ComponentHolder, Published {}
export interface ComponentSetNode extends FrameNode, ComponentHolder, Published {}
export interface RectangleNode extends BoxNode {
  get fills(): readonly unknown[] | symbol;
  set fills(paints: readonly Paint[]);
}
/** How far an underline is from its letters, or how thick it is. */
export type LineLength = { value: number; unit: "PIXELS" | "PERCENT" } | { unit: "AUTO" };
export interface TextNode extends PaintedNode {
  strokeWeight: number | symbol;
  get fills(): readonly unknown[] | symbol;
  set fills(paints: readonly Paint[]);
  characters: string;
  fontName: FontName | symbol;
  fontSize: number | symbol;
  textAlignHorizontal: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFIED";
  textAutoResize: "NONE" | "WIDTH_AND_HEIGHT" | "HEIGHT" | "TRUNCATE";
  textTruncation: "DISABLED" | "ENDING";
  maxLines: number | null;
  /** An older Figma has none, and refuses to be given one. */
  textWrapStyle?: "AUTO" | "BALANCE" | "PRETTY" | symbol;
  getRangeAllFontNames(start: number, end: number): FontName[];
  setRangeFontName(start: number, end: number, value: FontName): void;
  setRangeFontSize(start: number, end: number, value: number): void;
  setRangeLetterSpacing(start: number, end: number, value: LetterSpacing): void;
  setRangeLineHeight(start: number, end: number, value: LineHeight): void;
  setRangeFills(start: number, end: number, value: Paint[]): void;
  setRangeTextDecoration(
    start: number,
    end: number,
    value: "NONE" | "UNDERLINE" | "STRIKETHROUGH",
  ): void;
  /** Only where the text is underlined, as the three below. */
  setRangeTextDecorationStyle(start: number, end: number, value: "SOLID" | "DOTTED" | "WAVY"): void;
  setRangeTextDecorationOffset(start: number, end: number, value: LineLength): void;
  setRangeTextDecorationThickness(start: number, end: number, value: LineLength): void;
  setRangeTextDecorationColor(
    start: number,
    end: number,
    value: { value: SolidPaint } | { value: "AUTO" },
  ): void;
  setRangeTextCase(start: number, end: number, value: "ORIGINAL" | "UPPER"): void;
  setRangeBoundVariable(
    start: number,
    end: number,
    field: TextField,
    variable: Variable | null,
  ): void;
  componentPropertyReferences: PropertyReferences | null;
}
export interface VectorPath {
  readonly windingRule: "NONZERO" | "EVENODD" | "NONE";
  readonly data: string;
}
export interface VectorNode extends PaintedNode {
  get fills(): readonly unknown[] | symbol;
  set fills(paints: readonly Paint[]);
  strokeWeight: number | symbol;
  strokeCap: string | symbol;
  strokeJoin: string | symbol;
  vectorPaths: readonly VectorPath[];
}
export interface SectionNode extends SceneNode, Parent {
  get fills(): readonly unknown[] | symbol;
  set fills(paints: readonly Paint[]);
  resizeWithoutConstraints(width: number, height: number): void;
}
export interface PageNode extends BaseNode, Parent {
  loadAsync(): Promise<void>;
}

export interface Ui {
  postMessage(message: unknown): void;
  onmessage: ((message: never) => void) | undefined;
}

export interface Figma {
  readonly root: { readonly children: readonly PageNode[] };
  readonly currentPage: PageNode;
  setCurrentPageAsync(page: PageNode): Promise<void>;
  createPage(): PageNode;
  createSection(): SectionNode;
  createFrame(): FrameNode;
  createRectangle(): RectangleNode;
  createText(): TextNode;
  createVector(): VectorNode;
  createComponent(): ComponentNode;
  combineAsVariants(nodes: readonly ComponentNode[], parent: BaseNode & Parent): ComponentSetNode;
  createTextStyle(): TextStyle;
  createEffectStyle(): EffectStyle;
  getLocalTextStylesAsync(): Promise<TextStyle[]>;
  getLocalEffectStylesAsync(): Promise<EffectStyle[]>;
  loadFontAsync(font: FontName): Promise<void>;
  listAvailableFontsAsync(): Promise<{ fontName: FontName }[]>;
  base64Decode(data: string): Uint8Array;
  createImage(data: Uint8Array): { readonly hash: string };
  readonly variables: {
    getLocalVariablesAsync(): Promise<Variable[]>;
    getLocalVariableCollectionsAsync(): Promise<VariableCollection[]>;
    createVariable(name: string, collection: VariableCollection, type: VariableType): Variable;
    createVariableCollection(name: string): VariableCollection;
    createVariableAlias(variable: Variable): VariableAlias;
    setBoundVariableForPaint(
      paint: SolidPaint,
      field: "color",
      variable: Variable | null,
    ): SolidPaint;
    /** Gives the effect back, but the types say it might be any. */
    setBoundVariableForEffect(effect: Effect, field: "color", variable: Variable | null): object;
  };
}

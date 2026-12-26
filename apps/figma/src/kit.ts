/**
 * The kit as data: what scripts/figma reads from the library in a browser, and what the plugin draws.
 * It has no code in it, so both sides mean the same by it. Lengths are CSS pixels.
 */

/** Red, green, blue and opacity, each from 0 to 1, as Figma counts. */
export type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

export type KitValue = Rgba | number | string;

/** Which of the plugin's collections a variable is in. Only colours differ by day and by night. */
export const collections = ["Colours", "Sizes", "Spaces", "Corners", "Type"] as const;
export type CollectionName = (typeof collections)[number];

export interface KitVariable {
  /** As in the code, without its dashes: "primary". Made ones, for a colour without a name, begin with "mixed". */
  name: string;
  /** What it is called in Figma, where a slash makes a folder: "core/primary". */
  path: string;
  collection: CollectionName;
  type: "COLOR" | "FLOAT" | "STRING";
  light: KitValue;
  /** By night, for a colour. */
  dark?: KitValue;
  /** The variable whose value it has until somebody sets it. */
  alias?: string;
  /** The variable that it is so many percent of, for a colour that is see-through. */
  thin?: { readonly of: string; readonly percent: number };
  description: string;
  /** In which of Figma's lists it is offered. */
  scopes: readonly string[];
  /** Not a variable of the library, so it has no name in code. */
  made?: true;
}

export interface SolidPaint {
  kind: "solid";
  color: Rgba;
  /** The variable it comes from. */
  variable?: string;
}

export interface GradientPaint {
  /** From one side to the other, from the middle to the edge, or round the middle from the right with the clock. */
  kind: "linear" | "radial" | "angular";
  /** Where the gradient runs, as Figma wants it: from the box's unit square to the gradient's. */
  transform: readonly [readonly [number, number, number], readonly [number, number, number]];
  stops: readonly { at: number; color: Rgba; variable?: string }[];
}

export interface ImagePaint {
  kind: "image";
  /** The name of a picture in `KitPart.pictures`. */
  picture: string;
  fit: "FILL" | "FIT";
}

export type KitPaint = SolidPaint | GradientPaint | ImagePaint;

export interface KitStroke {
  paint: KitPaint;
  /** The same on every side, or top, right, bottom, left. */
  weight: number | readonly [number, number, number, number];
  align: "INSIDE" | "CENTER" | "OUTSIDE";
  dash?: readonly number[];
  cap?: "NONE" | "ROUND" | "SQUARE";
  join?: "MITER" | "ROUND" | "BEVEL";
}

export interface KitShadow {
  inner: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: Rgba;
  variable?: string;
}

/** How a side of a layer gets its length. */
export type Sizing = "FIXED" | "HUG" | "FILL";

export interface KitLayout {
  direction: "HORIZONTAL" | "VERTICAL";
  gap: number;
  /** Top, right, bottom, left. */
  padding: readonly [number, number, number, number];
  main: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN";
  cross: "MIN" | "CENTER" | "MAX";
  /** Whether an earlier child covers a later one. Without it, it is the other way round. */
  firstOnTop?: true;
}

/** A field of a layer that Figma can bind to a number, by the variable's name. */
export type Bindings = Readonly<Record<string, string>>;

interface KitBase {
  name: string;
  /** From the corner of the layer it is in. */
  x: number;
  y: number;
  width: number;
  height: number;
  across: Sizing;
  down: Sizing;
  /** Lies over or under the others and takes no room beside them. */
  loose?: true;
  /** Which sides of a loose layer stay where they are when its parent grows. */
  hold?: readonly [across: Hold, down: Hold];
  opacity?: number;
  /**
   * It isn't shown itself. What lies over it in the same frame shows only where it has something, or only
   * where that is light. A frame that cuts off what lies outside it isn't touched by a mask.
   */
  masks?: "ALPHA" | "LUMINANCE";
  /** Shadows of all there is to see of it, the topmost first. Where it is see-through they show too. */
  drops?: readonly KitShadow[];
  /** How far all of it is blurred. */
  blur?: number;
  bound?: Bindings;
}
export type Hold = "MIN" | "MAX" | "CENTER" | "STRETCH" | "SCALE";

/** What a frame and a plain rectangle share. */
interface KitBox extends KitBase {
  fills?: readonly KitPaint[];
  stroke?: KitStroke;
  /** Top left, top right, bottom right, bottom left. */
  radius?: readonly [number, number, number, number];
  shadows?: readonly KitShadow[];
  /** The name of the variable that all of `shadows` is: it is a style in Figma. */
  shadowStyle?: string;
  /** The blur of what lies behind it. */
  backdrop?: number;
}

export interface KitFrame extends KitBox {
  kind: "frame";
  layout?: KitLayout;
  clips?: true;
  minHeight?: number;
  children: readonly KitNode[];
}

export interface KitRect extends KitBox {
  kind: "rect";
}

export interface KitUnderline {
  /** A plain line when it isn't there. */
  style?: "DOTTED" | "WAVY";
  offset?: number;
  weight?: number;
  paint?: KitPaint;
}

/** One stretch of a text that looks alike. */
export interface KitRun {
  text: string;
  family: "sans" | "mono" | "serif";
  weight: number;
  italic?: true;
  size: number;
  /** What is added between two letters. */
  spacing?: number;
  /** The length of a line, or the font's own when it isn't there. */
  line?: number;
  fill: KitPaint;
  underline?: true;
  strike?: true;
  /** How the line under the words is drawn, where the sheet says it. */
  underlined?: KitUnderline;
  upper?: true;
  /** The variable behind the size. */
  sizeVariable?: string;
  /** The variable behind the weight. */
  weightVariable?: string;
}

export interface KitText extends KitBase {
  kind: "text";
  runs: readonly KitRun[];
  align?: "CENTER" | "RIGHT";
  /** How many lines it took in the browser. */
  lines: number;
  /** The most lines it shows before it ends in "…". */
  cut?: number;
  /** A line along the edges of the letters. */
  stroke?: KitStroke;
  /** How words are shared out between the lines of a paragraph. Without it each line takes what it can. */
  wrap?: "BALANCE" | "PRETTY";
  /** The property of the component that has these words: a name in `KitSet.texts`. */
  property?: string;
}

export interface KitPath {
  /** Only M, L, C and Z, with one space between all parts: the subset that Figma reads. */
  data: string;
  rule: "NONZERO" | "EVENODD" | "NONE";
}

export interface KitVector extends KitBase {
  kind: "vector";
  paths: readonly KitPath[];
  fills?: readonly KitPaint[];
  stroke?: KitStroke;
}

export type KitNode = KitFrame | KitRect | KitText | KitVector;

/** One combination of a component's variants. */
export interface KitVariant {
  /** By axis: { variant: "outline", size: "sm" }. None for a component without variants. */
  values: Readonly<Record<string, string>>;
  node: KitFrame;
  /** Of all that is drawn. The plugin leaves a variant alone whose print hasn't changed. */
  print: string;
  /** Set when it is left out where each component is drawn twice, by day and by night. */
  spare?: true;
}

/** A component set, or a single component when it has one variant without values. */
export interface KitSet {
  /** "button", or "select/list" for a part that is drawn by itself. */
  id: string;
  /** As in the code: "Button". */
  name: string;
  description: string;
  /** The description where the spare variants are left out. */
  brief?: string;
  link: string;
  /** Words that a designer may change, by the property's name. They are the same in every variant. */
  texts: Readonly<Record<string, string>>;
  /** The variant that is there when nothing is chosen comes first. */
  variants: readonly KitVariant[];
}

export interface KitComponent {
  id: string;
  title: string;
  category: string;
  sets: readonly KitSet[];
}

export const iconStyles = ["outline", "thin", "bold", "solid", "duotone"] as const;
export type IconStyle = (typeof iconStyles)[number];

/** One layer of an icon: a filled outline, from its own corner, and where that corner lies on the grid. */
export interface KitShape {
  x: number;
  y: number;
  data: string;
  opacity?: number;
}

/** A drawing of the icon set, on its grid of 24 by 24. */
export interface KitIcon {
  id: string;
  title: string;
  tags: readonly string[];
  /** For each style its ink, and under it a pale layer when it has one. */
  styles: Readonly<Record<IconStyle, { ink?: KitShape; tone?: KitShape }>>;
  print: string;
}

export interface KitTextStyle {
  name: string;
  description: string;
  run: Omit<KitRun, "text" | "fill">;
}

export interface KitEffectStyle {
  /** The variable's name. */
  name: string;
  path: string;
  description: string;
  shadows: readonly KitShadow[];
}

/** What every part of the kit needs: read first. */
export interface KitHead {
  /** The version of glowyx-ui. */
  version: string;
  fonts: Readonly<Record<KitRun["family"], string>>;
  variables: readonly KitVariable[];
  textStyles: readonly KitTextStyle[];
  effectStyles: readonly KitEffectStyle[];
  /** The categories in the order of the docs, with the ids of their components. */
  categories: readonly { id: string; title: string; components: readonly string[] }[];
  /** The categories of the icons, with how many each has. */
  icons: readonly { id: string; title: string; count: number }[];
}

/** A component with the pictures it shows. */
export interface KitPart {
  component: KitComponent;
  /** PNG files as base64, by the names that the paints have for them. */
  pictures: Readonly<Record<string, string>>;
}

/** All of it. The plugin gets it part by part, for it is large. Components are by id. */
export interface Kit extends KitHead {
  parts: Readonly<Record<string, KitPart>>;
  /** By category. */
  iconSets: Readonly<Record<string, readonly KitIcon[]>>;
}

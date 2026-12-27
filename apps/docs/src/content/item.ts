import type * as Library from "glowyx-ui";
import type * as RichText from "glowyx-ui/rich-text-editor";
import type { BlockFamily, Trade } from "./families.ts";
import type { PropRow, PropsTable } from "./types.ts";

/**
 * What a piece of the library says about itself, in a file of its own: content/items/<id>.ts. Its
 * page, its registry item, its place in every list and what is checked about it come from there.
 *
 * Such a file is read by the site and by plain Node (scripts/items/load.ts). So it holds data only,
 * imports values from content/shared/ alone, and names a file with its ending. It ends in
 * `as const satisfies Item`: a field that is missing, misspelled or of another type doesn't compile.
 */
export type Item =
  | ComponentItem
  | ChartItem
  | EffectItem
  | IconItem
  | HookItem
  | BlockItem
  | TemplateItem
  | ThemeItem
  | StylesItem
  | FontItem
  | LibItem;

export type Kind = Item["kind"];

/** The pieces that draw something from props. Each has a table of all its variants. */
export type DrawnItem = ComponentItem | ChartItem | EffectItem | IconItem;

/** The pieces with a page: all but shared code. */
export type PageItem = Exclude<Item, LibItem>;

/** A list with something in it. */
export type Filled<T> = readonly [T, ...T[]];

/** A value that glowyx-ui exports, from its main entry or a piece's own. A type isn't one. */
export type PublicName = keyof typeof Library | keyof typeof RichText;

interface Common {
  /** The name of its files, and of its address. No other piece has it. */
  id: string;
  title: string;
  /** One plain sentence: what it is for. Shown on its page, in every list and by the shadcn CLI. */
  description: string;
  /**
   * The ids of the pieces somebody needs beside it that its files don't import. What they import is
   * found by itself.
   */
  needs?: readonly string[];
}

interface WithPage extends Common {
  /** Other names for it, and the jobs people have for it, the most wanted first. For the search. */
  keywords: readonly string[];
  /** Sections shown after Usage, in order. */
  notes?: readonly Note[];
}

/** What `text` has between backticks is shown as code. `code` goes below it, as TSX unless `lang` says CSS. */
export interface Note {
  /** The section's address on the page. */
  id: string;
  title: string;
  text: string;
  code?: string;
  lang?: "css";
}

export interface Key {
  keys: string;
  action: string;
}

interface WithUsage {
  /** The names from glowyx-ui that the usage code needs. */
  imports: Filled<PublicName>;
  /** What the usage code needs from other packages. Printed after the import from glowyx-ui. */
  usageImports?: readonly { from: string; names: Filled<string> }[];
  /** The usage code, after its imports. */
  usage: string;
  /** Set when a server component can't render the usage code: it then starts with "use client". */
  clientUsage?: true;
  /** Files in src/examples, without .tsx, each named "<id>-<name>". The first opens the page. */
  examples: Filled<string>;
  /** A heading for an example whose file name doesn't give a good one. */
  exampleTitles?: Readonly<Record<string, string>>;
}

/**
 * A CSS variable that an app may set to change the piece. The piece reads it with the default behind the
 * comma, `var(--glowyx-button-height, 2.5rem)`, and declares it nowhere.
 */
export interface ItemVariable {
  /** "--glowyx-<id>-<what>". */
  name: `--glowyx-${string}`;
  /** What it holds. Default: "size". */
  type?:
    | "color"
    | "size"
    | "radius"
    | "shadow"
    | "time"
    | "ease"
    | "font"
    | "number"
    | "gradient"
    | "keyword";
  /** What stands behind the comma: a value, or an expression that reads other variables. */
  default: string;
  /** One sentence: what it changes. */
  description: string;
  /**
   * The `data-slot` of what the sentence speaks of, or of each such part. Default: the id, which is the
   * root of the piece. A thing without a slot of its own is "<slot>><tag>", such as "seat-picker-seat>circle",
   * and ">div" where nothing around it has one.
   * A test sets the variable, and each part has to change in what the last word of the name says.
   */
  part?: string | Filled<string>;
}

interface Drawn extends WithPage, WithUsage {
  props: Filled<PropsTable>;
  /** What its props can make of it, drawn by src/variants/<id>.tsx. `null` when it has one look. */
  variants: Variants | null;
  keyboard?: readonly Key[];
  accessibility: string;
  /** What moves, what happens to it with reduced motion, and what it costs. */
  motion?: string;
  /** Its own variables. `npm run sync` puts them into the list of all. */
  variables?: readonly ItemVariable[];
  /** For its live panel, where the script that makes it from the props and the examples could do better. */
  panel?: PanelNotes;
  /** For its picture, where the first example as it opens says too little. */
  picture?: PictureNotes;
  exceptions?: readonly CheckException[];
  /** For a piece over the limit of its kind: the most its own code may weigh, in gzipped bytes. */
  size?: { limit: number; why: string };
}

/** What a panel may be told. scripts/docs/panels.ts <id> prints what it makes by itself. */
export interface PanelNotes {
  /** The example it draws. Without it, the first one that gives two controls. */
  example?: string;
  /** How the example stands on the stage. Without it: charts, tables and forms wide, backgrounds fill it, the rest in the middle. */
  stage?: "center" | "wide" | "fill";
  /** By part, then by prop: `false` for no control, or what the control offers. */
  controls?: Readonly<Record<string, Readonly<Record<string, false | PanelControl>>>>;
  /** `false` where `paused` stops something else than motion, such as a queue. The stage has no Pause for it. */
  pausesMotion?: false;
  /** No panel, and why. For us, the page doesn't show it. */
  none?: string;
}

export type PanelControl =
  | { options: readonly (string | number)[] }
  | { range: readonly [min: number, max: number, step: number] }
  /** Values by a name, each as code: { megabytes: '{ style: "unit", unit: "megabyte" }' }. */
  | { presets: Readonly<Record<string, string>> };

/** What is done before a picture is taken. `press` and `hover` are accessible names, `after` is in milliseconds. */
export interface PictureNotes {
  example?: string;
  /** The button to press first, or `false` for none. A checkbox, a link and the like will do as well. */
  press?: string | false;
  /** What is typed into its first field, after `press` or `hover`. */
  type?: string;
  hover?: string;
  after?: number;
  /** For what plays once as it appears, such as a text that arrives: the moment to show, in milliseconds. */
  during?: number;
  /** Shows the end of what is too long for a picture, and scrolls to the end of what scrolls. */
  end?: true;
  /** Shows all of what is long, small as it is, or all of what else would fill the picture as a background. */
  whole?: true;
  /** The width of the window, in pixels, for what is another thing in a narrow one: a bar at the side, say. */
  window?: number;
}

/** Its file: components/ui/<id>.tsx. */
export interface ComponentItem extends Drawn {
  kind: "component";
  /**
   * The packages it stands on that people install themselves, as they are among our optional peers.
   * Such a piece isn't in the main entry, which would break every app without them: it is imported
   * from `glowyx-ui/<id>`.
   */
  ownPackages?: Filled<string>;
  category:
    | "forms"
    | "dates"
    | "data-display"
    | "media"
    | "navigation"
    | "layout"
    | "overlays"
    | "feedback"
    | "ai"
    | "commerce"
    | "typography";
}

/** Its file: components/charts/<id>.tsx. */
export interface ChartItem extends Drawn {
  kind: "chart";
  category: "charts";
}

/** Its file: components/effects/<id>.tsx. */
export interface EffectItem extends Drawn {
  kind: "effect";
  category: "text-effects" | "background-effects" | "interactive-effects";
  motion: string;
}

/** An icon that moves or changes. Its file: components/icons/<id>.tsx. */
export interface IconItem extends Drawn {
  kind: "icon";
  category: "icons";
  motion: string;
}

/** A hook people import. Its file: hooks/<id>.ts. One that only our own components use is a `lib`. */
export interface HookItem extends WithPage, WithUsage {
  kind: "hook";
  category: "hooks";
  /** As TypeScript writes it: "useInView(ref: RefObject<Element | null>, options?: UseInViewOptions): boolean". */
  signature: string;
  /** Its parameters, and the options of each as "options.once". */
  parameters: Readonly<Record<string, PropRow>>;
  /** What it returns, and the rows of an object. */
  returns: PropRow & { rows?: Readonly<Record<string, PropRow>> };
  accessibility?: string;
  motion?: string;
  exceptions?: readonly CheckException[];
  size?: { limit: number; why: string };
}

/**
 * A section or a page to copy, in src/blocks/<id>/. <id>.tsx holds the component, whose name is the
 * id in capitals and which takes no required prop. The folder's other files ship beside it.
 */
export interface BlockItem extends WithPage {
  kind: "block";
  category: "website-templates" | "app-templates" | "shop-templates";
  /** Its family in the gallery. Without one it stands under its category. */
  family?: BlockFamily;
  /** The trades it is made for, where they aren't its family's. */
  trades?: readonly Trade[];
  /** Each region, with the ids of the pieces in it. Without it the page lists what the files import. */
  builtWith?: Filled<{ region: string; components: Filled<string> }>;
  /**
   * The docs draw it in its place on a page, which is the default export of apps/docs/src/stages/<id>.tsx.
   * For one that shows little alone: a header that says where on the page people are, say.
   */
  stage?: true;
  /** For its pictures, where it opens with too little: the name of the button that opens what it is about. */
  picture?: { press: string };
  /** The code of its use, where it takes more than its one element inside `main`. */
  usage?: string;
  /** What to change, and where. What stands between backticks is shown as code. */
  makeItYours: Filled<{ text: string; code?: string; lang?: "css" }>;
  keyboard?: readonly Key[];
  accessibility: string;
  motion?: string;
  exceptions?: readonly CheckException[];
}

/**
 * A whole website or app to start a project with, in templates/<id>/ of the repository: a Next.js app that
 * stands on the published package. The files of its sections are those of the sections' own pages, and
 * `npm run sync` keeps them so. It's no component, so no count of components has it.
 */
export interface TemplateItem extends WithPage {
  kind: "template";
  category: "templates";
  trades?: Filled<Trade>;
  /** The version of the package that it came with: npm needs that one or a later one. */
  since: `${number}.${number}.${number}`;
  /** Its pages, the first one first, then as its menu has them. */
  pages: Filled<TemplatePage>;
  look: TemplateLook;
  /** The ids of code that glowyx-ui doesn't hold, such as "feed-xml": it gets each as a file in lib/. */
  libs?: Filled<string>;
  /** What to change, and where. What stands between backticks is shown as code. */
  makeItYours: Filled<{ text: string; code?: string; lang?: "css" }>;
  accessibility: string;
  motion?: string;
  /**
   * For one whose pages do much: the most that the scripts of its heaviest page may weigh, and `styles` the
   * stylesheet of the whole site, in gzipped bytes.
   */
  size?: { limit: number; styles?: number; why: string };
}

export interface TemplatePage {
  /** Its address, or for one of a kind that of an example: "/work/harbour-house". */
  path: `/${string}`;
  /** For a page that shows one of many things, and is told which in its address: that of an example, "?id=58211". */
  query?: `?${string}`;
  title: string;
  /** What people can do there, in a sentence. */
  does: string;
  /** The ids of its sections, from the top down. None where it is made of components alone. */
  sections: readonly string[];
}

/** What makes it look like itself: settings of the presets, and the fonts of a pairing. */
export interface TemplateLook {
  /** The id of a pairing. */
  pairing: `font-pairing-${string}`;
  /** What it gives ThemeProvider and ThemeScript as `defaultSettings`: the presets, where they aren't left alone. */
  settings: Library.ThemeSettings;
}

/**
 * Its file: themes/<id>.css. Its colours are on a class, `.theme-<name>`, each twice: one source for day
 * and one for night. scripts/theme/write-css.ts writes that rule from two lists of values.
 */
export interface ThemeItem extends WithPage {
  kind: "theme";
  category: "themes";
  /** Its main colour is black, white or a grey, by day and by night, and stays so with more contrast. */
  hueless?: true;
}

/**
 * Classes in a file that an app imports if it wants them, themes/<id>.css: ready styles such as shadows
 * (effect-…, written by scripts/theme/effects/write.ts), the values of one trait such as the density
 * (preset-…), and a mode (mode-…). It is no theme, so it has examples, and the CLI copies its file.
 */
export interface StylesItem extends WithPage {
  kind: "theme";
  category: "themes";
  /** The usage code: TSX with the classes on it. */
  usage: string;
  /** Files in src/examples, without .tsx, each named "<id>-<name>". The page opens on all classes, and shows these below. */
  examples: Filled<string>;
  /** A heading for an example whose file name doesn't give a good one. */
  exampleTitles?: Readonly<Record<string, string>>;
  accessibility: string;
}

/** The variable of a font for one script. Such a font stands beside the page's own, for some languages. */
type ScriptVariable =
  | "--font-adlam"
  | "--font-arabic"
  | "--font-armenian"
  | "--font-bengali"
  | "--font-canadian-syllabics"
  | "--font-cherokee"
  | "--font-chinese-simplified"
  | "--font-chinese-traditional"
  | "--font-devanagari"
  | "--font-ethiopic"
  | "--font-georgian"
  | "--font-gujarati"
  | "--font-gurmukhi"
  | "--font-hebrew"
  | "--font-japanese"
  | "--font-javanese"
  | "--font-kannada"
  | "--font-khmer"
  | "--font-korean"
  | "--font-lao"
  | "--font-malayalam"
  | "--font-math"
  | "--font-meetei-mayek"
  | "--font-myanmar"
  | "--font-oriya"
  | "--font-sinhala"
  | "--font-syriac"
  | "--font-tamil"
  | "--font-telugu"
  | "--font-thaana"
  | "--font-thai"
  | "--font-tibetan"
  | "--font-tifinagh"
  | "--font-urdu"
  | "--font-yi";

/** An openly licensed family, or a pairing of some. It has no file: this is all there is. */
export interface FontItem extends WithPage {
  kind: "font";
  category: "typography";
  /** For a pairing, the family of its headings. `needs` brings the others. */
  font: {
    /** As CSS names it: "Inter". */
    family: string;
    /** Its name in next/font/google: "JetBrains_Mono". */
    import: string;
    /** The variable that carries it. */
    variable: "--font-sans" | "--font-serif" | "--font-mono" | "--font-heading" | ScriptVariable;
    /**
     * What is set in it, as a CSS selector: headings, code, or the text in one language. Without it,
     * the CLI sets the whole page in the font, a font for code too.
     */
    selector?: string;
    /** What stands in for it while it loads: "ui-sans-serif, system-ui, sans-serif". */
    fallback: string;
    /** The package with its files, for an app without next/font. */
    dependency: `@fontsource/${string}` | `@fontsource-variable/${string}`;
    /** Left out for a variable font, which has them all. */
    weights?: Filled<`${number}`>;
    /** What next/font loads ahead of time. Empty for the few fonts that Google doesn't cut into subsets. */
    subsets: readonly string[];
    licence: "OFL-1.1" | "Apache-2.0" | "UFL-1.0";
    /** The page that states the licence. */
    source: `https://${string}`;
  };
  /** What helps somebody choose it. A pairing leaves that to the pages of its fonts. */
  about?: FontFacts;
  /** For a pairing: the entry of the font for each job. The same one may have two. */
  pairing?: {
    heading: string;
    body: string;
    mono: string;
    /** For text in Arabic. */
    arabic?: string;
    /** For text in one other script than Latin or Arabic: Devanagari, Thai, Japanese. */
    script?: string;
  };
}

export interface FontFacts {
  class: "sans" | "serif" | "slab" | "mono" | "display" | "handwriting";
  /** What it can write, the script it is made for first: "Greek", "Simplified Chinese". */
  scripts: Filled<string>;
  /** The languages that `font.selector` names, as `lang` has them: "ja". */
  languages?: Filled<string>;
  /**
   * What can be varied, for a variable font. The defaults are those of Google Fonts. A file may start
   * elsewhere, as Fraunces does with WONK at 1, so an app sets each axis it loads.
   */
  axes?: Filled<{ tag: string; min: number; max: number; default: number }>;
  /**
   * The package's stylesheet with more axes than the weight, which is all that its usual one and
   * next/font load by themselves: "wdth.css". It takes the place of the usual one. next/font has `axes`.
   */
  axesCss?: `${string}.css`;
  /** Set when it has italics of its own. An app loads them separately. */
  italic?: true;
  /**
   * What its Latin letters weigh in kB, as a woff2 file: all weights of a variable font, or the
   * regular one. A font whose signs aren't cut into subsets weighs this much altogether.
   */
  latinKb?: number;
  /** Set when its signs come in about a hundred files, of which a page loads those it needs. */
  sliced?: true;
  /** Goes on after "It suits": "dashboards, forms and tables". */
  suits: string;
  /** The entries of fonts to set beside it, and what for: "headings", "code". */
  goesWith: Filled<{ font: string; for: string }>;
  /** The notice its licence asks to be kept with the files, whole: with its reserved names. */
  copyright: string;
  /** The licence's text, as its designers gave it. */
  licenceText: `https://${string}`;
  /** Set when its name may not be used for a changed version. */
  reservedName?: true;
}

/**
 * Code that several pieces share: a file in lib/, hooks/ or components/ that has a registry item and
 * no page.
 */
export interface LibItem extends Common {
  kind: "lib";
  /** The names people import from glowyx-ui, types too. Without it, all of the file is our own business. */
  exports?: Filled<string>;
  /** Set when it only passes on what a copied project has already: it then has no registry item. */
  packageOnly?: true;
  size?: { limit: number; why: string };
}

export type VariantValue = string | number | boolean;

/**
 * The axes people choose along with props, each with all its values: only real differences, and a
 * value with two names once. "state" may stand for several props, such as disabled and loading.
 */
export interface Variants {
  axes: Readonly<Record<string, readonly [VariantValue, VariantValue, ...VariantValue[]]>>;
  /** Combinations that make no sense. Each names some axes with the values it leaves out. */
  except?: readonly {
    when: Readonly<Record<string, Filled<VariantValue>>>;
    why: string;
  }[];
}

/** The props of src/variants/<id>.tsx: one value of each axis. Pass it `typeof` the piece's entry. */
export type CombinationOf<T extends { variants: Variants }> = {
  [Axis in keyof T["variants"]["axes"]]: T["variants"]["axes"][Axis][number];
};

/** What is checked about every example, block and table of variants. */
export type CheckName =
  /** Nothing in the console, in StrictMode, mounted twice. */
  | "console"
  /** axe with WCAG 2.2 AA, light and dark. */
  | "axe"
  /** No sideways scrolling at 320px, or for a block at 768px and 1280px too. */
  | "narrow"
  /** No sideways scrolling and nothing cut off with 200% text. */
  | "large-text"
  /** No sideways scrolling from right to left. */
  | "rtl"
  /** Everything that takes focus shows it and has a name. */
  | "focus"
  /** Nothing keeps moving with reduced motion. */
  | "reduced-motion"
  /** Nothing vanishes in forced colours. */
  | "forced-colors"
  /** axe in the wireframe mode, light and dark. */
  | "wireframe"
  /** Every element of ours with a class is marked as ours. */
  | "marked"
  /** Renders on a server and hydrates without a word, on React 18 and 19. */
  | "server";

/** A check that a piece can't pass for a good reason. */
export interface CheckException {
  check: CheckName;
  /** The one example it is about, or "variants" for their table. Without it, all of them. */
  example?: string;
  why: string;
}

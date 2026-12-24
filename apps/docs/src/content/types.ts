export type Category =
  | "forms"
  | "data-display"
  | "overlays"
  | "navigation"
  | "text-effects"
  | "background-effects"
  | "interactive-effects"
  | "charts";

/** Sidebar group names, in the order the spec lists the categories. */
export const categoryTitles: Record<Category, string> = {
  forms: "Forms and inputs",
  "data-display": "Data display",
  overlays: "Overlays and feedback",
  navigation: "Navigation and layout",
  "text-effects": "Text effects",
  "background-effects": "Background effects",
  "interactive-effects": "Interactive effects",
  charts: "Charts and dashboard",
};

export interface PropRow {
  type: string;
  default?: string;
  description: string;
}

/** One row per prop of `T`: a prop missing from the docs, or one `T` does not have, fails to compile. */
export type PropDocs<T> = { [K in keyof Required<T>]: PropRow };

export interface PropsTable {
  /** The component the table is for, e.g. "Button". The table is captioned "<component> props". */
  component: string;
  rows: Record<string, PropRow>;
  /** Where the props the table leaves out are documented: shown as "<text> <label>." with label linked. */
  inherits?: { text: string; label: string; href: string };
}

export interface ComponentDoc {
  slug: string;
  title: string;
  description: string;
  category: Category;
  /** Must exist in registry.json. */
  registryName: string;
  /** Names imported from "glowyx-ui" in the usage snippet. */
  imports: readonly string[];
  /** Extra imports the usage snippet needs, from other packages. Printed after the glowyx-ui import. */
  usageImports?: readonly { from: string; names: readonly string[] }[];
  /** The JSX of the usage snippet, after the import line. */
  usage: string;
  /** Set when a server component can't render the usage snippet: it then starts with "use client". */
  clientUsage?: true;
  /** Keys of examples/index.ts. The first is the page's main preview. */
  examples: readonly string[];
  props: readonly PropsTable[];
  keyboard?: readonly { keys: string; action: string }[];
  /** Accessibility notes shown under the keyboard table. */
  accessibility?: string;
  /** Effects and animated parts: reduced-motion behaviour and performance. */
  motion?: string;
  /** Sections shown after Usage, in order. What `text` has between backticks is shown as code; `code` goes below it, as TSX unless `lang` says CSS. */
  notes?: readonly { id: string; title: string; text: string; code?: string; lang?: "css" }[];
}

/** A block: a whole page to copy, made of the components. */
export interface BlockDoc {
  slug: string;
  title: string;
  description: string;
  /** The sidebar group its page is in, after that group's components. */
  category: Category;
  /** A registry:block in registry.json. */
  registryName: string;
  /** Its files in src/blocks/<slug>/, the component first. */
  files: readonly string[];
  /** How to render it, imported from where the CLI puts it. */
  usage: string;
  /** Each region of the block, with the slugs of the components it uses. */
  builtWith: readonly { region: string; components: readonly string[] }[];
  /** What to change, and where. A name between backticks is shown as code. `code` is TSX unless `lang` says CSS. */
  makeItYours: readonly { text: string; code?: string; lang?: "css" }[];
  keyboard: readonly { keys: string; action: string }[];
  accessibility: string;
  motion: string;
}

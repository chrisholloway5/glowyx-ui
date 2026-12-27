/**
 * Functions that turn packages/ui source files, and the docs' blocks, into shadcn registry
 * items. The registry and the npm package are built from the same files; blocks are only in the
 * registry.
 */
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { readThemeCss } from "../../apps/docs/src/content/theme-css.ts";
import { repo, sourceOf } from "../items/load.ts";
import type { CliFont } from "./font.ts";

export const SRC_ROOT = "packages/ui/src";
export const BLOCKS_ROOT = "apps/docs/src/blocks";
const NAMESPACE = "glowyx";

type TokenMap = Record<string, string>;
export interface Tokens {
  light: TokenMap;
  dark: TokenMap;
}

export interface ManifestItem {
  name: string;
  type: string;
  title: string;
  description: string;
  files: { path: string; type: string }[];
  /** The items somebody needs beside it that its files don't import, by name. */
  registryDependencies?: string[];
  /** For a `registry:font`. */
  font?: CliFont;
}

/** A rule's declarations, or the rules inside an at-rule. */
export type CssRule = { [name: string]: string | CssRule };

export interface RegistryItem {
  $schema: "https://ui.shadcn.com/schema/registry-item.json";
  name: string;
  type: string;
  title: string;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  files: { path: string; type: string; target?: string; content: string }[];
  cssVars?: { theme?: TokenMap; light: TokenMap; dark: TokenMap };
  /** Rules the CLI merges into the project's stylesheet, by selector. */
  css?: Record<string, CssRule>;
  font?: CliFont;
  /** What the CLI prints when it is done. */
  docs?: string;
}

/**
 * The licence, said to whoever copies a piece. The CLI prints this once for every piece that it copies, so
 * the hooks and the small files that come along say nothing.
 */
const LICENCE =
  "Glowyx UI is free for non-commercial use. For work: https://glowyx-ui.com/docs/pricing/";
const SAYS_LICENCE = new Set(["registry:ui", "registry:block", "registry:theme"]);

/** Which registry folder a source file belongs in: components (core and effects) go to `ui`. */
function folderFor(srcRelPath: string): "ui" | "hooks" | "lib" {
  if (srcRelPath.startsWith("components/")) return "ui";
  if (srcRelPath.startsWith("hooks/")) return "hooks";
  if (srcRelPath.startsWith("lib/")) return "lib";
  throw new Error(`No registry folder for ${srcRelPath}`);
}

/** `"components/effects/aurora.tsx"` → `"registry/glowyx/ui/aurora.tsx"`. */
export function registryPathFor(srcRelPath: string): string {
  return `registry/${NAMESPACE}/${folderFor(srcRelPath)}/${posix.basename(srcRelPath)}`;
}

/** The part of `repoPath` under `root`, or `undefined` when it isn't in there. */
function pathUnder(root: string, repoPath: string): string | undefined {
  return repoPath.startsWith(`${root}/`) ? repoPath.slice(root.length + 1) : undefined;
}

/**
 * Where a repo file is served: package sources at `registryPathFor(…)`, block files at
 * `registry/glowyx/components/<block>/<file>`.
 */
export function outputPathFor(repoPath: string): string {
  const srcRelPath = pathUnder(SRC_ROOT, repoPath);
  if (srcRelPath?.endsWith(".css"))
    return `registry/${NAMESPACE}/styles/${posix.basename(srcRelPath)}`;
  if (srcRelPath) return registryPathFor(srcRelPath);
  const blockPath = pathUnder(BLOCKS_ROOT, repoPath);
  if (blockPath) return `registry/${NAMESPACE}/components/${blockPath}`;
  throw new Error(`${repoPath} is outside ${SRC_ROOT} and ${BLOCKS_ROOT}`);
}

/**
 * Where the CLI puts a block's file: in the block's own folder, under the user's components alias.
 * The path alone won't do. From that, shadcn 4.24.1 drops the block's folder on Windows, and
 * wherever the components folder has another name. A package file's type says where it goes. A stylesheet
 * has no alias, so it goes into the folder `styles` beside package.json.
 */
export function targetFor(repoPath: string): string | undefined {
  if (repoPath.endsWith(".css")) return `~/styles/${posix.basename(repoPath)}`;
  const blockPath = pathUnder(BLOCKS_ROOT, repoPath);
  return blockPath && `@components/${blockPath}`;
}

function withoutExtension(path: string): string {
  return path.replace(/\.(js|ts|tsx)$/, "");
}

function stem(path: string): string {
  return withoutExtension(posix.basename(path));
}

/** The source-relative path a relative specifier in `srcRelPath` points at (extension dropped). */
function resolveRelative(specifier: string, srcRelPath: string): string {
  return posix.join(posix.dirname(srcRelPath), specifier).replace(/\.js$/, "");
}

/** `@/registry/glowyx/{ui|hooks|lib}/<name>`, which the shadcn CLI maps onto the user's aliases. */
function aliasFor(srcRelPath: string): string {
  return `@/registry/${NAMESPACE}/${folderFor(srcRelPath)}/${stem(srcRelPath)}`;
}

/** What stands in a template between `${` and `}`, when it has no braces and no template of its own. */
const HOLE = /\$\{(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[^{}"'`])*\}/.source;

/**
 * A string, a comment, or a regular expression. Each is read whole, so a string may hold a `//`, a
 * comment a quote, and a regular expression or a string in a template a backtick. A `/` starts a
 * regular expression where a value may start, and divides, or ends a tag, anywhere else.
 */
const STRING_OR_COMMENT = new RegExp(
  [
    /(["'])(?:\\.|(?!\1)[^\\\n])*\1/.source,
    `\`(?:\\\\[\\s\\S]|${HOLE}|(?!${HOLE})[^\\\\\`])*\``,
    /\/\*[\s\S]*?\*\/|\/\/.*/.source,
    /(?<=(?:[(,=:[!&|?{]|=>|\breturn)\s*)\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\/[a-z]*/
      .source,
  ].join("|"),
  "g",
);

/**
 * The source with spaces for its comments, which may name a module without importing it. What's
 * left keeps its place.
 */
function withoutComments(source: string): string {
  return source.replace(STRING_OR_COMMENT, (match) =>
    /^\/[/*]/.test(match) ? match.replace(/\S/g, " ") : match,
  );
}

/**
 * What leads up to a module's name: an import or a re-export, which starts its line (after any
 * spaces or a byte-order mark) or follows a semicolon, or an `import(`. The group is the import or
 * re-export alone.
 */
const MODULE_LEAD =
  /(?:^|;)[^\S\r\n]*((?:(?:import|export)\b[\w$\s,*]*(?:\{[^{}]*\}\s*)?\bfrom|import)\s*)(?=["'])|(?<![\w$.])import\s*\(\s*(?=["'])/gm;

/**
 * Where each string that names a module starts, mapped to where its import, re-export or
 * `import()` starts. Only a whole string can be one of these, so a label that ends in "from" isn't
 * taken for the start of an import.
 */
function moduleNames(source: string): Map<number, number> {
  const leads = withoutComments(source).matchAll(MODULE_LEAD);
  return new Map(
    Array.from(leads, ({ 0: match, 1: lead = match, index }): [number, number] => {
      const name = index + match.length;
      return [name, name - lead.length];
    }),
  );
}

/** The modules a source names. */
function modulesIn(source: string): string[] {
  const names = moduleNames(source);
  return Array.from(source.matchAll(STRING_OR_COMMENT))
    .filter(({ index }) => names.has(index))
    .map(([string]) => string.slice(1, -1));
}

/** Relative specifiers become the aliases of the files they point at. */
export function rewriteImports(source: string, srcRelPath: string): string {
  const names = moduleNames(source);
  return source.replace(STRING_OR_COMMENT, (string, quote: string, index: number) => {
    const specifier = string.slice(1, -1);
    if (!names.has(index) || !specifier.startsWith(".")) return string;
    return `${quote}${aliasFor(resolveRelative(specifier, srcRelPath))}${quote}`;
  });
}

/** The names in an import's or export's braces, each as written, such as `type CardProps`. */
function namesIn(braces: string): string[] {
  return braces
    .split(",")
    .map((name) => name.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

/** Where a name exported from glowyx-ui comes from. */
export type BarrelEntry =
  | {
      /** Its source file, such as `"components/ui/card.tsx"`. */
      path: string;
      /** The registry item that ships that file, such as `"card"`. */
      item: string;
    }
  /** The module of a package that ours only passes on, such as `"@base-ui/react/direction-provider"`. */
  | { from: string; path?: undefined; item?: undefined };

/** The barrel's one form of export: a name it renames, or exports another way, isn't read. */
const BARREL_EXPORT = /^export\s+(?:type\s+)?\{([^}]*)\}\s*from\s*(["'])([^"']+)\2/gm;

/**
 * The names that a source file does nothing but pass on from a package, each with that package's
 * module. No item ships such a file: whoever copies our source imports from the package itself.
 */
function passedOn(source: string): Map<string, BarrelEntry> | undefined {
  const code = withoutComments(source);
  if (code.replace(BARREL_EXPORT, "").replace(/;/g, "").trim() !== "") return undefined;
  const statements = [...code.matchAll(BARREL_EXPORT)];
  if (statements.some(({ 3: from = "" }) => from.startsWith("."))) return undefined;
  return new Map(
    statements.flatMap(({ 1: braces = "", 3: from = "" }) =>
      namesIn(braces).map((name) => [name.replace(/^type /, ""), { from }] as const),
    ),
  );
}

function readOrNothing(read: (path: string) => string, path: string): string {
  try {
    return read(path);
  } catch {
    return "";
  }
}

/** Every name packages/ui/src/index.ts exports, values and types, with where it comes from. */
export function parseBarrel(
  indexSource: string,
  items: readonly ManifestItem[],
  read = (path: string) => readFileSync(join(repo, path), "utf8"),
): Map<string, BarrelEntry> {
  const shipped = new Map<string, BarrelEntry>();
  for (const item of items) {
    for (const file of item.files) {
      const path = pathUnder(SRC_ROOT, file.path);
      if (path) shipped.set(withoutExtension(path), { path, item: item.name });
    }
  }
  const barrel = new Map<string, BarrelEntry>();
  const code = withoutComments(indexSource);
  for (const [, braces = "", , specifier = ""] of code.matchAll(BARREL_EXPORT)) {
    const path = resolveRelative(specifier, "index.ts");
    const entry = shipped.get(path);
    // Of a file with JSX there is no .ts, and then it does more than pass names on.
    const others = entry ? undefined : passedOn(readOrNothing(read, `${SRC_ROOT}/${path}.ts`));
    for (const name of namesIn(braces).map((each) => each.replace(/^type /, ""))) {
      const from = entry ?? others?.get(name);
      if (!from)
        throw new Error(`${path} is exported from glowyx-ui, but no registry item ships it`);
      barrel.set(name, from);
    }
  }
  return barrel;
}

/** An import statement, one name per line once it would pass the formatter's 100 characters. */
function importStatement(keyword: string, names: string[], from: string): string {
  const line = `${keyword} { ${names.join(", ")} } from "${from}";`;
  if (line.length <= 100) return line;
  return `${keyword} {\n${names.map((name) => `  ${name},\n`).join("")}} from "${from}";`;
}

/** The library's name as a string, or the name of a path in it. */
const LIBRARY = /(["'])glowyx-ui(?:\/[^"']*)?\1/;

/** The lines that hold the part of a source from `start` to `end`, as they're written. */
function linesAt(source: string, start: number, end: number): string {
  const [rest = ""] = source.slice(end).split("\n", 1);
  return (source.slice(source.lastIndexOf("\n", start) + 1, end) + rest).trim();
}

/** The one form that can be split: one or more names in braces, type-only or not, also from a piece's own path. */
const BARREL_IMPORT =
  /^import\s*(type\s*)?\{([^}]*\w[^}]*)\}\s*from\s*(["'])glowyx-ui(?:\/([\w-]+))?\3;?/;

/**
 * Each `import … from "glowyx-ui"` becomes one import per source file, at that file's alias, so
 * a copied block uses the copied components. A name that ours only passes on from a package comes from
 * that package. Any other string that names the library is refused.
 * `registryNames` are the items those files are in.
 */
export function splitBarrelImports(
  source: string,
  repoPath: string,
  barrel: ReadonlyMap<string, BarrelEntry>,
): { content: string; registryNames: string[] } {
  const registryNames = new Set<string>();
  const code = withoutComments(source);
  const starts = moduleNames(source);
  let content = "";
  let copied = 0;
  for (const { 0: string, index } of code.matchAll(STRING_OR_COMMENT)) {
    if (!LIBRARY.test(string)) continue;
    // Words on the page, such as `packages="glowyx-ui"`. Biome puts a space before any other `=`.
    if (!starts.has(index) && /\s[a-z][\w-]*=$/i.test(code.slice(0, index))) continue;
    const start = starts.get(index) ?? index;
    const found = BARREL_IMPORT.exec(code.slice(start));
    const refused = () => {
      const lines = linesAt(source, start, index + string.length);
      return new Error(
        `${repoPath} imports glowyx-ui in a form the registry can't split: ${lines}`,
      );
    };
    if (!found) throw refused();
    const [statement, type, braces = "", , piece] = found;
    const namesByModule = new Map<string, string[]>();
    for (const name of namesIn(braces)) {
      const exported = name.replace(/^type /, "").replace(/ as .+$/, "");
      const entry = barrel.get(exported);
      if (!entry)
        throw new Error(
          `${repoPath} imports "${exported}" from glowyx-ui, which its barrel doesn't export`,
        );
      if (piece && !(entry.item && entry.path.endsWith(`/${piece}.tsx`))) throw refused();
      if (entry.item) registryNames.add(entry.item);
      const from = entry.item !== undefined ? aliasFor(entry.path) : entry.from;
      namesByModule.set(from, [...(namesByModule.get(from) ?? []), name]);
    }
    const imports = [...namesByModule].map(([from, names]) =>
      importStatement(type ? "import type" : "import", names, from),
    );
    content += source.slice(copied, start) + imports.join("\n");
    copied = start + statement.length;
  }
  content += source.slice(copied);
  return { content, registryNames: [...registryNames].sort() };
}

function packageRoot(specifier: string): string {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : (parts[0] ?? specifier);
}

const PEERS = new Set(["react", "react-dom"]);

/** npm packages (pinned to the package's ranges) and other registry items a source file imports. */
export function collectDependencies(
  source: string,
  srcRelPath: string,
  pkgDeps: Record<string, string>,
): { dependencies: string[]; registryNames: string[] } {
  const dependencies = new Set<string>();
  const registryNames = new Set<string>();
  for (const specifier of modulesIn(source)) {
    if (specifier.startsWith(".")) {
      registryNames.add(stem(resolveRelative(specifier, srcRelPath)));
      continue;
    }
    // Written by splitBarrelImports, which returns the items these come from.
    if (specifier.startsWith("@/registry/")) continue;
    const root = packageRoot(specifier);
    if (PEERS.has(root) || specifier.startsWith("node:")) continue;
    const range = pkgDeps[root];
    if (!range)
      throw new Error(`${srcRelPath} imports "${root}", which glowyx-ui does not depend on`);
    dependencies.add(`${root}@${range}`);
  }
  return { dependencies: [...dependencies].sort(), registryNames: [...registryNames].sort() };
}

/** A theme's values, light and dark, from its CSS: see readThemeCss. */
export const parseTokens: (css: string, file?: string) => Tokens = readThemeCss;

/** The corner steps in theme-only.css, `radius-sm` to `radius-xl`, each written from `--radius`. */
export function parseCorners(css: string): TokenMap {
  const steps = Array.from(
    css.matchAll(/--(radius-[\w-]+)\s*:\s*([^;]+);/g),
    ([, name = "", value = ""]) => [name, value.trim()] as const,
  );
  if (steps.length === 0) throw new Error("theme-only.css has no --radius-<step> variables");
  return Object.fromEntries(steps);
}

/** The tokens that shadcn's own Sidebar reads, each with the token of ours that it takes. */
const SIDEBAR = {
  sidebar: "card",
  "sidebar-foreground": "card-foreground",
  "sidebar-primary": "primary",
  "sidebar-primary-foreground": "primary-foreground",
  "sidebar-accent": "accent",
  "sidebar-accent-foreground": "accent-foreground",
  "sidebar-border": "border",
  "sidebar-ring": "ring",
};

/** A mode's tokens with shadcn's sidebar tokens added, for a project that may have its Sidebar. */
function withSidebar(map: TokenMap): TokenMap {
  const sidebar = Object.entries(SIDEBAR).flatMap(([name, ours]) => {
    const value = map[ours];
    return value ? [[name, value]] : [];
  });
  return { ...map, ...Object.fromEntries(sidebar) };
}

/** The Tailwind utilities that take a colour, as in `bg-<colour>`. */
const COLOURED = [
  "bg|text|decoration|accent|caret|fill|stroke|outline|divide|placeholder|via|inset-ring",
  "border(?:-[a-z]{1,2})?|ring(?:-offset)?|(?:inset-|drop-|text-)?shadow",
  "(?:mask-(?:[a-z]+-)?)?(?:from|to)|scrollbar-(?:thumb|track)",
].join("|");

/** Whether a source names the token, as a variable, as Tailwind's colour or in a class that takes a colour. */
export function usesToken(source: string, token: string): boolean {
  // Most sources name none, and a plain search says so in a tenth of the time.
  return (
    source.includes(token) &&
    new RegExp(`(?<![\\w-])(?:--(?:color-)?|(?:${COLOURED})-)${token}(?![\\w-])`).test(source)
  );
}

const numbered = (name: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${name}-${from + i}`);

/**
 * The tokens that shadcn's Tailwind 4 theme doesn't define, or not in the colours we need, by what
 * belongs together: a source that uses one gets its whole group. shadcn has `destructive`, but no
 * `destructive-foreground`.
 */
const TOKEN_GROUPS = [
  ["glow-1", "glow-2", "glow-3"],
  numbered("chart", 1, 5),
  numbered("chart", 6, 12),
  numbered("chart-on", 1, 12),
  [...numbered("chart-scale", 1, 7), ...numbered("chart-scale-on", 1, 7)],
  [...numbered("chart-diverging", 1, 7), ...numbered("chart-diverging-on", 1, 7)],
  ["success", "success-foreground"],
  ["warning", "warning-foreground"],
  ["info", "info-foreground"],
  ["destructive-foreground"],
  ["overlay"],
  ["popup-shadow"],
  ["shadow-color"],
  ["glow-dark"],
];

/** The tokens beyond shadcn's that a source needs, so installing it brings them along. */
export function cssVarsFor(
  source: string,
  tokens: Tokens,
): { light: TokenMap; dark: TokenMap } | undefined {
  const names = TOKEN_GROUPS.filter((group) =>
    group.some((name) => usesToken(source, name)),
  ).flat();
  if (names.length === 0) return undefined;
  const pick = (map: TokenMap) =>
    Object.fromEntries(names.filter((n) => n in map).map((n) => [n, map[n] as string]));
  return { light: pick(tokens.light), dark: pick(tokens.dark) };
}

/**
 * What Tailwind needs for the classes of role colours in a source, such as `bg-primary-soft`. Nobody declares
 * a role, so the class itself has to know what stands in for it. `roles` holds that for each.
 */
export function roleColorsFor(source: string, roles: TokenMap): TokenMap | undefined {
  const used = Object.entries(roles).filter(
    ([name]) =>
      source.includes(name) &&
      new RegExp(`(?<![\\w-])(?:--color|${COLOURED})-${name}(?![\\w-])`).test(source),
  );
  if (used.length === 0) return undefined;
  return Object.fromEntries(
    used.map(([name, instead]) => [`color-${name}`, `var(--${name}, ${instead})`]),
  );
}

interface BuildContext {
  baseUrl: string;
  /** The default theme's. */
  tokens: Tokens;
  /** The names that only a theme states, for the default one works them out from another colour. */
  painted?: readonly string[];
  /** What stands in for each colour that is declared nowhere, by its name. */
  roles?: TokenMap;
  wireframe?: Tokens;
  pkgDeps: Record<string, string>;
  barrel: ReadonlyMap<string, BarrelEntry>;
  read: (path: string) => string;
}

/** A file's content as the registry serves it, and the packages and items that content imports. */
interface ServedFile {
  content: string;
  dependencies: string[];
  registryNames: string[];
}

function servePackageFile(
  source: string,
  srcRelPath: string,
  item: ManifestItem,
  ctx: BuildContext,
): ServedFile {
  const { dependencies, registryNames } = collectDependencies(source, srcRelPath, ctx.pkgDeps);
  // An item's own files reach each other directly; only other items are dependencies.
  const own = new Set(item.files.map((file) => stem(file.path)));
  return {
    content: rewriteImports(source, srcRelPath),
    dependencies,
    registryNames: registryNames.filter((name) => !own.has(name)),
  };
}

/**
 * A block's files are served side by side, so they keep their relative imports of each other. What
 * they import from glowyx-ui comes from the items that ship it.
 */
function serveBlockFile(
  source: string,
  repoPath: string,
  item: ManifestItem,
  ctx: BuildContext,
): ServedFile {
  const { content, registryNames } = splitBarrelImports(source, repoPath, ctx.barrel);
  const own = new Set(item.files.map((file) => withoutExtension(file.path)));
  for (const specifier of modulesIn(content)) {
    if (!specifier.startsWith(".")) continue;
    const path = resolveRelative(specifier, repoPath);
    // A folder stands for its index file.
    if (!own.has(path) && !own.has(posix.join(path, "index")))
      throw new Error(`${repoPath} imports "${specifier}", which isn't a file of its item`);
  }
  const { dependencies } = collectDependencies(content, repoPath, ctx.pkgDeps);
  return { content, dependencies, registryNames };
}

/** A mode's tokens as the declarations of a rule. */
function asRule(tokens: TokenMap): CssRule {
  return Object.fromEntries(Object.entries(tokens).map(([name, value]) => [`--${name}`, value]));
}

/** What a theme puts into a project: its tokens, light and dark, and what isn't a variable. */
function themeRules(name: string, ctx: BuildContext): Pick<RegistryItem, "cssVars" | "css"> {
  const file = sourceOf({ kind: "theme", id: name }) ?? "";
  // What a theme leaves out stays as the default has it, as in an app that installed the package.
  const own = name === "theme" ? ctx.tokens : parseTokens(ctx.read(file), file);
  const { wireframe } = ctx;
  // What only a theme states goes back to its default, as in tokens.css: in the greys of the wireframe mode, and
  // in a project that takes the default theme after another. Or that one's colour would show.
  const back = Object.fromEntries((ctx.painted ?? []).map((token) => [token, "initial"]));
  const grey = (tokens: TokenMap) => asRule({ ...back, ...withSidebar(tokens) });
  return {
    cssVars: {
      // shadcn's own steps give other corners from the same --radius.
      theme: parseCorners(ctx.read(`${SRC_ROOT}/styles/theme-only.css`)),
      light: withSidebar({ ...ctx.tokens.light, ...back, ...own.light }),
      dark: withSidebar({ ...ctx.tokens.dark, ...back, ...own.dark }),
    },
    // Not a variable, so it can't go in cssVars. In a layer, as in tokens.css, so that the CLI
    // doesn't write it over a color-scheme in the project's own :root.
    css: {
      "@layer theme": { ":root": { "color-scheme": "light" } },
      ".dark": { "color-scheme": "dark" },
      ...(wireframe && {
        ".wireframe.wireframe": grey(wireframe.light),
        ".wireframe.dark, .wireframe .dark, .dark .wireframe": grey(wireframe.dark),
      }),
    },
  };
}

/**
 * The two switches between day and night, as tokens.css sets them. A copied file of colours reads them, and
 * a project that only copies files has nothing else that sets them. Then both colours of a pair would count
 * at once, which is no colour: a button in a part with `brand-teal` had no fill.
 */
const switches = `
/* Which of each pair of colours counts: the first by day, the second in a dark part. */
@layer theme {
  .dark .light,
  :host(.dark) .light,
  :host,
  :root {
    --glowyx-if-light: initial;
    --glowyx-if-dark: ;
  }

  :host(.dark),
  .dark {
    --glowyx-if-light: ;
    --glowyx-if-dark: initial;
  }
}
`;
const withSwitches = (css: string) => (css.includes("var(--glowyx-if-") ? css + switches : css);

/**
 * Classes that give the page other colours or corners are served in no layer. shadcn's `init` writes a project's
 * own to `:root` and `.dark` in none, and on `html` those would win over every class in a layer. The mode for
 * more contrast needs no class, so there they go on winning: it doesn't know them, and would paint over them.
 */
function outOfLayer(css: string): string {
  if (!/^ +--(?:background|primary|success|radius):/m.test(css) || css.includes("contrast-more")) {
    return css;
  }
  return css.replace(
    /^@layer theme \{\n([\s\S]*?)^\}\n/m,
    (_, rules: string) =>
      `/* In no layer, or a project's own :root and .dark would win. */\n${rules.replace(/^ {2}/gm, "")}`,
  );
}

export function buildItem(item: ManifestItem, ctx: BuildContext): RegistryItem {
  const dependencies = new Set<string>();
  const registryNames = new Set<string>(item.registryDependencies);
  let usedVars: { light: TokenMap; dark: TokenMap } | undefined;
  let usedRoles: TokenMap | undefined;

  const files = item.files.map((file) => {
    const path = outputPathFor(file.path);
    const source = ctx.read(file.path);
    const roles = roleColorsFor(source, ctx.roles ?? {});
    if (roles) usedRoles = { ...usedRoles, ...roles };
    // What stands in for a role is mixed from colours that the project may lack too.
    const vars = cssVarsFor([source, ...Object.values(roles ?? {})].join("\n"), ctx.tokens);
    if (vars) {
      usedVars = {
        light: { ...usedVars?.light, ...vars.light },
        dark: { ...usedVars?.dark, ...vars.dark },
      };
    }
    const place = { path, type: file.type, target: targetFor(file.path) };
    if (path.endsWith(".css")) return { ...place, content: withSwitches(outOfLayer(source)) };
    // A lone one pairs with the next in the file, and an import between them would be missed. Write it as {"`"}.
    if (source.replace(STRING_OR_COMMENT, "").includes("`")) {
      throw new Error(`${file.path} has a backtick without a pair, so its imports can't be read`);
    }
    const srcRelPath = pathUnder(SRC_ROOT, file.path);
    const served = srcRelPath
      ? servePackageFile(source, srcRelPath, item, ctx)
      : serveBlockFile(source, file.path, item, ctx);
    for (const d of served.dependencies) dependencies.add(d);
    for (const n of served.registryNames) registryNames.add(n);
    return { ...place, content: served.content };
  });

  const built: RegistryItem = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: [...dependencies].sort(),
    registryDependencies: [...registryNames].sort().map((n) => `${ctx.baseUrl}/r/${n}.json`),
    files,
  };
  if (SAYS_LICENCE.has(item.type)) built.docs = LICENCE;
  if (item.type === "registry:theme") {
    Object.assign(built, themeRules(item.name, ctx));
  } else if (item.font) {
    built.font = item.font;
    const { dependency, weight = [] } = item.font;
    const more = dependency.startsWith("@fontsource/") ? weight.filter((w) => w !== "400") : [];
    if (more.length > 0) {
      // The CLI installs the package in a project without next/font only, and imports one weight.
      built.dependencies.push(dependency);
      built.css = Object.fromEntries(more.map((w) => [`@import "${dependency}/${w}.css"`, {}]));
    }
  } else if (usedVars || usedRoles) {
    built.cssVars = {
      ...(usedRoles && { theme: usedRoles }),
      ...(usedVars ?? { light: {}, dark: {} }),
    };
  }
  return built;
}

/** Whitespace, `//` line comments and block comments, however many, before the first statement. */
const LEADING_TRIVIA = /^(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/;

/**
 * Whether a source starts with a "use client" directive, in either quote, after any whitespace and
 * comments. A comment that names the directive is not one. check.ts runs it on installed files;
 * it lives here, rather than in check.ts, so it can be tested.
 */
export function startsWithUseClient(source: string): boolean {
  return /^(["'])use client\1/.test(source.replace(LEADING_TRIVIA, ""));
}

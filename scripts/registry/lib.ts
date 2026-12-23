/**
 * Pure functions that turn packages/ui source files, and the docs' blocks, into shadcn registry
 * items. The registry and the npm package are built from the same files; blocks are only in the
 * registry.
 */
import { posix } from "node:path";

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
}

export interface RegistryItem {
  $schema: "https://ui.shadcn.com/schema/registry-item.json";
  name: string;
  type: string;
  title: string;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  files: { path: string; type: string; content: string }[];
  cssVars?: { light: TokenMap; dark: TokenMap };
}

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
 * `registry/glowyx/components/<block>/<file>`, which keeps a block's files side by side.
 */
export function outputPathFor(repoPath: string): string {
  const srcRelPath = pathUnder(SRC_ROOT, repoPath);
  if (srcRelPath) return registryPathFor(srcRelPath);
  const blockPath = pathUnder(BLOCKS_ROOT, repoPath);
  if (blockPath) return `registry/${NAMESPACE}/components/${blockPath}`;
  throw new Error(`${repoPath} is outside ${SRC_ROOT} and ${BLOCKS_ROOT}`);
}

const SPECIFIER = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g;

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

/** Relative specifiers become `@/registry/glowyx/{ui|hooks|lib}/<name>`, which the shadcn CLI maps onto the user's aliases. */
export function rewriteImports(source: string, srcRelPath: string): string {
  return source.replace(SPECIFIER, (match, lead: string, quote: string, specifier: string) => {
    if (!specifier.startsWith(".")) return match;
    const target = resolveRelative(specifier, srcRelPath);
    return `${lead}${quote}@/registry/${NAMESPACE}/${folderFor(target)}/${stem(target)}${quote}`;
  });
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
  for (const [, , , specifier] of source.matchAll(SPECIFIER)) {
    if (!specifier) continue;
    if (specifier.startsWith(".")) {
      registryNames.add(stem(resolveRelative(specifier, srcRelPath)));
      continue;
    }
    const root = packageRoot(specifier);
    if (PEERS.has(root) || specifier.startsWith("node:")) continue;
    const range = pkgDeps[root];
    if (!range)
      throw new Error(`${srcRelPath} imports "${root}", which glowyx-ui does not depend on`);
    dependencies.add(`${root}@${range}`);
  }
  return { dependencies: [...dependencies].sort(), registryNames: [...registryNames].sort() };
}

function declarations(block: string): TokenMap {
  const out: TokenMap = {};
  for (const [, name, value] of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    if (name && value) out[name] = value.trim();
  }
  return out;
}

/**
 * Splits tokens.css into light (`:root`) and dark (`.dark`). Light-only tokens such as radius
 * stay in light: the shadcn CLI writes light into :root, where they take effect.
 */
export function parseTokens(css: string): Tokens {
  const light = declarations(/:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "");
  const dark = declarations(/\.dark\s*\{([^}]*)\}/.exec(css)?.[1] ?? "");
  return { light, dark };
}

/** The Tailwind utilities that take a colour, as in `bg-<colour>`. */
const COLOUR_UTILITY =
  "(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|shadow|caret|divide|accent|placeholder)";
const STATUS_USE = new RegExp(
  String.raw`\b${COLOUR_UTILITY}-(success|warning|info)(-foreground)?\b`,
  "g",
);
/** shadcn's Tailwind 4 theme defines `destructive` but not `destructive-foreground`. */
const DESTRUCTIVE_FOREGROUND_USE = new RegExp(
  String.raw`\b${COLOUR_UTILITY}-destructive-foreground\b`,
);

/** The tokens beyond shadcn's that a source needs, so installing it brings them along. */
export function cssVarsFor(
  source: string,
  tokens: Tokens,
): { light: TokenMap; dark: TokenMap } | undefined {
  const names = new Set<string>();
  if (/(?:--)?glow-\d/.test(source)) for (const n of ["glow-1", "glow-2", "glow-3"]) names.add(n);
  if (/--chart-[1-5]\b/.test(source)) {
    for (const n of [1, 2, 3, 4, 5]) names.add(`chart-${n}`);
  }
  for (const [, status] of source.matchAll(STATUS_USE)) {
    if (status) {
      names.add(status);
      names.add(`${status}-foreground`);
    }
  }
  if (DESTRUCTIVE_FOREGROUND_USE.test(source)) names.add("destructive-foreground");
  if (names.size === 0) return undefined;
  const pick = (map: TokenMap) =>
    Object.fromEntries([...names].filter((n) => n in map).map((n) => [n, map[n] as string]));
  return { light: pick(tokens.light), dark: pick(tokens.dark) };
}

interface BuildContext {
  baseUrl: string;
  tokens: Tokens;
  pkgDeps: Record<string, string>;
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

/** A block's files are served side by side, so they keep their relative imports of each other. */
function serveBlockFile(
  source: string,
  repoPath: string,
  item: ManifestItem,
  ctx: BuildContext,
): ServedFile {
  const own = new Set(item.files.map((file) => withoutExtension(file.path)));
  for (const [, , , specifier] of source.matchAll(SPECIFIER)) {
    if (specifier?.startsWith(".") && !own.has(resolveRelative(specifier, repoPath)))
      throw new Error(`${repoPath} imports "${specifier}", which isn't a file of its item`);
  }
  const { dependencies } = collectDependencies(source, repoPath, ctx.pkgDeps);
  return { content: source, dependencies, registryNames: [] };
}

export function buildItem(item: ManifestItem, ctx: BuildContext): RegistryItem {
  const dependencies = new Set<string>();
  const registryNames = new Set<string>();
  let usedVars: { light: TokenMap; dark: TokenMap } | undefined;

  const files = item.files.map((file) => {
    const path = outputPathFor(file.path);
    const source = ctx.read(file.path);
    const srcRelPath = pathUnder(SRC_ROOT, file.path);
    const served = srcRelPath
      ? servePackageFile(source, srcRelPath, item, ctx)
      : serveBlockFile(source, file.path, item, ctx);
    for (const d of served.dependencies) dependencies.add(d);
    for (const n of served.registryNames) registryNames.add(n);
    const vars = cssVarsFor(source, ctx.tokens);
    if (vars) {
      usedVars = {
        light: { ...usedVars?.light, ...vars.light },
        dark: { ...usedVars?.dark, ...vars.dark },
      };
    }
    return { path, type: file.type, content: served.content };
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
  if (item.type === "registry:theme") {
    built.cssVars = { light: ctx.tokens.light, dark: ctx.tokens.dark };
  } else if (usedVars) {
    built.cssVars = usedVars;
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

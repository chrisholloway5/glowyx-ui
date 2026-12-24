/** What has to hold for whatever the shadcn CLI wrote into an app, by one set of rules for all items. */
import { basename } from "node:path";
import { type CssRule, type RegistryItem, startsWithUseClient, usesToken } from "./lib.ts";

/** Where an app keeps what the registry calls ui, hooks, lib and components. */
export type Folders = Readonly<Record<"ui" | "hooks" | "lib" | "components", string>>;

export interface ServedFile {
  /** The text as the registry serves it. */
  content: string;
  /** The item that brings it, and why it is there. */
  from: string;
}

const REGISTRY = "@/registry/glowyx/";
const STYLES = "src/index.css";

/** The files the CLI writes for these items and all they need, by their path in the app. */
export function servedFiles(
  names: readonly string[],
  serve: (name: string) => RegistryItem,
  folders: Folders,
): Map<string, ServedFile> {
  const files = new Map<string, ServedFile>();
  const seen = new Set(names);
  const queue = names.map((name) => ({ name, from: name }));
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    const { name, from } = next;
    const item = serve(name);
    for (const { path, content } of item.files) {
      const [, folder = "", rest = ""] = /^registry\/glowyx\/([^/]+)\/(.+)$/.exec(path) ?? [];
      if (folder === "styles") {
        files.set(`styles/${rest}`, { content, from });
        continue;
      }
      if (!(folder in folders)) throw new Error(`${name}: no folder for ${path}`);
      files.set(`${folders[folder as keyof Folders]}/${rest}`, { content, from });
    }
    for (const url of item.registryDependencies) {
      const needed = basename(url, ".json");
      if (seen.has(needed)) continue;
      seen.add(needed);
      queue.push({ name: needed, from: `${needed}, which ${name} needs` });
    }
  }
  return files;
}

/** `"src/ui/alert.tsx"` → `"@/ui/alert"`. */
const aliasOf = (path: string) => path.replace(/^src\//, "@/").replace(/\.tsx?$/, "");

/** What a file imports by an alias. */
const aliasesIn = (text: string) =>
  Array.from(text.matchAll(/\b(?:from|import)\s*["'](@\/[^"']+)["']/g), ([, name = ""]) => name);

/**
 * One line for each thing that is wrong with the files: one that isn't there, an import that leads
 * nowhere, still leads to the registry or the package, or got lost, and a "use client" too many or
 * too few. `read` gives a file of the app, or `undefined` where there is none.
 */
export function installedProblems(
  files: ReadonlyMap<string, ServedFile>,
  read: (path: string) => string | undefined,
  folders: Folders,
): string[] {
  const problems: string[] = [];
  const installed = new Map(Array.from(files.keys(), (path) => [path, read(path)]));
  const there = new Set(
    Array.from(installed, ([path, text]) => (text === undefined ? "" : aliasOf(path))),
  );
  for (const [path, { content }] of files) {
    const say = (what: string) => problems.push(`${path}: ${what}`);
    const text = installed.get(path);
    if (text === undefined) {
      say("was not installed");
      continue;
    }
    if (text.includes("@/registry/")) say("still imports from @/registry/");
    if (/\b(?:from|import)\s*["']glowyx-ui\b/.test(text)) say("still imports glowyx-ui");
    const imported = aliasesIn(text).filter((name) => !name.startsWith("@/registry/"));
    for (const name of new Set(imported)) {
      if (!there.has(name)) say(`imports ${name}, which was not installed`);
    }
    for (const name of new Set(aliasesIn(content))) {
      const [folder = "", ...rest] = name.slice(REGISTRY.length).split("/");
      const wanted = aliasOf([folders[folder as keyof Folders], ...rest].join("/"));
      if (!imported.includes(wanted)) say(`does not import ${wanted}`);
    }
    if (startsWithUseClient(content) !== startsWithUseClient(text)) {
      say(`must ${startsWithUseClient(content) ? "" : "not "}start with "use client"`);
    }
  }
  return problems;
}

/** The declarations of every block with this selector, a later one over an earlier one. */
function declared(css: string, selector: string): Map<string, string> {
  const escaped = selector.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&").replaceAll(" ", "\\s+");
  const blocks = css.matchAll(new RegExp(`(?:^|[\\s}{;])${escaped}\\s*\\{([^{}]*)\\}`, "g"));
  return new Map(
    Array.from(blocks, ([, block = ""]) =>
      Array.from(block.matchAll(/([\w-]+)\s*:\s*([^;]+);/g), ([, name = "", value = ""]) => {
        return [name, value.replace(/\s+/g, " ").trim()] as const;
      }),
    ).flat(),
  );
}

/**
 * One line for each token that an item brings and the app's stylesheet lacks, and for each of `ours`
 * that a file uses and the stylesheet doesn't set.
 */
export function tokenProblems(
  css: string,
  items: readonly RegistryItem[],
  sources: ReadonlyMap<string, string>,
  ours: readonly string[] = [],
): string[] {
  const problems = new Set<string>();
  const light = declared(css, ":root");
  const dark = declared(css, ".dark");
  const theme = declared(css, "@theme inline");
  for (const { name, cssVars } of items) {
    const lacks = (what: string, where: string) =>
      problems.add(`${STYLES}: lacks ${what} in ${where}, which ${name} brings`);
    for (const token of Object.keys(cssVars?.light ?? {}))
      if (!light.has(`--${token}`)) lacks(`--${token}`, ":root");
    for (const token of Object.keys(cssVars?.dark ?? {}))
      if (!dark.has(`--${token}`)) lacks(`--${token}`, ".dark");
    // Without this line, a class such as bg-success draws nothing.
    for (const [token, value] of Object.entries(cssVars?.light ?? {})) {
      if (value.startsWith("oklch(") && theme.get(`--color-${token}`) !== `var(--${token})`)
        lacks(`--color-${token}`, "@theme inline");
    }
  }
  for (const [path, source] of sources) {
    for (const token of ours) {
      if (!light.has(`--${token}`) && usesToken(source, token))
        problems.add(`${path}: uses --${token}, which ${STYLES} doesn't set`);
    }
  }
  return [...problems];
}

/** Every item that installing these brings, themselves first. */
export function withNeeds(
  names: readonly string[],
  serve: (name: string) => RegistryItem,
): string[] {
  const all = new Set(names);
  for (const name of all)
    for (const url of serve(name).registryDependencies) all.add(basename(url, ".json"));
  return [...all];
}

/**
 * One line for each of `ours` that an item's files use and that neither `css`, the stylesheet of an
 * app without anything of ours, nor the item with all it needs sets. Each item is looked at by itself.
 */
export function tokensNotBrought(
  names: readonly string[],
  serve: (name: string) => RegistryItem,
  css: string,
  ours: readonly string[],
): string[] {
  const there = declared(css, ":root");
  const beyond = ours.filter((token) => !there.has(`--${token}`));
  return names.flatMap((name) => {
    const brought = new Set(
      withNeeds([name], serve).flatMap((each) => Object.keys(serve(each).cssVars?.light ?? {})),
    );
    const lacking = beyond.filter((token) => !brought.has(token));
    return serve(name).files.flatMap(({ path, content }) =>
      lacking
        .filter((token) => usesToken(content, token))
        .map(
          (token) =>
            `${path.replace("registry/glowyx/", "src/")}: uses --${token}, which ${name} doesn't bring`,
        ),
    );
  });
}

/** One line for each value of a theme that the app's stylesheet doesn't have. */
export function themeProblems(css: string, { name, cssVars, css: rules = {} }: RegistryItem) {
  const problems: string[] = [];
  const compare = (selector: string, wanted: CssRule) => {
    const found = declared(css, selector);
    for (const [property, value] of Object.entries(wanted)) {
      if (typeof value !== "string") compare(property, value);
      else if (found.get(property) !== value) {
        const is = found.get(property) ?? "missing";
        problems.push(`${STYLES}: ${property} is ${is} in ${selector}, and ${name} sets ${value}`);
      }
    }
  };
  const variables = (tokens: Record<string, string> = {}) =>
    Object.fromEntries(Object.entries(tokens).map(([token, value]) => [`--${token}`, value]));
  compare(":root", variables(cssVars?.light));
  compare(".dark", variables(cssVars?.dark));
  compare("@theme inline", variables(cssVars?.theme));
  for (const [selector, rule] of Object.entries(rules)) {
    if (typeof rule !== "string") compare(selector, rule);
  }
  return problems;
}

/** The classes that the last rule with this selector applies. */
function applied(css: string, selector: string): string[] {
  const rules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g), ([, before = "", block = ""]) => {
    const [, classes = ""] = /@apply\s+([^;]+);/.exec(block) ?? [];
    return { selector: before.replace(/\s+/g, " ").trim(), classes };
  });
  const last = rules.filter((rule) => rule.selector === selector).at(-1);
  return last?.classes.split(/\s+/) ?? [];
}

/**
 * One line for each part of a font that the CLI didn't write into the app's stylesheet, and one when
 * it gave the font to the wrong text. `shadcn init` gives `html` the class font-sans: only a font
 * for `--font-sans` is for all of the app.
 */
export function fontInstallProblems(css: string, { name, font, css: rules }: RegistryItem) {
  if (!font) return [`${name}: has no font`];
  const imports = [`@import "${font.dependency}"`, ...Object.keys(rules ?? {})];
  const problems = imports
    .filter((line) => !css.includes(line))
    .map((line) => `${STYLES}: lacks ${line}, which ${name} brings`);
  const family = declared(css, "@theme inline").get(font.variable);
  if (family !== font.family)
    problems.push(
      `${STYLES}: ${font.variable} is ${family ?? "missing"}, and ${name} sets ${font.family}`,
    );
  const page = applied(css, "html").join(" ");
  if (page !== "font-sans")
    problems.push(`${STYLES}: html has ${page || "no font"} after ${name}, not font-sans`);
  const { selector = "html" } = font;
  if (!applied(css, selector).includes(font.variable.slice(2)))
    problems.push(`${STYLES}: ${selector} doesn't get ${font.variable}, which ${name} brings`);
  return problems;
}

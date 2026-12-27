/**
 * What `npm run sync` writes into the folder of a whole template, so that nobody keeps it up to date by
 * hand: the files that all templates have in common, from base/; its package.json; its look, which the entry
 * says; and its sections, whose files are those of their own pages. All else there is the template's own.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { FontItem, TemplateItem } from "../../apps/docs/src/content/item.ts";
import { presetOf } from "../../apps/docs/src/content/template-look.ts";
import { cssSnippet, fontUses } from "../../apps/docs/src/site/fonts/install.ts";
import { fontFallbackCss } from "../../packages/ui/src/lib/font-fallbacks.ts";
import { BLOCKS, blockFiles, byPath, type Library, sourcesOf } from "../items/library.ts";
import { repo } from "../items/load.ts";

type Settings = TemplateItem["look"]["settings"];

export const TEMPLATES = "templates";
export const BASE = "scripts/templates/base";
/**
 * Every file that base/ has or has had. A name stays when its file is renamed or taken away there, so that
 * sync finds the templates that still have it.
 */
export const SHARED_FILES: readonly string[] = [
  ".gitignore",
  "LICENSE",
  "app/robots.ts",
  "app/share/[picture]/route.tsx",
  "app/sitemap.ts",
  "components/light-on-paper.tsx",
  "components/router-links.tsx",
  "lib/metadata.ts",
  "next.config.ts",
  "postcss.config.mjs",
  "tsconfig.json",
];

const LOOK = "content/look.ts";
const LOOK_CSS = "app/look.css";
const STAND_INS = "app/font-fallbacks.css";
const MANIFEST = "package.json";

/** Where the versions stand that this repository uses and tests, the nearest first. */
const MANIFESTS = ["apps/docs/package.json", "packages/ui/package.json", "package.json"];
const FONT_FILES = "scripts/docs/font-files.json";

/** The packages of every template, named in its code or not. */
const ALWAYS = ["glowyx-ui", "next", "react", "react-dom"];
const ALWAYS_TO_BUILD = [
  "@tailwindcss/postcss",
  "@types/node",
  "@types/react",
  "@types/react-dom",
  "tailwindcss",
  "typescript",
];

/** Where the code is that a template may get as a file of its own, by the ending of that file. */
const LIBS = { ts: "packages/ui/src/lib", tsx: "packages/ui/src/components/ui" };

export const templatesIn = ({ items }: Pick<Library, "items">): TemplateItem[] =>
  items.filter((item) => item.kind === "template");

export const folderOf = (id: string) => `${TEMPLATES}/${id}`;

/** The ids of its sections, each once, in the order in which they are met. */
export const sectionsOf = ({ pages }: Pick<TemplateItem, "pages">): string[] => [
  ...new Set(pages.flatMap(({ sections }) => [...sections])),
];

/** Whether it holds the words of a section or what stands in for its server: each template has its own. */
const isOwn = (path: string) => /-(?:data|sample)\.tsx?$/.test(path);

/** The files of a folder and what is in it, but for what a build or an installation left there. */
export function filesIn(root: string, folder: string): string[] {
  if (!existsSync(join(root, folder))) return [];
  return readdirSync(join(root, folder), { withFileTypes: true })
    .flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (!entry.isDirectory()) return [path];
      return /^(?:\..*|node_modules|out)$/.test(entry.name) ? [] : filesIn(root, path);
    })
    .sort(byPath);
}

/**
 * Whether sync writes this file of a template. It goes by the name alone, so that it also holds for one of
 * another commit.
 */
export function isWritten(path: string, root = repo): boolean {
  const [, inside] = /^templates\/[^/]+\/(.+)$/.exec(path) ?? [];
  if (!inside) return false;
  if ([LOOK, LOOK_CSS, STAND_INS, MANIFEST].includes(inside)) return true;
  const [, section] = /^components\/(.+\/.+)$/.exec(inside) ?? [];
  if (section) return !isOwn(section) && existsSync(join(root, BLOCKS, section));
  // By its name it can't be told from a file of one's own, so that one mustn't have the name of any there.
  const [, lib, ending] = /^lib\/([\w-]+\.(tsx?))$/.exec(inside) ?? [];
  if (lib && existsSync(join(root, LIBS[ending === "tsx" ? "tsx" : "ts"], lib))) return true;
  return existsSync(join(repo, BASE, inside));
}

/** The files of all templates that sync writes, once it has. */
export const writtenFiles = (root = repo): string[] =>
  filesIn(root, TEMPLATES).filter((path) => isWritten(path, root));

/** What sync writes into one template's folder, by path. */
export interface Written {
  /** As they are. */
  copies: Map<string, string>;
  /** For the linter to put in order. */
  made: Map<string, string>;
}

export function templateFiles(library: Library, item: TemplateItem): Written {
  const folder = folderOf(item.id);
  const copies = new Map<string, string>();
  // Always this repository's own, also for the small made-up ones of the tests.
  for (const path of filesIn(repo, BASE)) {
    copies.set(`${folder}${path.slice(BASE.length)}`, readFileSync(join(repo, path), "utf8"));
  }
  for (const id of sectionsOf(item)) {
    for (const path of blockFiles(library, id)) {
      const target = `${folder}/components${path.slice(BLOCKS.length)}`;
      // Both are there to begin with, and then left alone.
      if (isOwn(path) && existsSync(join(library.root, target))) continue;
      copies.set(target, library.read(path));
    }
  }

  const made = new Map<string, string>();
  for (const id of item.libs ?? []) {
    for (const path of sourcesOf(library, id)) {
      // What it takes from its neighbours there is part of the package here, so several lines may become one.
      const code = library.read(path).replace(/(\bfrom )"\.[\w./-]+\.js"/g, '$1"glowyx-ui"');
      made.set(`${folder}/lib/${posix.basename(path)}`, code);
    }
  }
  const pairing = library.byId.get(item.look.pairing);
  if (pairing?.kind === "font") {
    made.set(`${folder}/${LOOK_CSS}`, lookCss(library, item.look.settings, pairing));
    made.set(`${folder}/${STAND_INS}`, standInsCss(library, pairing));
  }
  made.set(`${folder}/${LOOK}`, lookOf(item.look.settings));

  const texts = new Map(filesIn(library.root, folder).map((path) => [path, library.read(path)]));
  for (const [path, text] of [...copies, ...made]) texts.set(path, text);
  const manifest = packageJson(library.root, item, texts);
  made.set(`${folder}/${MANIFEST}`, `${JSON.stringify(manifest, null, 2)}\n`);
  return { copies, made };
}

const lookOf = (settings: Settings) => `import type { ThemeSettings } from "glowyx-ui";

/**
 * How it looks: try another value here. Each of these settings has its file in app/look.css, and one more
 * needs its own there. All of them: https://glowyx-ui.com/docs/themes/#presets
 *
 * The main colour, \`brand\`, stands in two more places, which don't follow it: \`colour\` in content/, beside
 * your name, for the pictures of shared links and the bar around the page on a phone, and the tab's icon, app/icon.svg.
 */
export const look = ${JSON.stringify(settings)} satisfies ThemeSettings;
`;

/** The fonts of a pairing with what each is for, and with the font of the device that stands in for it at first. */
function fontsOf(library: Library, pairing: FontItem) {
  const fonts = library.items.filter((item) => item.kind === "font");
  const uses = fontUses(pairing, new Map(fonts.map((font) => [font.id, font])));
  const idOf = ({ dependency }: FontItem["font"]) =>
    fonts.find((each) => !each.pairing && each.font.dependency === dependency)?.id ?? "";
  const standIns = new Map(uses.map(({ font }) => [font, fontFallbackCss(idOf(font))]));
  return { uses, standIns };
}

const standInsCss = (library: Library, pairing: FontItem) => `/*
 * Fonts that the device has, stretched to the size of those that are on their way, so that no line breaks
 * anew when they arrive. For another font, fontFallbackCss() from glowyx-ui gives you its rules.
 */
${[...fontsOf(library, pairing).standIns.values()].map(({ css }) => css).join("")}`;

function lookCss(library: Library, settings: Settings, pairing: FontItem): string {
  const { uses, standIns } = fontsOf(library, pairing);
  const sheets = Object.keys(settings).flatMap(
    (key) => presetOf[key as keyof typeof presetOf] ?? [],
  );
  return `/* Every value of the settings in content/look.ts. */
${sheets.map((sheet) => `@import "glowyx-ui/themes/${sheet}.css";\n`).join("")}
/* The fonts, ${pairing.title}. Others: https://glowyx-ui.com/docs/fonts/ */
@import "./font-fallbacks.css";
${cssSnippet(uses, (font) => standIns.get(font)?.fontFamily ?? font.fallback)}
`;
}

/** The packages that code or a stylesheet names: "next" for "next/navigation". */
export function packagesIn(path: string, text: string): string[] {
  const isCode = /\.[jt]sx?$/.test(path);
  if (!isCode && !path.endsWith(".css")) return [];
  const names = isCode
    ? text.matchAll(
        /^(?:import|export)\s(?:[^;"'`]*?\bfrom\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']/gm,
      )
    : text.matchAll(/^@(?:import|plugin) "([^"]+)"/gm);
  return Array.from(names, ([, name, loaded]) => name ?? loaded ?? "")
    .filter((name) => !/^(?:\.|@\/|node:)/.test(name))
    .map((name) => /^(?:@[^/]+\/)?[^/]+/.exec(name)?.[0] ?? name);
}

/** The version of each package, as a range that takes what mends it. */
export function versionsIn(root: string): (name: string) => string | undefined {
  const read = (path: string) =>
    existsSync(join(root, path)) ? JSON.parse(readFileSync(join(root, path), "utf8")) : {};
  const manifests = MANIFESTS.map(read);
  const fonts = read(FONT_FILES);
  return (name) => {
    if (name === "glowyx-ui") return `^${manifests.find((each) => each.name === name)?.version}`;
    if (fonts[name]) return `^${fonts[name].version}`;
    return manifests
      .flatMap(({ dependencies, devDependencies }) => [dependencies, devDependencies])
      .find((packages) => packages?.[name])?.[name];
  };
}

function packageJson(root: string, { id }: TemplateItem, texts: ReadonlyMap<string, string>) {
  const versionOf = versionsIn(root);
  const named = [...texts].flatMap(([path, text]) => packagesIn(path, text));
  const listed = (names: readonly string[]) =>
    Object.fromEntries(
      [...new Set(names)].sort(byPath).flatMap((name) => {
        const version = versionOf(name);
        return version ? [[name, version]] : [];
      }),
    );
  const sources = "glowyx-ui sources app/glowyx-ui.css";
  return {
    name: id,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: {
      dev: `${sources} --all && next dev`,
      build: `${sources} && next build`,
      start: "next start",
      typecheck: "next typegen && tsc --noEmit",
    },
    dependencies: listed([...ALWAYS, ...named.filter((name) => !ALWAYS_TO_BUILD.includes(name))]),
    devDependencies: listed(ALWAYS_TO_BUILD),
  };
}

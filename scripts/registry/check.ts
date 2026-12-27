/**
 * Installs registry items into fresh apps through the shadcn CLI, and checks what it wrote by one set
 * of rules for every item (installed.ts). `node scripts/registry/check.ts` runs
 * - the list of all items, and each item, by shadcn's own schemas;
 * - the tokens of every item by itself, without an app;
 * - every item in one Vite app, with the examples of all of them, linted, type-checked as in a new
 *   Next.js app, and built;
 * - one item of each kind alone, so that nothing another item brings can hide what it lacks;
 * - some items in an app that already has shadcn's own components, which must keep them;
 * - `shadcn search`, `view` and `add` by the short names, `@glowyx/button`;
 * - a theme and fonts, in a Vite app and in a Next.js one.
 *
 * `--only <id>[,<id>]` installs those items alone in one app. `--port <n>` serves the registry there.
 * `--keep` leaves the apps of a failed run. Each problem is a line on stdout, `<path or place>:
 * <problem>`, and all else goes to stderr.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { loadLibrary } from "../items/library.ts";
import { apartExports } from "../sync/package-lists.ts";
import {
  add,
  ask,
  buildApp,
  expectNone,
  install,
  linkedApp,
  Problems,
  quietNpm,
  run,
  sharedPackages,
  typecheck,
} from "./apps.ts";
import { fontForCli, fontProblems, fontRounds, googleFonts } from "./font.ts";
import {
  type Folders,
  fontInstallProblems,
  installedProblems,
  servedFiles,
  themeProblems,
  tokenProblems,
  tokensNotBrought,
  withNeeds,
} from "./installed.ts";
import {
  buildItem,
  type ManifestItem,
  parseBarrel,
  parseTokens,
  type RegistryItem,
  SRC_ROOT,
  splitBarrelImports,
} from "./lib.ts";
import { type Schemas, schemaProblems } from "./listed.ts";
import { serveDir } from "./serve.ts";

const PORT = 4319;
const here = import.meta.dirname;
const repo = join(here, "..", "..");
const { values } = parseArgs({
  options: { keep: { type: "boolean" }, only: { type: "string" }, port: { type: "string" } },
});
const port = Number(values.port ?? PORT);
const BASE_URL = `http://127.0.0.1:${port}`;

const work = mkdtempSync(join(tmpdir(), "glowyx-registry-"));
const registryOut = join(work, "registry");
const fixture = join(here, "fixture");
const read = (path: string) => readFileSync(join(repo, path), "utf8");
const say = (text: string) => console.error(text);

const manifest = JSON.parse(read("registry.json")) as { items: ManifestItem[] };
const apart = apartExports(await loadLibrary());
const tokens = parseTokens(read(`${SRC_ROOT}/styles/tokens.css`));
const ours = Object.keys(tokens.light).filter((name) => name !== "radius");

/** Where the fixture's app has its folders, by its components.json. */
const folders: Folders = {
  ui: "src/ui",
  hooks: "src/hooks",
  lib: "src/lib",
  components: "src/components",
};
const addressOf = (name: string) => `${BASE_URL}/r/${name}.json`;
const served = (name: string) =>
  JSON.parse(readFileSync(join(registryOut, "r", `${name}.json`), "utf8")) as RegistryItem;

/** Puts an item into the served registry that isn't one of ours. */
function serveToo(item: RegistryItem): void {
  writeFileSync(join(registryOut, "r", `${item.name}.json`), JSON.stringify(item));
}

const readFrom = (app: string) => (path: string) =>
  existsSync(join(app, path)) ? readFileSync(join(app, path), "utf8") : undefined;
const stylesOf = (app: string) => readFrom(app)("src/index.css") ?? "";

/** The rules for the files and tokens of these items, all of which the app has. */
function expectInstalled(app: string, names: readonly string[]): void {
  const files = servedFiles(names, served, folders);
  const sources = new Map(
    Array.from(files.keys(), (path) => [path, readFrom(app)(path) ?? ""] as const),
  );
  expectNone([
    ...installedProblems(files, readFrom(app), folders),
    ...tokenProblems(stylesOf(app), withNeeds(names, served).map(served), sources, ours),
  ]);
}

/** Puts the installed stylesheets after the others that the app's own one imports, as their pages say. */
function importSheets(app: string, sheets: readonly string[]): void {
  if (sheets.length === 0) return;
  const css = stylesOf(app);
  const at = css.indexOf("\n", css.lastIndexOf("@import ")) + 1;
  const lines = sheets.map((path) => {
    const from = relative(join(app, "src"), join(app, path)).replaceAll("\\", "/");
    return `@import "${from.startsWith(".") ? from : `./${from}`}";\n`;
  });
  writeFileSync(join(app, "src/index.css"), css.slice(0, at) + lines.join("") + css.slice(at));
}

/**
 * Writes the app's own code: it uses every installed file, so that the build compiles all of them, and
 * draws every example of ours that the installed files are enough for. An example is written for
 * the package, so its imports become the app's, as somebody who copies one does. Says how many
 * examples it draws, and which not.
 */
function writeMain(app: string, names: readonly string[]): { drawn: number; left: string[] } {
  const installed = [...servedFiles(names, served, folders).keys()];
  const files = installed.filter((path) => /\.tsx?$/.test(path));
  importSheets(
    app,
    installed.filter((path) => path.endsWith(".css")),
  );
  const aliasOf = (path: string) => path.replace(/^src\//, "@/").replace(/\.tsx?$/, "");
  const there = new Set(files.map(aliasOf));
  const barrel = parseBarrel(`${read(`${SRC_ROOT}/index.ts`)}\n${apart}`, manifest.items);
  const examples = "apps/docs/src/examples";
  mkdirSync(join(app, "src/examples"), { recursive: true });
  const ours = readdirSync(join(repo, examples)).filter((file) => file.endsWith(".tsx"));
  const drawn = ours.filter((file) => {
    const { content } = splitBarrelImports(
      read(`${examples}/${file}`),
      `${examples}/${file}`,
      barrel,
    );
    const text = content.replaceAll("@/registry/glowyx/", "@/");
    const needed = Array.from(text.matchAll(/from "(@\/[^"]+)"/g), ([, name = ""]) => name);
    if (!needed.every((name) => there.has(name))) return false;
    writeFileSync(join(app, "src/examples", file), text);
    return true;
  });
  const lines = [
    'import { StrictMode } from "react";',
    'import { createRoot } from "react-dom/client";',
    'import "./index.css";',
    ...files.map((path, i) => `import * as file${i} from "${aliasOf(path)}";`),
    ...drawn.map((file, i) => `import Example${i} from "@/examples/${basename(file, ".tsx")}";`),
    "",
    // One by one: a list of so many different modules is too much for TypeScript.
    `console.log(${files.map((_, i) => `Object.keys(file${i})`).join(", ")});`,
    'const root = document.getElementById("root");',
    "if (root)",
    "  createRoot(root).render(",
    `    <StrictMode>${drawn.map((_, i) => `<Example${i} />`).join("")}</StrictMode>,`,
    "  );",
    "",
  ];
  writeFileSync(join(app, "src/main.tsx"), lines.join("\n"));
  const left = ours.filter((file) => !drawn.includes(file)).map((file) => `${examples}/${file}`);
  return { drawn: drawn.length, left };
}

/** The ESLint rules of the apps shadcn makes, over every installed file. A warning fails too. */
async function lintInstalled(app: string): Promise<void> {
  const eslint = join(app, "node_modules/eslint/bin/eslint.js");
  const options = ["--format", "json", "--concurrency", "auto", "--max-warnings", "0"];
  for (const own of ["src/main.tsx", "src/examples/**"]) options.push("--ignore-pattern", own);
  const { code, output, stdout } = await run(process.execPath, [eslint, ...options, "src"], app, {
    silent: true,
  });
  if (!stdout.startsWith("[")) throw new Problems([`eslint: ${output.trim().split("\n")[0]}`]);
  const results = JSON.parse(stdout) as {
    filePath: string;
    messages: { line?: number; column?: number; ruleId: string | null; message: string }[];
  }[];
  const problems = results.flatMap(({ filePath, messages }) =>
    messages.map(({ line, column, ruleId, message }) => {
      const file = relative(app, filePath).replaceAll("\\", "/");
      return `${file}:${line}:${column}: ${message.split("\n")[0]} (${ruleId})`;
    }),
  );
  if (code !== 0 && problems.length === 0) problems.push(`eslint: exited with ${code}`);
  expectNone(problems);
}

/** The built stylesheet must hold the class, so a token that never reached the app fails here. */
function expectBuiltCss(app: string, selectors: readonly string[]): void {
  const dir = join(app, "dist", "assets");
  const css = readdirSync(dir)
    .filter((name) => name.endsWith(".css"))
    .map((name) => readFileSync(join(dir, name), "utf8"))
    .join("\n");
  expectNone(
    selectors
      .filter((selector) => !css.includes(selector))
      .map((selector) => `the built CSS: lacks ${selector}`),
  );
}

let apps = 0;
/** An app that shares its packages with others, and what it asked npm for. */
function smallApp(packages: string, name: string, ...fixtures: string[]) {
  apps += 1;
  const app = linkedApp(join(work, `${name}-${apps}`), packages, fixture, ...fixtures);
  return { app, npm: quietNpm(join(work, `npm-${apps}`)) };
}

/** The CLI must have asked npm for every package that these items need. */
function expectAsked(names: readonly string[], asked: readonly string[]): void {
  const packages = new Set(asked);
  expectNone(
    withNeeds(names, served).flatMap((name) =>
      served(name)
        .dependencies.filter((dependency) => !packages.has(dependency))
        .map((dependency) => `${name}: didn't bring ${dependency}`),
    ),
  );
}

/**
 * Installs these items and nothing else, and checks, type-checks and builds the app. `lint` too,
 * for items that no other app of this run lints.
 */
async function tryAlone(names: readonly string[], packages: string, lint = false): Promise<void> {
  const { app, npm } = smallApp(packages, "alone");
  await add(app, names.map(addressOf), { flags: ["--yes"], env: npm.env });
  expectInstalled(app, names);
  expectAsked(names, npm.asked());
  const { drawn } = writeMain(app, names);
  say(`${names.join(", ")}: alone with ${drawn} examples`);
  // An item that is only a stylesheet brings nothing to lint, which ESLint takes for a mistake.
  const code = [...servedFiles(names, served, folders).keys()].some((path) => /\.tsx?$/.test(path));
  await together([
    ...(lint && code ? [() => lintInstalled(app)] : []),
    () => typecheck(app),
    () => buildApp(app),
  ]);
}

/** Holds the list of all items, and each item, against the schemas of the shadcn that the apps have. */
async function checkSchemas(packages: string): Promise<void> {
  const file = createRequire(join(packages, "package.json")).resolve("shadcn/schema");
  const schemas = (await import(pathToFileURL(file).href)) as Schemas;
  const list = JSON.parse(readFileSync(join(registryOut, "r/registry.json"), "utf8"));
  expectNone(schemaProblems(list, served, schemas));
}

/**
 * Does what somebody does whose components.json says where `@glowyx` is: searches our list, looks at
 * these items and adds them, by their short names.
 */
async function tryShortNames(names: readonly string[], packages: string): Promise<void> {
  const { app, npm } = smallApp(packages, "short-names");
  const file = join(app, "components.json");
  const config = JSON.parse(readFileSync(file, "utf8"));
  const registries = { "@glowyx": addressOf("{name}") };
  writeFileSync(file, JSON.stringify({ ...config, registries }));
  const short = names.map((name) => `@glowyx/${name}`);
  const lacking = (what: string, wanted: readonly string[], items: unknown) => {
    const found = new Set((items as { name: string }[]).map(({ name }) => name));
    return wanted.filter((name) => !found.has(name)).map((name) => `${what}: doesn't find ${name}`);
  };
  const search = async (wanted: readonly string[], ...args: string[]) => {
    const answer = await ask(app, ["search", "@glowyx", "--json", "--limit", "0", ...args]);
    const { items } = answer as { items: unknown };
    expectNone(lacking(["shadcn search", ...args].join(" "), wanted, items));
  };
  const steps = [
    () => search(manifest.items.map(({ name }) => name)),
    () => search(["dialog", "alert-dialog"], "--query", "dialog"),
    async () => expectNone(lacking("shadcn view", names, await ask(app, ["view", ...short]))),
    async () => {
      await add(app, short, { flags: ["--yes"], env: npm.env });
      expectInstalled(app, names);
      expectAsked(names, npm.asked());
    },
  ];
  // Others run beside this one.
  await together(steps, 2);
}

/** Installs a theme over the fixture's plain one, and builds the app with it. */
async function tryTheme(names: readonly string[], packages: string): Promise<void> {
  const { app, npm } = smallApp(packages, "theme");
  for (const name of names) {
    await add(app, [addressOf(name)], { flags: ["--yes", "--overwrite"], env: npm.env });
    expectNone(themeProblems(stylesOf(app), served(name)));
  }
  writeFileSync(
    join(app, "src/main.tsx"),
    'import "./index.css";\n\nexport const look = "bg-card text-success rounded-xl";\nconsole.log(look);\n',
  );
  await buildApp(app);
  expectBuiltCss(app, [".bg-card", ".text-success", ".rounded-xl", ".wireframe"]);
}

/** Installs fonts, whose packages nobody fetches, in a Vite app and in what the CLI takes for a Next.js one. */
async function tryFonts(names: readonly string[], packages: string): Promise<void> {
  const vite = smallApp(packages, "fonts");
  const next = smallApp(packages, "next-fonts");
  rmSync(join(next.app, "vite.config.ts"));
  rmSync(join(next.app, "index.html"));
  writeFileSync(join(next.app, "next.config.ts"), "export default {};\n");
  mkdirSync(join(next.app, "src/app"));
  const layout = join(next.app, "src/app/layout.tsx");
  writeFileSync(
    layout,
    'import "../index.css";\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n',
  );
  const packageJson = join(next.app, "package.json");
  const own = JSON.parse(readFileSync(packageJson, "utf8"));
  own.dependencies.next = "^16.0.0";
  writeFileSync(packageJson, JSON.stringify(own));

  const rounds = fontRounds(names, (name) => served(name).font?.variable);
  const flags = ["--yes"];
  const inVite = async () => {
    for (const round of rounds) {
      await add(vite.app, round.map(addressOf), { flags, env: vite.npm.env });
      const styles = stylesOf(vite.app);
      expectNone(round.flatMap((name) => fontInstallProblems(styles, served(name))));
    }
    // Tailwind has to take the rules which the CLI wrote. The packages it only noted aren't there.
    writeFileSync(
      join(vite.app, "src/index.css"),
      stylesOf(vite.app).replace(/^@import "@fontsource.*$/gm, ""),
    );
    writeFileSync(join(vite.app, "src/main.tsx"), 'import "./index.css";\n');
    await buildApp(vite.app);
  };
  const inNext = async () => {
    for (const round of rounds) {
      await add(next.app, round.map(addressOf), { flags, env: next.npm.env });
      const written = readFileSync(layout, "utf8");
      const problems = round.flatMap((name) => {
        const { import: google = "", variable = "" } = served(name).font ?? {};
        return [`${google}({`, `variable:'${variable}'`]
          .filter((text) => !written.includes(text))
          .map((text) => `src/app/layout.tsx: lacks ${text}, which ${name} brings`);
      });
      const [taken] = /(?<!-)\bfont-(?:serif|mono|heading)\b/.exec(written) ?? [];
      if (taken)
        problems.push(`src/app/layout.tsx: html has ${taken}, which isn't for all its text`);
      expectNone(problems);
    }
  };
  await together([inVite, inNext]);
}

/** Fetches a font's package, and looks whether it has the family and the weights that the item names. */
async function fetchFont({ name, font }: RegistryItem): Promise<void> {
  if (!font) throw new Problems([`${name}: has no font`]);
  expectNone(fontProblems(font, googleFonts()).map((problem) => `${name}: ${problem}`));
  const folder = join(work, `font-${name}`);
  mkdirSync(folder);
  const manifest = { private: true, dependencies: { [font.dependency]: "*" } };
  writeFileSync(join(folder, "package.json"), JSON.stringify(manifest));
  await install(folder);
  const family = /^'([^']+)'/.exec(font.family)?.[1];
  const sheets = font.dependency.startsWith("@fontsource/")
    ? (font.weight ?? []).map((weight) => `${weight}.css`)
    : ["index.css"];
  const brought = readFrom(join(folder, "node_modules", font.dependency));
  expectNone(
    sheets
      .filter((sheet) => !brought(sheet)?.includes(`font-family: '${family}'`))
      .map((sheet) => `${font.dependency}/${sheet}: isn't there, or names no family '${family}'`),
  );
}

/** What is added to the app that has shadcn's button, dialog, label and toggle. */
const ADDED_BESIDE_SHADCN = [
  "alert-dialog",
  "drawer",
  "toast",
  "pagination",
  "field",
  "select",
  "slider",
  "toggle-group",
];

/**
 * Most people who copy a component have shadcn's already. Adding ours must ask them nothing, leave
 * their files alone and compile beside them. `fresh` is the app that has every item.
 */
async function addBesideShadcn(packages: string, fresh: string): Promise<void> {
  const { app, npm } = smallApp(packages, "beside-shadcn", join(here, "fixture-shadcn"));
  const sources = readdirSync(join(app, "src"), { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path))
    .map((path) => `src/${path.replaceAll("\\", "/")}`);
  const before = new Map(sources.map((path) => [path, readFileSync(join(app, path), "utf8")]));
  const added = servedFiles(ADDED_BESIDE_SHADCN, served, { ...folders, ui: "src/components/ui" });
  expectNone(
    Array.from(added)
      .filter(([path]) => before.has(path))
      .map(([path, { from }]) => `${path}: the CLI would ask to overwrite it. It is from ${from}`),
  );

  // No --yes and no --overwrite.
  await add(app, ADDED_BESIDE_SHADCN.map(addressOf), { env: npm.env });
  expectNone([
    ...installedProblems(added, readFrom(app), { ...folders, ui: "src/components/ui" }),
    ...Array.from(before)
      .filter(([path, text]) => readFrom(app)(path) !== text)
      .map(([path]) => `${path}: was changed`),
  ]);
  await typecheck(app);

  // Someone else takes our Button instead of shadcn's. The calls in button-calls.tsx still compile.
  cpSync(join(fresh, "src/ui/button.tsx"), join(app, "src/components/ui/button.tsx"));
  await typecheck(app);
}

/** Runs all of these, a few at a time, and fails with every problem of every one. */
async function together(steps: readonly (() => Promise<void>)[], atOnce = 4): Promise<void> {
  const failures: unknown[] = [];
  const queue = [...steps];
  const worker = async () => {
    for (let step = queue.shift(); step; step = queue.shift())
      await step().catch((error: unknown) => failures.push(error));
  };
  await Promise.all(Array.from({ length: atOnce }, worker));
  const other = failures.find((failure) => !(failure instanceof Problems));
  if (other) throw other;
  expectNone(failures.flatMap((failure) => (failure as Problems).lines));
}

/** The packages of the fixture and all that our items may bring, also those that only one of them needs. */
function allPackages(): object {
  const app = JSON.parse(readFileSync(join(fixture, "package.json"), "utf8"));
  const { peerDependencies, dependencies } = JSON.parse(read("packages/ui/package.json"));
  return { ...app, dependencies: { ...peerDependencies, ...app.dependencies, ...dependencies } };
}

/** The items called for by name. */
async function checkOnly(names: readonly string[]): Promise<void> {
  const types = new Map(manifest.items.map(({ name, type }) => [name, type]));
  expectNone(
    names
      .filter((name) => !types.has(name))
      .map((name) => `registry.json: has no item called "${name}"`),
  );
  const packages = await sharedPackages(allPackages());
  await checkSchemas(packages);
  const themes = names.filter((name) => types.get(name) === "registry:theme");
  const fonts = names.filter((name) => types.get(name) === "registry:font");
  const rest = names.filter((name) => !themes.includes(name) && !fonts.includes(name));
  await together([
    ...(rest.length > 0 ? [() => tryAlone(rest, packages, true)] : []),
    ...(themes.length > 0 ? [() => tryTheme(themes, packages)] : []),
    ...(fonts.length > 0 ? [() => tryFonts(fonts, packages)] : []),
    ...fonts.map((name) => () => fetchFont(served(name))),
  ]);
}

/** The first item of each source folder, and the first block. */
function oneOfEach(items: readonly ManifestItem[]): string[] {
  const first = new Map<string, string>();
  for (const { name, type, files } of items) {
    const kind = type === "registry:block" ? type : dirname(files[0]?.path ?? "");
    if (!first.has(kind)) first.set(kind, name);
  }
  return [...first.values()];
}

/** Items of ours that nobody publishes: another theme, and a font for each variable, two with weights. */
function madeUp(): { theme: string; fonts: string[] } {
  const theme = served("theme");
  serveToo({
    ...theme,
    name: "check-theme",
    cssVars: {
      ...theme.cssVars,
      light: { ...theme.cssVars?.light, background: "oklch(0.98 0.02 150)", radius: "0.5rem" },
      dark: { ...theme.cssVars?.dark, background: "oklch(0.2 0.02 150)" },
    },
  });
  const common = { subsets: ["latin"], licence: "OFL-1.1", source: "https://example.com" } as const;
  const font = (
    name: string,
    entry: Omit<Parameters<typeof fontForCli>[0], keyof typeof common>,
  ) => {
    const font = fontForCli({ ...common, ...entry });
    const item = { name, type: "registry:font", title: name, description: name, files: [], font };
    const context = { baseUrl: BASE_URL, tokens, pkgDeps: {}, barrel: new Map(), read };
    serveToo(buildItem(item, context));
    return name;
  };
  return {
    theme: "check-theme",
    fonts: [
      font("check-font", {
        family: "Inter",
        fallback: "sans-serif",
        import: "Inter",
        variable: "--font-sans",
        dependency: "@fontsource-variable/inter",
      }),
      font("check-font-weights", {
        family: "IBM Plex Mono",
        fallback: "monospace",
        import: "IBM_Plex_Mono",
        variable: "--font-mono",
        weights: ["400", "700"],
        dependency: "@fontsource/ibm-plex-mono",
      }),
      font("check-font-serif", {
        family: "Lora",
        fallback: "serif",
        import: "Lora",
        variable: "--font-serif",
        dependency: "@fontsource-variable/lora",
      }),
      font("check-font-heading", {
        family: "Bebas Neue",
        fallback: "sans-serif",
        import: "Bebas_Neue",
        variable: "--font-heading",
        weights: ["400"],
        dependency: "@fontsource/bebas-neue",
      }),
    ],
  };
}

/** Every item, and one of each kind in every other way. */
async function checkAll(): Promise<void> {
  const items = manifest.items.filter(
    ({ type }) => type !== "registry:theme" && type !== "registry:font",
  );
  const names = items.map(({ name }) => name);
  // Before they share an app, where one item's tokens would hide what another lacks.
  const plain = readFileSync(join(fixture, "src/index.css"), "utf8");
  expectNone(tokensNotBrought(names, served, plain, ours));
  const invented = madeUp();
  // One item that needs all the others: hundreds of addresses are too many for a command on Windows.
  const everything = "check-everything";
  serveToo({
    ...served("theme"),
    name: everything,
    type: "registry:item",
    registryDependencies: names.map(addressOf),
    cssVars: undefined,
    css: undefined,
  } as unknown as RegistryItem);

  const packages = await sharedPackages(allPackages());
  await checkSchemas(packages);
  const { app, npm } = smallApp(packages, "all");
  const options = { flags: ["--yes", "--overwrite"], env: npm.env };
  await add(app, [addressOf(everything)], options);
  expectInstalled(app, names);
  expectAsked(names, npm.asked());
  // After the items, so that the rules above see the tokens that they bring on their own.
  await add(app, [addressOf("theme")], options);
  expectNone(themeProblems(stylesOf(app), served("theme")));
  const { drawn, left } = writeMain(app, names);
  expectNone(left.map((path) => `${path}: imports what no item brings`));
  say(`${names.length} items together with ${drawn} examples`);

  // The files that no alias has a folder for: the CLI's schema wants a target for each of them.
  const plainFiles = items
    .filter(({ files }) => files.some(({ type }) => type === "registry:file"))
    .map(({ name }) => name);
  await together([
    () => lintInstalled(app),
    () => typecheck(app),
    async () => {
      await buildApp(app);
      expectBuiltCss(app, [".bg-success", ".text-destructive-foreground"]);
    },
    () => addBesideShadcn(packages, app),
    () => tryShortNames([...new Set([...oneOfEach(items), ...plainFiles])], packages),
    () => tryTheme([invented.theme], packages),
    () => tryFonts(invented.fonts, packages),
    ...oneOfEach(items).map((name) => () => tryAlone([name], packages)),
  ]);
  say(`\nregistry check passed (${manifest.items.length} items)`);
}

let server: { close(): Promise<void> } | undefined;
try {
  const only = values.only
    ?.split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  // The addresses in it lead to the server below.
  const args = [join(here, "build.ts"), "--base-url", BASE_URL, "--out", registryOut];
  const build = spawnSync(process.execPath, args, { encoding: "utf8" });
  say(build.stdout);
  if (build.status !== 0) {
    say(build.stderr);
    const [, reason = "failed"] = /^\w*Error: (.+)$/m.exec(build.stderr) ?? [];
    throw new Problems([`scripts/registry/build.ts: ${reason}`]);
  }
  server = await serveDir(registryOut, port);
  await (only ? checkOnly(only) : checkAll());
} catch (error) {
  if (error instanceof Problems) for (const line of error.lines) console.log(line);
  else console.log(`scripts/registry/check.ts: ${error instanceof Error ? error.stack : error}`);
  if (values.keep) say(`\napps kept in ${work}`);
  process.exitCode = 1;
} finally {
  await server?.close();
  // The apps' node_modules are links, which this removes without what they lead to.
  if (!(values.keep && process.exitCode)) {
    rmSync(work, { recursive: true, force: true });
  }
}

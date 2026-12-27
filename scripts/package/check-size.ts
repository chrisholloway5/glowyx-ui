/**
 * Verifies what an app bundles from the built package: Button brings no chart or effect code, each
 * chart and effect comes without the others (but a chart may bring the parts that charts are made
 * of), an icon brings only itself, and an icon, the effects of size-budgets.ts and the pieces that
 * are used together fit their budgets with all that they bring. What a piece's own file weighs is
 * size.ts's work. Exits non-zero with one line per problem, or prints
 * `size ok (<n> charts and effects)`. Run:
 * `node scripts/package/check-size.ts [app]`, where `app` is a folder with glowyx-ui in its
 * node_modules (default: this repo).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build, createLogger, type Rolldown } from "vite";
import { drawnIcons, effects } from "./size-budgets.ts";

/**
 * The most that pieces weigh together in an app that uses them, with every file of ours that they
 * bring. `without` names the files that an app takes only when it asks for what they do.
 */
const together: Readonly<
  Record<string, { names: readonly string[]; budget: number; without: readonly string[] }>
> = {
  "data grid": {
    names: ["useDataTable", "DataGrid"],
    budget: 36_000,
    without: [
      "data-grid-editing",
      "data-grid-editing-fields",
      "data-grid-clipboard",
      "selection-sums",
      "use-grid-history",
      "use-grid-rows",
      "calendar",
      "dialog",
      "menu",
      "select",
    ],
  },
};

const app = process.argv[2] ?? join(import.meta.dirname, "..", "..");
const modules = join(app, "node_modules");
const dist = join(modules, "glowyx-ui", "dist");
const problems: string[] = [];

/** Ends the run as a failure, with one line per problem. */
function fail(): never {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}

// Without this, Vite would go on to the folders above and the working folder, and measure their copy.
if (!existsSync(join(dist, "index.js"))) {
  problems.push(`no built glowyx-ui in ${modules}: install and build it first`);
  fail();
}

/** What a build holds: its minified code, and the path of every file that code came from. */
interface Bundle {
  code: string;
  files: string[];
}

/**
 * A production build, called `label` in problems, whose one module imports `names` from `source`.
 * Gives nothing for a build that fails, whose problems it adds.
 */
async function bundle(
  label: string,
  names: readonly string[],
  source = "glowyx-ui",
): Promise<Bundle | undefined> {
  const entry = "\0entry";
  const list = names.join(", ");
  const result = await build({
    configFile: false,
    root: app,
    logLevel: "warn",
    // A build that fails also throws, and is reported below.
    customLogger: { ...createLogger("warn"), error: () => {} },
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) =>
          id === entry ? `import { ${list} } from "${source}"; export { ${list} };` : undefined,
      },
    ],
    build: {
      write: false,
      minify: true,
      rolldownOptions: {
        input: entry,
        // React is the app's, and many components share the rest, so only our own code is measured.
        external: /^(react|react-dom|@base-ui\/react|cn|lucide-react)(\/|$)/,
        // Nothing imports an app's entry, so Vite drops what one exports. Here, that's everything.
        preserveEntrySignatures: "strict",
        // Every component's file starts with "use client", which means nothing in a browser.
        checks: { moduleLevelDirective: false },
      },
    },
  }).catch((error: Error & { errors?: Error[] }) => {
    // A message's first line says what's wrong. The rest draws the code around it.
    for (const { message } of error.errors ?? [error]) {
      problems.push(`the ${label} build failed: ${message.split("\n")[0]}`);
    }
    return undefined;
  });
  if (!result) return undefined;
  // One output and no watch mode, so one result.
  const { output } = result as Rolldown.RolldownOutput;
  const chunks = output.filter((file) => file.type === "chunk");
  return {
    code: chunks.map((chunk) => chunk.code).join("\n"),
    files: chunks.flatMap((chunk) => chunk.moduleIds),
  };
}

/** The names that index.js takes from each file, by the file's path in dist. */
const exported = new Map<string, string[]>();
for (const [, names = "", path = ""] of readFileSync(join(dist, "index.js"), "utf8").matchAll(
  /export \{([^}]*)\} from "\.\/([^"]+)"/g,
)) {
  const list = names.split(",").map((name) => name.replace(/^.* as /, "").trim());
  exported.set(path, [...(exported.get(path) ?? []), ...list.filter(Boolean)]);
}

/** The charts and effects. A new one is in the barrel, so nobody has to add it here. */
const pieces = [...exported.keys()].filter((path) => /^components\/(charts|effects)\//.test(path));
if (pieces.length === 0) problems.push("index.js exports no chart and no effect");

/** A chart may bring what charts are made of, such as the frame: the files called chart-…. */
const mayBring = (path: string, other: string) =>
  path.startsWith("components/charts/") && other.startsWith("components/charts/chart-");

const nameOf = (path: string) => path.replace(/^.*\/|\.js$/g, "");
const isIn = ({ files }: Bundle, path: string) =>
  files.some((file) => file.replaceAll("\\", "/").endsWith(`/dist/${path}`));

async function checkButton(): Promise<string[]> {
  const button = await bundle("Button", ["Button"]);
  // What breaks this one is in the barrel, and breaks all the others too.
  if (!button) return fail();
  const holds = (code: RegExp) => button.files.some((file) => code.test(file));
  return [
    ...(holds(/\/dist\/(components\/charts\/|lib\/chart-)/) ? ["chart"] : []),
    ...(holds(/\/dist\/components\/effects\//) ? ["effect"] : []),
  ].map((kind) => `the Button build contains ${kind} code`);
}

async function checkPiece(path: string): Promise<string[]> {
  const id = nameOf(path);
  const alone = await bundle(id, exported.get(path) ?? []);
  if (!alone) return [];
  const others = pieces
    .filter((other) => other !== path && !mayBring(path, other) && isIn(alone, other))
    .map(nameOf);
  const found = others.length > 0 ? [`the ${id} build contains ${others.join(", ")}`] : [];
  const budget = path.startsWith("components/effects/") ? effects[id] : undefined;
  const size = gzipSync(alone.code).length;
  if (budget !== undefined && size > budget)
    found.push(`the ${id} build is ${size} B gzipped, over its budget of ${budget} B`);
  return found;
}

async function checkTogether(label: string): Promise<string[]> {
  const { names = [], budget = 0, without = [] } = together[label] ?? {};
  const all = await bundle(label, names);
  if (!all) return [];
  const brought = all.files.map((file) => nameOf(file.replaceAll("\\", "/")));
  const others = without.filter((other) => brought.includes(other));
  const size = gzipSync(all.code).length;
  return [
    ...(others.length > 0 ? [`the ${label} build contains ${others.join(", ")}`] : []),
    ...(size > budget
      ? [`the ${label} build is ${size} B gzipped, over its budget of ${budget} B`]
      : []),
  ];
}

for (const id of Object.keys(effects)) {
  if (!pieces.includes(`components/effects/${id}.js`))
    problems.push(`size-budgets.ts has a budget for ${id}, which is no effect`);
}

problems.push(...(await checkButton()));
// A few builds at a time: there may be hundreds. Their problems keep the order of the pieces.
const results: string[][] = [];
const queue = pieces.entries();
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (const [i, path] of queue) results[i] = await checkPiece(path);
  }),
);
problems.push(...results.flat(), ...(await checkIcon()));
for (const label of Object.keys(together)) problems.push(...(await checkTogether(label)));

/** One icon in one style: its paths, and the few lines that all icons share. */
async function checkIcon(): Promise<string[]> {
  const icon = await bundle("CalendarIcon", ["CalendarIcon"], "glowyx-ui/icons");
  if (!icon) return [];
  // Each icon says its name, and those that share a file with it have to go all the same.
  const others = Array.from(
    icon.code.matchAll(/["'`]([A-Z]\w*Icon)["'`]/g),
    ([, name = ""]) => name,
  )
    .filter((name) => name !== "CalendarIcon")
    .sort();
  if (!icon.code.includes("CalendarIcon")) return ["the CalendarIcon build has no CalendarIcon"];
  // There may be thousands of them, and a few tell enough.
  if (others.length > 0)
    return [`the CalendarIcon build contains ${others.slice(0, 3).join(", ")}`];
  const size = gzipSync(icon.code).length;
  return size > drawnIcons.alone
    ? [`the CalendarIcon build is ${size} B gzipped, over its budget of ${drawnIcons.alone} B`]
    : [];
}

if (problems.length > 0) fail();
console.log(`size ok (${pieces.length} charts and effects)`);

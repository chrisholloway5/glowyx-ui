/**
 * Verifies what an app bundles from the built package: Button brings no chart code, each chart
 * comes without the others, the four together fit their budget, and an icon brings only itself. Exits non-zero with one line per
 * problem, or prints `size ok (charts <n> B gzipped of 15000)`. Run:
 * `node scripts/package/check-size.ts [app]`, where `app` is a folder with glowyx-ui in its
 * node_modules (default: this repo).
 */
import { existsSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";
import { build, createLogger, type Rolldown } from "vite";

/**
 * The most our own code for all four charts may weigh, in gzipped bytes. The packages it imports
 * come on top.
 */
const BUDGET = 15_000;

/** Each chart, and its file in dist/components/charts. */
const charts = {
  BarChart: "bar-chart.js",
  DonutChart: "donut-chart.js",
  LineChart: "line-chart.js",
  Sparkline: "sparkline.js",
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

/** A production build, called `label` in problems, whose one module imports `names` from `source`. */
async function bundle(label: string, names = [label], source = "glowyx-ui"): Promise<Bundle> {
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
    return fail();
  });
  // One output and no watch mode, so one result.
  const { output } = result as Rolldown.RolldownOutput;
  const chunks = output.filter((file) => file.type === "chunk");
  return {
    code: chunks.map((chunk) => chunk.code).join("\n"),
    files: chunks.flatMap((chunk) => chunk.moduleIds),
  };
}

const button = await bundle("Button");
if (button.files.some((file) => /\/dist\/(components\/charts\/|lib\/chart-)/.test(file))) {
  problems.push("the Button build contains chart code");
}

/** Whether a build has code from a file of dist/components/charts. */
const holds = (made: Bundle, chart: string) =>
  made.files.some((file) => file.endsWith(`/dist/components/charts/${chart}`));

for (const [name, own] of Object.entries(charts)) {
  const alone = await bundle(name);
  const others = Object.values(charts).filter((file) => file !== own && holds(alone, file));
  if (others.length > 0) problems.push(`the ${name} build contains ${others.join(", ")}`);
}

const all = await bundle("chart", Object.keys(charts));
// A new chart would go unmeasured, and an empty build would pass every check.
for (const name of readdirSync(join(dist, "components", "charts"))) {
  if (name.endsWith(".js") && !holds(all, name)) {
    problems.push(`the chart build lacks ${name}`);
  }
}
const size = gzipSync(all.code).length;
if (size > BUDGET) problems.push(`the charts are ${size} B gzipped, over the ${BUDGET} B budget`);

// One icon in one style: its paths, and the few lines that all icons share.
const icon = await bundle("CalendarIcon", ["CalendarIcon"], "glowyx-ui/icons");
const others = icon.files
  .filter((file) => /\/dist\/icons\/(?!calendar\.js|index\.js)/.test(file))
  .map((file) => basename(file));
if (others.length > 0) {
  // There may be a thousand of them, and a few tell enough.
  problems.push(`the CalendarIcon build contains ${others.slice(0, 3).join(", ")}`);
}
if (icon.code.includes("CalendarSolidIcon")) {
  problems.push("the CalendarIcon build contains the other styles");
}

if (problems.length > 0) fail();
console.log(`size ok (charts ${size} B gzipped of ${BUDGET})`);

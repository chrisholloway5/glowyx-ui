/**
 * Verifies what an app bundles from the built package: Button brings no chart code, and the four
 * charts fit their budget. Exits non-zero with one line per problem, or prints
 * `size ok (charts <n> B gzipped of 15000)`. Run: `node scripts/package/check-size.ts [app]`, where
 * `app` is a folder with glowyx-ui in its node_modules (default: this repo).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build, type Rolldown } from "vite";

/** What all four charts together may add to an app, in gzipped bytes. */
const BUDGET = 15_000;

/** Each chart's root data-slot: minifying keeps strings, so a build with the slot has the chart. */
const slots = {
  BarChart: "bar-chart",
  DonutChart: "donut-chart",
  LineChart: "line-chart",
  Sparkline: "sparkline",
};

const app = process.argv[2] ?? join(import.meta.dirname, "..", "..");
const modules = join(app, "node_modules");
const problems: string[] = [];

/** Ends the run as a failure, with one line per problem. */
function fail(): never {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}

// Without this, Vite would go on to the folders above and the working folder, and measure their copy.
if (!existsSync(join(modules, "glowyx-ui", "dist", "index.js"))) {
  problems.push(`no built glowyx-ui in ${modules}: install and build it first`);
  fail();
}

/** The minified code of a production build whose one module imports `names` from glowyx-ui. */
async function bundle(names: string[]): Promise<string> {
  const entry = "\0entry";
  const list = names.join(", ");
  const result = await build({
    configFile: false,
    root: app,
    logLevel: "warn",
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) =>
          id === entry ? `import { ${list} } from "glowyx-ui"; export { ${list} };` : undefined,
      },
    ],
    build: {
      write: false,
      minify: true,
      rolldownOptions: {
        input: entry,
        // What the app brings itself, so that only our own code is measured.
        external: /^(react|react-dom|@base-ui\/react|cn|lucide-react)(\/|$)/,
        // Nothing imports an app's entry, so Vite drops what one exports. Here, that's everything.
        preserveEntrySignatures: "strict",
        // Every component's file starts with "use client", which means nothing in a browser.
        checks: { moduleLevelDirective: false },
      },
    },
  });
  // One output and no watch mode, so one result.
  const { output } = result as Rolldown.RolldownOutput;
  return output.flatMap((file) => (file.type === "chunk" ? file.code : [])).join("\n");
}

const button = await bundle(["Button"]);
if (Object.values(slots).some((slot) => button.includes(slot))) {
  problems.push("the Button build contains chart code");
}

const charts = await bundle(Object.keys(slots));
for (const slot of Object.values(slots)) {
  // An empty build would pass both checks.
  if (!charts.includes(slot)) problems.push(`the chart build lacks ${slot}`);
}
const size = gzipSync(charts).length;
if (size > BUDGET) problems.push(`the charts are ${size} B gzipped, over the ${BUDGET} B budget`);

if (problems.length > 0) fail();
console.log(`size ok (charts ${size} B gzipped of ${BUDGET})`);

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

let app: string;

beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), "glowyx-size-"));
});

afterEach(() => {
  rmSync(app, { recursive: true, force: true });
});

const manifest = (sideEffects?: string[]) =>
  JSON.stringify({
    name: "glowyx-ui",
    type: "module",
    sideEffects,
    exports: { ".": "./dist/index.js", "./icons": "./dist/icons/index.js" },
  });

/**
 * A component as the package's build leaves it. It imports what the check leaves out, none of which
 * is installed here, so a build that tried to bundle one would fail. The call to forwardRef could do
 * anything, so an unused component only leaves a build if package.json says its file does nothing else.
 */
const component = (name: string, slot: string, extra = "") => `"use client";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { ArrowUp } from "lucide-react";
import { forwardRef } from "react";
import { createPortal } from "react-dom";
import { jsx } from "react/jsx-runtime";
${extra}
export const ${name} = forwardRef((props, ref) =>
  createPortal(
    useRender({ ref, props: { ...props, "data-slot": "${slot}", className: cn("p-2") } }),
    jsx(ArrowUp, {}),
  ),
);
`;

/** An icon as scripts/icons/build.ts writes it. */
const icon = (
  name: string,
) => `export const ${name}Icon = /* @__PURE__ */ createIcon("${name}Icon", { fill: "M2 2h20v20Z" });
export const ${name}SolidIcon = /* @__PURE__ */ createIcon("${name}SolidIcon", { fill: "M1 1h22v22Z" });
`;

/** A module that two drawings share. */
const icons = (extra = "") => `import { createIcon } from "../lib/create-icon.js";
${extra}
${icon("Calendar")}${icon("Camera")}`;

/** Text that is over the budget even gzipped, as hashes hardly shrink. */
const heavy = Array.from({ length: 600 }, (_, i) =>
  createHash("sha512").update(`${i}`).digest("base64"),
).join("");

const pieces = [
  ["BarChart", "components/charts/bar-chart.js"],
  ["LineChart", "components/charts/line-chart.js"],
  ["Aurora", "components/effects/aurora.js"],
  ["GradientText", "components/effects/gradient-text.js"],
] as const;

/** What nobody looks at one by one: Button, and the two that are weighed together. */
const others = [
  ["Button", "components/ui/button.js"],
  ["DataGrid", "components/ui/data-grid.js"],
  ["useDataTable", "hooks/use-data-table.js"],
] as const;

/** As the compiler leaves it: a comma stays where a type was. */
const index = [...pieces, ...others]
  .map(([name, path]) => `export { ${name}, } from "./${path}";\n`)
  .join("");

/** Puts a small glowyx-ui in the app's node_modules, laid out as the real one, with `changed` files. */
function install(changed: Record<string, string> = {}): void {
  const files = {
    "package.json": manifest(["*.css"]),
    "dist/index.js": index,
    ...Object.fromEntries(
      [...pieces, ...others].map(([name, path]) => [
        `dist/${path}`,
        component(name, name.toLowerCase()),
      ]),
    ),
    "dist/icons/index.js": `export { BellIcon, BellSolidIcon } from "./icons-b.js";
export { CalendarIcon, CalendarSolidIcon, CameraIcon, CameraSolidIcon } from "./icons-ca.js";
`,
    "dist/icons/icons-b.js": `import { createIcon } from "../lib/create-icon.js";\n${icon("Bell")}`,
    "dist/icons/icons-ca.js": icons(),
    "dist/lib/create-icon.js": `import { forwardRef } from "react";
export const createIcon = (name, paths) => forwardRef(() => [name, paths]);
`,
    ...changed,
  };
  for (const [path, text] of Object.entries(files)) {
    const file = join(app, "node_modules", "glowyx-ui", path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}

/** Runs the check on the app from this repo, whose own glowyx-ui it must not measure instead. */
function check() {
  const script = join(import.meta.dirname, "check-size.ts");
  // Node reports on itself in the same place as the check, some of it for what the environment sets.
  const run = spawnSync(process.execPath, ["--no-warnings", script, app], {
    encoding: "utf8",
    env: {},
  });
  return { code: run.status, printed: run.stdout, problems: run.stderr };
}

const ok = (pieces: number) => ({
  code: 0,
  printed: `size ok (${pieces} charts and effects)\n`,
  problems: "",
});
const failed = (...problems: string[]) => ({
  code: 1,
  printed: "",
  problems: problems.map((problem) => `${problem}\n`).join(""),
});

// Each check starts Node and loads Vite.
describe("check-size", { timeout: 120_000 }, () => {
  it("passes a Button of its own and pieces that come alone, and writes nothing", () => {
    install({
      "dist/index.js": index.replace("LineChart,", "Line as LineChart,"),
      "dist/components/charts/line-chart.js": component("Line", "line-chart"),
    });

    expect(check()).toEqual(ok(4));
    expect(readdirSync(app)).toEqual(["node_modules"]);
  });

  it.each([
    ["chart", "LineChart", "charts/line-chart"],
    ["effect", "Aurora", "effects/aurora"],
  ])("fails a Button that brings a %s along", (kind, name, file) => {
    const extra = `import { ${name} } from "../${file}.js";\nglobalThis.probe = ${name};`;
    install({ "dist/components/ui/button.js": component("Button", "button", extra) });

    expect(check()).toEqual(failed(`the Button build contains ${kind} code`));
  });

  it("fails an icon that brings another icon or its own other styles along", () => {
    const extra = 'import { BellIcon } from "./icons-b.js";\nglobalThis.probe = BellIcon;';
    const also = "globalThis.probe2 = [CameraIcon, CalendarSolidIcon];";
    install({ "dist/icons/icons-ca.js": `${icons(extra)}${also}\n` });

    expect(check()).toEqual(
      failed("the CalendarIcon build contains BellIcon, CalendarSolidIcon, CameraIcon"),
    );
  });

  it.each(["components/charts/chart-parts.js", "lib/chart-utils.js"])(
    "fails a Button that brings the charts' shared %s along, which a chart may",
    (path) => {
      const extra = `import { part } from "../../${path}";\nglobalThis.probe = part;`;
      install({
        [`dist/${path}`]: "export const part = () => document.title;",
        "dist/components/charts/line-chart.js": component("LineChart", "line-chart", extra),
        "dist/components/ui/button.js": component("Button", "button", extra),
      });

      expect(check()).toEqual(failed("the Button build contains chart code"));
    },
  );

  it("fails a chart or an effect that brings another one along, a new one too", () => {
    const extra = (name: string, path: string) =>
      `import { ${name} } from "../${path}.js";\nglobalThis.probe = ${name};`;
    install({
      "dist/index.js": `${index}export { AreaChart } from "./components/charts/area-chart.js";\n`,
      "dist/components/charts/area-chart.js": component(
        "AreaChart",
        "area-chart",
        extra("LineChart", "charts/line-chart"),
      ),
      "dist/components/effects/aurora.js": component(
        "Aurora",
        "aurora",
        extra("GradientText", "effects/gradient-text"),
      ),
    });

    expect(check()).toEqual(
      failed("the aurora build contains gradient-text", "the area-chart build contains line-chart"),
    );
  });

  describe("the parts that charts are made of", () => {
    const using = (name: string, path: string) =>
      `import { ${name} } from "../${path}.js";\nglobalThis.probe = ${name};`;
    const withParts = {
      "dist/index.js": `${index}export { ChartFrame } from "./components/charts/chart-frame.js";
export { ChartLegend } from "./components/charts/chart-legend.js";
`,
      "dist/components/charts/chart-frame.js": component(
        "ChartFrame",
        "chart-frame",
        using("ChartLegend", "charts/chart-legend"),
      ),
      "dist/components/charts/chart-legend.js": component("ChartLegend", "chart-legend"),
    };

    it("may stand in a chart, and in one another", () => {
      install({
        ...withParts,
        "dist/components/charts/line-chart.js": component(
          "LineChart",
          "line-chart",
          using("ChartFrame", "charts/chart-frame"),
        ),
      });

      expect(check()).toEqual(ok(6));
    });

    it("may bring no whole chart, and stand in no effect", () => {
      install({
        ...withParts,
        "dist/components/charts/chart-legend.js": component(
          "ChartLegend",
          "chart-legend",
          using("BarChart", "charts/bar-chart"),
        ),
        "dist/components/effects/aurora.js": component(
          "Aurora",
          "aurora",
          using("ChartFrame", "charts/chart-frame"),
        ),
      });

      expect(check()).toEqual(
        failed(
          "the aurora build contains bar-chart, chart-frame, chart-legend",
          "the chart-frame build contains bar-chart",
          "the chart-legend build contains bar-chart",
        ),
      );
    });
  });

  it("fails an app without a built glowyx-ui, and measures no other one", () => {
    expect(check()).toEqual(
      failed(`no built glowyx-ui in ${join(app, "node_modules")}: install and build it first`),
    );
  });

  it("fails a package that no longer says its files have no side effects", () => {
    install({ "package.json": manifest() });

    expect(check()).toEqual(
      failed(
        "the Button build contains chart code",
        "the Button build contains effect code",
        "the bar-chart build contains line-chart, aurora, gradient-text",
        "the line-chart build contains bar-chart, aurora, gradient-text",
        "the aurora build contains bar-chart, line-chart, gradient-text",
        "the gradient-text build contains bar-chart, line-chart, aurora",
      ),
    );
  });

  it("fails an effect over its budget, counting what it brings and what loads later", () => {
    install({
      "dist/components/effects/aurora.js": component(
        "Aurora",
        "aurora",
        'globalThis.probe = () => import("../../lib/later.js");',
      ),
      "dist/lib/later.js": `export const text = "${heavy}";`,
    });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(
        /^the aurora build is \d+ B gzipped, over its budget of \d+ B\n$/,
      ),
    });
  });

  it("fails a data grid over its budget, or with a part that an app has to ask for", () => {
    const extra = `import { text } from "./data-grid-editing.js";\nglobalThis.probe = text;`;
    install({
      "dist/components/ui/data-grid.js": component("DataGrid", "data-grid", extra),
      "dist/components/ui/data-grid-editing.js": `export const text = "${heavy}";`,
    });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(
        /^the data grid build contains data-grid-editing\nthe data grid build is \d+ B gzipped, over its budget of \d+ B\n$/,
      ),
    });
  });

  it("measures code that is minified and gzipped, so a comment costs nothing", () => {
    const extra = `/*! ${heavy} */\nglobalThis.probe = "${"x".repeat(40_000)}";`;
    install({ "dist/components/effects/aurora.js": component("Aurora", "aurora", extra) });

    expect(check()).toEqual(ok(4));
  });

  it("fails a budget for an effect that isn't there, so none is held to a wrong name", () => {
    install({ "dist/index.js": index.replace(/.*aurora.*\n/, "") });

    expect(check()).toEqual(failed("size-budgets.ts has a budget for aurora, which is no effect"));
  });

  it("gives one line for a package that nothing can be built from, and no stack", () => {
    install({ "dist/components/charts/line-chart.js": component("TrendLine", "line-chart") });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(
        /^the Button build failed: .*"LineChart" is not exported by .*\n$/,
      ),
    });
  });

  it("reads no Vite config of the app's", () => {
    install();
    writeFileSync(join(app, "vite.config.js"), 'throw new Error("read");');

    expect(check()).toEqual(ok(4));
  });
});

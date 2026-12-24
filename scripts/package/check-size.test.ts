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

/** An icon's module, as scripts/icons/build.ts writes it. */
const icon = (name: string, extra = "") => `import { createIcon } from "../lib/create-icon.js";
${extra}
export const ${name}Icon = /* @__PURE__ */ createIcon("${name}Icon", { fill: "M2 2h20v20Z" });
export const ${name}SolidIcon = /* @__PURE__ */ createIcon("${name}SolidIcon", { fill: "M1 1h22v22Z" });
`;

/** Text that is over the budget even gzipped, as hashes hardly shrink. */
const heavy = Array.from({ length: 400 }, (_, i) =>
  createHash("sha512").update(`${i}`).digest("base64"),
).join("");

/** Puts a small glowyx-ui in the app's node_modules, laid out as the real one, with `changed` files. */
function install(changed: Record<string, string> = {}): void {
  const files = {
    "package.json": manifest(["*.css"]),
    "dist/index.js": `export { BarChart } from "./components/charts/bar-chart.js";
export { DonutChart } from "./components/charts/donut-chart.js";
export { LineChart } from "./components/charts/line-chart.js";
export { Sparkline } from "./components/charts/sparkline.js";
export { Button } from "./components/ui/button.js";
`,
    "dist/components/charts/bar-chart.js": component("BarChart", "bar-chart"),
    "dist/components/charts/donut-chart.js": component("DonutChart", "donut-chart"),
    "dist/components/charts/line-chart.js": component("LineChart", "line-chart"),
    "dist/components/charts/sparkline.js": component("Sparkline", "sparkline"),
    "dist/components/ui/button.js": component("Button", "button"),
    "dist/icons/index.js": `export { BellIcon, BellSolidIcon } from "./bell.js";
export { CalendarIcon, CalendarSolidIcon } from "./calendar.js";
`,
    "dist/icons/bell.js": icon("Bell"),
    "dist/icons/calendar.js": icon("Calendar"),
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

// Each check starts Node and loads Vite.
describe("check-size", { timeout: 30_000 }, () => {
  it("passes a Button with no chart code and charts within the budget, and writes nothing", () => {
    install();

    expect(check()).toEqual({
      code: 0,
      printed: expect.stringMatching(/^size ok \(charts \d+ B gzipped of 15000\)\n$/),
      problems: "",
    });
    expect(readdirSync(app)).toEqual(["node_modules"]);
  });

  it.each([
    ["BarChart", "bar-chart"],
    ["DonutChart", "donut-chart"],
    ["LineChart", "line-chart"],
    ["Sparkline", "sparkline"],
  ])("fails a Button that brings %s along", (name, file) => {
    const extra = `import { ${name} } from "../charts/${file}.js";\nglobalThis.probe = ${name};`;
    install({ "dist/components/ui/button.js": component("Button", "button", extra) });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the Button build contains chart code\n",
    });
  });

  it("fails an icon that brings another icon or its own other styles along", () => {
    const extra = 'import { BellIcon } from "./bell.js";\nglobalThis.probe = BellIcon;';
    const also = "globalThis.probe2 = CalendarSolidIcon;";
    install({ "dist/icons/calendar.js": `${icon("Calendar", extra)}${also}\n` });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems:
        "the CalendarIcon build contains bell.js\nthe CalendarIcon build contains the other styles\n",
    });
  });

  it.each(["components/charts/chart-parts.js", "lib/chart-utils.js"])(
    "fails a Button that brings the charts' shared %s along",
    (path) => {
      const extra = `import { part } from "../../${path}";\nglobalThis.probe = part;`;
      install({
        [`dist/${path}`]: "export const part = () => document.title;",
        "dist/components/charts/line-chart.js": component("LineChart", "line-chart", extra),
        "dist/components/ui/button.js": component("Button", "button", extra),
      });

      expect(check()).toEqual({
        code: 1,
        printed: "",
        problems: "the Button build contains chart code\n",
      });
    },
  );

  it("fails a chart that brings another one along", () => {
    const extra = 'import { LineChart } from "./line-chart.js";\nglobalThis.probe = LineChart;';
    install({ "dist/components/charts/sparkline.js": component("Sparkline", "sparkline", extra) });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the Sparkline build contains line-chart.js\n",
    });
  });

  it("fails an app without a built glowyx-ui, and measures no other one", () => {
    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: `no built glowyx-ui in ${join(app, "node_modules")}: install and build it first\n`,
    });
  });

  it("fails a package that no longer says its files have no side effects", () => {
    install({ "package.json": manifest() });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: `the Button build contains chart code
the BarChart build contains donut-chart.js, line-chart.js, sparkline.js
the DonutChart build contains bar-chart.js, line-chart.js, sparkline.js
the LineChart build contains bar-chart.js, donut-chart.js, sparkline.js
the Sparkline build contains bar-chart.js, donut-chart.js, line-chart.js
the CalendarIcon build contains bell.js
`,
    });
  });

  it("fails charts over the budget", () => {
    const extra = `globalThis.probe = "${heavy}";`;
    install({
      "dist/components/charts/line-chart.js": component("LineChart", "line-chart", extra),
    });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(/^the charts are \d+ B gzipped, over the 15000 B budget\n$/),
    });
  });

  it("gives a build that fails a line of its own, and no stack", () => {
    install({
      "dist/index.js": `export { Sparkline as TrendLine } from "./components/charts/sparkline.js";
export { BarChart } from "./components/charts/bar-chart.js";
export { DonutChart } from "./components/charts/donut-chart.js";
export { LineChart } from "./components/charts/line-chart.js";
export { Button } from "./components/ui/button.js";
`,
    });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(
        /^the Sparkline build failed: .*"Sparkline" is not exported by ".*dist\/index\.js"\.\n$/,
      ),
    });
  });

  it("measures minified code, so a comment costs nothing", () => {
    install({
      "dist/components/charts/line-chart.js": component(
        "LineChart",
        "line-chart",
        `/*! ${heavy} */`,
      ),
    });

    expect(check()).toMatchObject({ code: 0, problems: "" });
  });

  it("fails a chart that the check doesn't build, so it can't go unmeasured", () => {
    install({ "dist/components/charts/area-chart.js": component("AreaChart", "area-chart") });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the chart build lacks area-chart.js\n",
    });
  });

  it("measures gzipped code", () => {
    const extra = `globalThis.probe = "${"x".repeat(40_000)}";`;
    install({
      "dist/components/charts/line-chart.js": component("LineChart", "line-chart", extra),
    });

    expect(check()).toMatchObject({ code: 0, problems: "" });
  });

  it("counts code that loads later, and gives each problem a line of its own", () => {
    const loads = (path: string) => `globalThis.probe = () => import("${path}");`;
    install({
      "dist/components/ui/button.js": component(
        "Button",
        "button",
        loads("../charts/line-chart.js"),
      ),
      "dist/components/charts/line-chart.js": component(
        "LineChart",
        "line-chart",
        loads("../../lib/later.js"),
      ),
      "dist/lib/later.js": `export const text = "${heavy}";`,
    });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(
        /^the Button build contains chart code\nthe charts are \d+ B gzipped, over the 15000 B budget\n$/,
      ),
    });
  });

  it("reads no Vite config of the app's", () => {
    install();
    writeFileSync(join(app, "vite.config.js"), 'throw new Error("read");');

    expect(check()).toMatchObject({ code: 0, problems: "" });
  });
});

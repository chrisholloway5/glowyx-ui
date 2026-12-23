import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
    exports: { ".": "./dist/index.js" },
  });

/**
 * A component as the package's build leaves it. It imports what an app brings itself, none of which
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

/** Text that is over the budget even gzipped, as hashes hardly shrink. */
const heavy = Array.from({ length: 400 }, (_, i) =>
  createHash("sha512").update(`${i}`).digest("base64"),
).join("");

/** Puts a small glowyx-ui in the app's node_modules, with `changed` in place of its own files. */
function install(changed: Record<string, string> = {}): void {
  const files = {
    "package.json": manifest(["*.css"]),
    "dist/index.js": `export { BarChart } from "./bar-chart.js";
export { DonutChart } from "./donut-chart.js";
export { LineChart } from "./line-chart.js";
export { Sparkline } from "./sparkline.js";
export { Button } from "./button.js";
`,
    "dist/bar-chart.js": component("BarChart", "bar-chart"),
    "dist/donut-chart.js": component("DonutChart", "donut-chart"),
    "dist/line-chart.js": component("LineChart", "line-chart"),
    "dist/sparkline.js": component("Sparkline", "sparkline"),
    "dist/button.js": component("Button", "button"),
    ...changed,
  };
  const dir = join(app, "node_modules", "glowyx-ui");
  mkdirSync(join(dir, "dist"), { recursive: true });
  for (const [path, text] of Object.entries(files)) writeFileSync(join(dir, path), text);
}

/** Runs the check on the app, from the app: run from this repo, it could find this repo's package. */
function check() {
  const script = join(import.meta.dirname, "check-size.ts");
  // Node reports on itself in the same place as the check, some of it for what the environment sets.
  const run = spawnSync(process.execPath, ["--no-warnings", script, app], {
    cwd: app,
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
    ["LineChart", "line-chart"],
    ["Sparkline", "sparkline"],
  ])("fails a Button that brings %s along", (name, file) => {
    const extra = `import { ${name} } from "./${file}.js";\nglobalThis.probe = ${name};`;
    install({ "dist/button.js": component("Button", "button", extra) });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the Button build contains chart code\n",
    });
  });

  it("fails a package that no longer says its files have no side effects", () => {
    install({ "package.json": manifest() });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the Button build contains chart code\n",
    });
  });

  it("fails charts over the budget", () => {
    const extra = `globalThis.probe = "${heavy}";`;
    install({ "dist/line-chart.js": component("LineChart", "line-chart", extra) });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: expect.stringMatching(/^the charts are \d+ B gzipped, over the 15000 B budget\n$/),
    });
  });

  it("measures minified code, so a comment costs nothing", () => {
    install({ "dist/line-chart.js": component("LineChart", "line-chart", `/*! ${heavy} */`) });

    expect(check()).toMatchObject({ code: 0, problems: "" });
  });

  it("fails a chart build without one of the charts, so an empty build can't pass", () => {
    install({ "dist/donut-chart.js": component("DonutChart", "ring") });

    expect(check()).toEqual({
      code: 1,
      printed: "",
      problems: "the chart build lacks donut-chart\n",
    });
  });
});

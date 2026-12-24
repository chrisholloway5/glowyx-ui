import { describe, expect, it } from "vitest";
import { serverSafeProblems } from "./server-safe.ts";

const usePart = 'import { useRender } from "@base-ui/react/use-render";\nuseRender({});\n';
const kbd = 'import { usePart } from "../../hooks/use-part.js";\nusePart("kbd");\n';
const menu = '"use client";\nimport { useState } from "react";\nuseState(false);\n';

/** The problems of a build with these files, of which Kbd and use-part are listed as server-safe. */
function problems(files: Record<string, string> = {}): string[] {
  const built = {
    "dist/hooks/use-part.js": usePart,
    "dist/components/ui/kbd.js": kbd,
    "dist/components/ui/menu.js": menu,
    "dist/lib/labels.js": "export const labels = [];\n",
    ...files,
  };
  return serverSafeProblems(new Map(Object.entries(built)), [
    "dist/components/ui/kbd.js",
    "dist/hooks/use-part.js",
  ]);
}

describe("serverSafeProblems", () => {
  it("passes listed files that only merge props, and others that start with the directive", () => {
    expect(problems()).toEqual([]);
  });

  it("fails a listed file that gains a hook", () => {
    expect(problems({ "dist/components/ui/kbd.js": `${kbd}const id = useRef();\n` })).toEqual([
      'dist/components/ui/kbd.js calls useRef(), which needs "use client"',
    ]);
    expect(problems({ "dist/components/ui/kbd.js": `${kbd}React.useState(0);\n` })).toEqual([
      'dist/components/ui/kbd.js calls useState(), which needs "use client"',
    ]);
  });

  it("passes a hook that React has on the server too, and one of ours that needs no more", () => {
    const spinner = 'import { useRing } from "../../hooks/use-ring.js";\nuseId();\nuseRing();\n';
    const withRing = (ring: string) =>
      serverSafeProblems(
        new Map([
          ["dist/components/ui/spinner.js", spinner],
          ["dist/hooks/use-ring.js", `function useRing() { ${ring}(); }\n`],
        ]),
        ["dist/components/ui/spinner.js", "dist/hooks/use-ring.js"],
      );
    expect(withRing("useMemo")).toEqual([]);
    expect(withRing("useState")).toEqual([
      'dist/components/ui/spinner.js imports dist/hooks/use-ring.js, which calls useState() and so needs "use client"',
      'dist/hooks/use-ring.js calls useState(), which needs "use client"',
    ]);
  });

  it("passes a listed file that only draws a client module's components", () => {
    const draws = `import { Menu, MenuItem as Item } from "./menu.js";\n${kbd}`;
    expect(problems({ "dist/components/ui/kbd.js": draws })).toEqual([]);
  });

  it("fails a listed file that makes a context", () => {
    expect(problems({ "dist/components/ui/kbd.js": `${kbd}createContext(null);\n` })).toEqual([
      'dist/components/ui/kbd.js calls createContext(), which needs "use client"',
    ]);
  });

  it("takes no notice of a hook that only a comment names", () => {
    const commented = `/** Like useState(). */\n${kbd}// useEffect() isn't needed\n`;
    expect(problems({ "dist/components/ui/kbd.js": commented })).toEqual([]);
  });

  it("fails a listed file that carries the directive", () => {
    expect(problems({ "dist/components/ui/kbd.js": `"use client";\n${kbd}` })).toEqual([
      'dist/components/ui/kbd.js is listed as server-safe but starts with "use client"',
    ]);
  });

  // A server component can render what a client module exports, but it can't call it.
  it("fails a listed file that imports a client module, or a hook, at any depth", () => {
    expect(
      problems({ "dist/components/ui/kbd.js": `import { menuClasses } from "./menu.js";\n${kbd}` }),
    ).toEqual([
      'dist/components/ui/kbd.js imports dist/components/ui/menu.js, which starts with "use client"',
    ]);
    expect(
      problems({
        "dist/components/ui/kbd.js": `import { labels } from "../../lib/labels.js";\n${kbd}`,
        "dist/lib/labels.js": 'export { size } from "./size.js";\n',
        "dist/lib/size.js": "export const size = createContext(1);\n",
      }),
    ).toEqual([
      'dist/components/ui/kbd.js imports dist/lib/size.js, which calls createContext() and so needs "use client"',
    ]);
  });

  it("fails a component or a hook off the list that has no directive", () => {
    expect(
      problems({
        "dist/components/ui/menu.js": menu.replace('"use client";\n', ""),
        "dist/components/charts/bar-chart.js": "export {};\n",
        "dist/hooks/use-in-view.js": "export {};\n",
      }),
    ).toEqual([
      'dist/components/ui/menu.js does not start with "use client", and is not listed as server-safe',
      'dist/components/charts/bar-chart.js does not start with "use client", and is not listed as server-safe',
      'dist/hooks/use-in-view.js does not start with "use client", and is not listed as server-safe',
    ]);
  });

  it("fails a listed file that isn't there", () => {
    expect(serverSafeProblems(new Map(), ["dist/components/ui/kbd.js"])).toEqual([
      "dist/components/ui/kbd.js is listed as server-safe but was not built",
    ]);
  });
});

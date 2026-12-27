import { build, type Rolldown } from "vite";
import { describe, expect, it } from "vitest";
import { markPure } from "./mark-pure.ts";

const compiled = `import { createContext, forwardRef } from "react";
import { Menu } from "./menu.js";
import { cn } from "./cn.js";
const Current = createContext(null);
const row = cn("flex", "gap-2");
export const Picker = forwardRef(function Picker(props, ref) {
  const inner = forwardRef(Menu);
  return [Current, inner, props, ref];
});
export const Actions = forwardRef(function Actions() {
  return [Menu, row];
});
export const already = /* @__PURE__ */ createContext(1);
export const other = setUp();
`;

describe("marks of a pure call in the compiled files", () => {
  it("stand before what makes a component, a context or a class name at the top of a file, once", () => {
    const marked = markPure(compiled);
    expect(marked.match(/^.*@__PURE__.*$/gm)).toEqual([
      "const Current = /* @__PURE__ */ createContext(null);",
      'const row = /* @__PURE__ */ cn("flex", "gap-2");',
      "export const Picker = /* @__PURE__ */ forwardRef(function Picker(props, ref) {",
      "export const Actions = /* @__PURE__ */ forwardRef(function Actions() {",
      "export const already = /* @__PURE__ */ createContext(1);",
    ]);
    expect(marked.split("\n")).toHaveLength(compiled.split("\n").length);
    expect(markPure(marked)).toBe(marked);
  });

  it("let a bundler leave out the part that nobody uses, with what only that part needs", async () => {
    const bundled = async (code: string) => {
      const files: Record<string, string> = {
        entry: 'export { Picker } from "./picker.js";',
        "./picker.js": code.replace("export const other = setUp();\n", ""),
        "./menu.js": "export const Menu = () => 'the menu';",
        "./cn.js": 'export const cn = (...names) => names.join(" ");',
      };
      const built = await build({
        configFile: false,
        logLevel: "error",
        build: {
          write: false,
          minify: false,
          rolldownOptions: {
            external: ["react"],
            input: "entry",
            preserveEntrySignatures: "strict",
          },
        },
        plugins: [
          {
            name: "files",
            enforce: "pre",
            resolveId: (id) => (id in files ? id : undefined),
            load: (id) => files[id],
          },
        ],
      });
      const { output } = built as Rolldown.RolldownOutput;
      return output[0].code;
    };
    expect(await bundled(compiled)).toContain("Actions");
    const marked = await bundled(markPure(compiled));
    expect(marked).toContain("Picker");
    expect(marked).not.toMatch(/Actions|gap-2/);
  });
});

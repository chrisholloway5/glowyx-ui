import { describe, expect, it } from "vitest";
import { readModule } from "./modules.ts";

describe("readModule", () => {
  it("names every export, and says which are types", () => {
    const { exports, problems } = readModule(
      "menu.tsx",
      `import { type Side, side } from "./side.js";
export { side };
export type { Side };
export { a as b, type C } from "./a.js";
export interface MenuProps { export?: string }
export type Align = "start" | "end";
export const Menu = () => <div>{\`
export const inText = 1;\`}</div>, MenuItem = Menu;
export function useMenu<T>(value: T) { return value; }
// export const inComment = 1;
const own = 1;
`,
    );
    expect(problems).toEqual([]);
    expect(exports.filter(({ type }) => !type).map(({ name }) => name)).toEqual([
      "side",
      "b",
      "Menu",
      "MenuItem",
      "useMenu",
    ]);
    expect(exports.filter(({ type }) => type).map(({ name }) => name)).toEqual([
      "Side",
      "C",
      "MenuProps",
      "Align",
    ]);
  });

  it("names once what several declarations share, as a value when one of them is", () => {
    const { exports } = readModule(
      "a.ts",
      `export function pick(from: string): string;
export function pick(from: number): number;
export function pick(from: unknown) { return from; }
export type Side = (typeof Side)[number];
export const Side = ["start", "end"] as const;
export interface Box { width: number }
export interface Box { height: number }
`,
    );
    expect(exports).toEqual([
      { name: "pick", type: false },
      { name: "Side", type: false },
      { name: "Box", type: true },
    ]);
  });

  it("names every module it takes from, with the names", () => {
    const { imports } = readModule(
      "a.tsx",
      `import "./look.js";
import * as all from "./all.js";
import { type Card, CardTitle as Title } from "glowyx-ui";
export { b } from "./b.js";
const later = () => import("./later.js");
const text = 'import { x } from "./x.js"';
`,
    );
    expect(imports).toEqual([
      { from: "./look.js", names: [] },
      { from: "./all.js", names: [] },
      { from: "glowyx-ui", names: ["Card", "CardTitle"] },
      { from: "./b.js", names: ["b"] },
      { from: "./later.js", names: [] },
    ]);
  });

  it("says what no list can be made from", () => {
    expect(readModule("a.ts", 'export * from "./b.js";').problems).toEqual([
      "exports all of another file: name what it passes on",
    ]);
    expect(readModule("a.ts", "export default 1;").problems).toEqual([
      "has a default export: give it a name",
    ]);
    expect(readModule("a.ts", "export const = 1;").problems).toEqual([
      expect.stringMatching(/^can't be read: ./),
    ]);
  });
});

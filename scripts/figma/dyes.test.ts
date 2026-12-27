import { describe, expect, it } from "vitest";
import { loadItems } from "../items/load.ts";
import { componentGroups, loadGroups } from "../theme/tokens.ts";
import { makeDyes } from "./dyes.ts";

const items = await loadItems();
const [shared, own] = [loadGroups(), componentGroups(items)].map((groups) =>
  groups.flatMap(({ tokens }) => tokens),
);
const tokens = [...(shared ?? []), ...(own ?? [])];
const dyes = makeDyes(tokens, new Set((own ?? []).map(({ name }) => name)));
const [all, second] = dyes.coats;

describe("the dyes of the library's variables", () => {
  it("are another for every colour, so each is known again", () => {
    const names = Object.keys(all.colours);
    expect(names.length).toBeGreaterThan(50);
    for (const { name } of tokens.filter(({ type }) => type === "color"))
      expect(dyes.colour(all.colours[`--${name}`] ?? "")).toEqual({ name, alpha: 1 });
  });

  it("say how much of a colour is there", () => {
    const paint = (all.colours["--primary"] ?? "").replace(")", " / 0.1)");
    expect(dyes.colour(paint)).toEqual({ name: "primary", alpha: 0.1 });
  });

  it("are not found in a colour that nothing dyed", () => {
    expect(dyes.colour("rgb(255 255 255)")).toBeUndefined();
    expect(dyes.colour("rgba(0, 0, 0, 0)")).toBeUndefined();
  });

  it("are another for every length in one of two runs", () => {
    const [a, b] = all.sizes;
    for (const { name } of tokens.filter(({ type }) => type === "size" || type === "radius")) {
      const [first, last] = [a, b].map((run) => Number.parseFloat(run[`--${name}`] ?? ""));
      expect(dyes.size(first ?? 0, last ?? 0)).toBe(name);
    }
  });

  it("know a line that the browser cut to whole pixels", () => {
    const [a, b] = all.sizes.map((run) => Number.parseFloat(run["--glowyx-line-control"] ?? ""));
    if (a === undefined || Number.isNaN(a)) return;
    expect(dyes.size(Math.floor(a), Math.floor(b ?? 0), true)).toBe("glowyx-line-control");
  });

  it("don't take a length that is the same in both runs for a variable", () => {
    expect(dyes.size(36, 36)).toBeUndefined();
  });

  it("leave the components' own variables out of the second coat", () => {
    const names = Object.keys({ ...second.colours, ...second.sizes[0] });
    expect(names).toContain("--primary");
    for (const { name } of own ?? []) expect(names).not.toContain(`--${name}`);
  });
});

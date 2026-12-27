import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { recipes, type Step } from "../../apps/docs/src/content/recipes.ts";
import { REGISTRY_URL } from "../../apps/docs/src/content/site.ts";
import { asked, inserted, localLine, missingStyles } from "./check-guides.ts";

const local = { tarball: "C:/a b/$&.tgz", registry: "http://localhost:4327/r" };

describe("Following the guides", () => {
  it("follows all of them, or those it is asked for", () => {
    expect(asked([])).toEqual({ names: Object.keys(recipes), manager: "npm", keep: false });
    expect(asked(["vite-copy", "--keep", "--manager", "pnpm"])).toEqual({
      names: ["vite-copy"],
      manager: "pnpm",
      keep: true,
    });
    expect(() => asked(["vite-coppy"])).toThrow('No recipe is called "vite-coppy"');
    expect(() => asked(["--manager", "cargo"])).toThrow("npm, pnpm, yarn, bun");
  });

  it("takes this checkout's package and registry, and nothing else of its own", () => {
    expect(localLine("npm install glowyx-ui tailwindcss", local)).toBe(
      'npm install "glowyx-ui@file:C:/a b/$&.tgz" tailwindcss',
    );
    expect(localLine("npm install tailwindcss", local)).toBe("npm install tailwindcss");
    expect(
      localLine(`npx shadcn@latest registry add "@glowyx=${REGISTRY_URL}/{name}.json"`, local),
    ).toBe('npx shadcn@latest registry add "@glowyx=http://localhost:4327/r/{name}.json"');
  });

  it("puts lines where the guide says", () => {
    expect(inserted('{ "a": 1 }', "{", '"b": "$&",')).toBe('{\n"b": "$&",\n "a": 1 }');
    expect(() => inserted("{}", '"compilerOptions": {', "")).toThrow('"compilerOptions": {');
    const steps = Object.values(recipes).flatMap(({ steps }): readonly Step[] => steps);
    expect(steps.filter((step) => "insert" in step)).toHaveLength(2);
  });

  it("notices a build without our classes or the theme", () => {
    const button = ".a{background-color:var(--button-pressed,var(--primary))}";
    expect(missingStyles(`${button} :root{--glow-1: red}`)).toEqual([]);
    expect(missingStyles("body{}")).toEqual(["var(--button-pressed", "--glow-1:"]);
  });

  it("looks for a colour that Button still asks for", () => {
    const source = readFileSync(
      join(import.meta.dirname, "../../packages/ui/src/lib/button-variants.ts"),
      "utf8",
    );
    expect(source).toContain("bg-(--button-pressed,");
  });
});

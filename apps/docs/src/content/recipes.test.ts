import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { throughPostcss } from "../site/drawn-guide.test-util";
import { copied } from "./copied";
import { type RecipeName, readSnippet, recipes, type Step } from "./recipes";

const all = Object.entries(recipes) as [RecipeName, { steps: readonly Step[] }][];
const codeOf = (name: RecipeName, file: string) => {
  const step = (recipes[name].steps as readonly Step[]).find(
    (each) => "write" in each && each.write === file,
  );
  if (!step || !("write" in step)) throw new Error(`${name} doesn't write ${file}`);
  return step.code;
};

describe("The install steps", () => {
  // A script carries them out, without anything that resolves an import for it.
  it("can be read by plain Node", () => {
    const file = pathToFileURL(join(import.meta.dirname, "recipes.ts")).href;
    const code = `import { recipes } from ${JSON.stringify(file)};
console.log(Object.keys(recipes).join(" "));`;
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      encoding: "utf8",
    });
    expect(out.trim()).toBe(Object.keys(recipes).join(" "));
  });

  it("are as many as the site says", () => {
    expect(Object.fromEntries(all.map(([name, { steps }]) => [name, steps.length]))).toEqual({
      "next-package": 4,
      "next-copy": 4,
      "vite-package": 5,
      "vite-plain": 4,
      "vite-copy": 4,
      "vite-existing": 9,
    });
  });

  it("give stylesheets that Tailwind compiles through PostCSS", { timeout: 60_000 }, async () => {
    const sheets = all.flatMap(([, { steps }]) =>
      steps.flatMap((step) =>
        "write" in step && step.code.includes('@import "tailwindcss"') ? [step.code] : [],
      ),
    );
    expect(sheets).toHaveLength(3);
    for (const sheet of sheets) expect(await throughPostcss(sheet)).toContain("@layer theme");
  });

  it("copy the same page that they install", () => {
    for (const code of [codeOf("next-copy", "app/page.tsx"), codeOf("vite-copy", "src/App.tsx")]) {
      expect(code).toBe(copied(readSnippet("hello.tsx")));
      expect(code.match(/from "@\/components\/ui\//g)).toHaveLength(3);
    }
  });

  it("keep the alias for those who copy", () => {
    expect(codeOf("vite-existing", "vite.config.ts")).toMatch(/node:url[\s\S]*resolve/);
    expect(codeOf("vite-package", "vite.config.ts")).not.toMatch(/node:url|resolve/);
  });
});

// @vitest-environment jsdom
import { join } from "node:path";
import { transformWithOxc } from "vite";
import { beforeAll, describe, expect, it } from "vitest";
import { type RecipeName, readSnippet, recipes } from "../content/recipes";
import { readRepo } from "../content/repo";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";

let nextjs: DrawnGuide;
let vite: DrawnGuide;
beforeAll(async () => {
  nextjs = await drawnGuide("nextjs");
  vite = await drawnGuide("vite");
});

/** What a config file exports. */
async function configOf(file: string) {
  const { code } = await transformWithOxc(readSnippet(file), "config.ts");
  return new Function(code.replace("export default", "return"))();
}

const stepsOf = ({ page }: DrawnGuide) =>
  [...page.querySelectorAll("ol h3")].map((title) => title.textContent.replace(/^Step \d+: /, ""));
const titles = (...names: RecipeName[]) =>
  names.flatMap((name) => recipes[name].steps.map(({ title }) => title));

describe("Next.js and Vite", () => {
  it("show each way in, and the picture once", () => {
    expect(stepsOf(nextjs)).toEqual(titles("next-package", "next-copy"));
    expect(stepsOf(vite)).toEqual(
      titles("vite-package", "vite-plain", "vite-copy", "vite-existing"),
    );
    for (const { page } of [nextjs, vite]) {
      expect(page.querySelectorAll("[inert]")).toHaveLength(1);
    }
  });
});

describe("Next.js", () => {
  it("gives webpack a PostCSS config that builds Tailwind", async () => {
    const { plugins } = await configOf("postcss.config.mjs");
    expect(Object.keys(plugins)).toEqual(["@tailwindcss/postcss"]);
  });

  it("names our package, and only that, in the config for webpack", async () => {
    expect(await configOf("next-config.ts")).toEqual({
      experimental: { optimizePackageImports: ["glowyx-ui"] },
    });
  });

  // Somebody who puts one of them in place of the app's own would lose every style without it.
  it.each(["next-layout.tsx", "rtl-layout.tsx", "csp-layout.tsx"])(
    "keeps the app's stylesheet in %s",
    (file) => {
      expect(readSnippet(file)).toContain('\nimport "./globals.css";\n');
    },
  );

  it("calls buttonVariants on the server, where it works", () => {
    expect(readRepo("packages/ui/src/lib/button-variants.ts")).not.toMatch(/^"use client"/m);
    expect(nextjs.snippetWith("next/link")).toContain('buttonVariants({ variant: "outline" })');
  });

  it("says that this site is a static export", () => {
    expect(nextjs.text).toContain("This site is one.");
    expect(readRepo(join("apps", "docs", "next.config.ts"))).toContain('output: "export"');
  });
});

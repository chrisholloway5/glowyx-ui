// @vitest-environment jsdom
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { wcagContrast } from "culori";
import * as glowyx from "glowyx-ui";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";
import { compile } from "tailwindcss";
import { transformWithOxc } from "vite";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { sourceLine } from "../../../content/source-line";
import { readThemeCss } from "../../../content/theme-css";
import { files } from "../../../lists/files";
import GettingStarted from "./page";
import { prebuiltSize } from "./prebuilt-size";
import { shadcnNames } from "./shadcn-names";

const styles = join(import.meta.dirname, "../../../../../../packages/ui/src/styles");

const exported = new Set(Object.keys(glowyx));

let html: string;
let page: Document;
let snippets: string[];

beforeAll(async () => {
  const { prelude } = await prerender(<GettingStarted />);
  html = await new Response(prelude).text();
  page = new DOMParser().parseFromString(html, "text/html");
  snippets = [...page.querySelectorAll("pre")].map((pre) => pre.textContent);
});

/** What a config file of the page exports. */
async function configWith(text: string) {
  const { code } = await transformWithOxc(snippetWith(text), "config.ts");
  return new Function(code.replace("export default", "return"))();
}

/** The one snippet of the page that holds `text`. */
function snippetWith(text: string): string {
  const found = snippets.filter((snippet) => snippet.includes(text));
  expect(found, text).toHaveLength(1);
  return found[0] ?? "";
}

describe("Getting started", () => {
  it("imports only what the package exports", () => {
    const names = snippets.flatMap((snippet) =>
      [...snippet.matchAll(/import \{([^}]*)\} from "glowyx-ui"/g)].flatMap(([, list = ""]) =>
        list
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean),
      ),
    );
    expect(names).toContain("Button");
    expect(names).toContain("DirectionProvider");
    expect(names.filter((name) => !exported.has(name))).toEqual([]);
  });

  it("makes an app's own dark: and rounded-* classes follow the theme, as it says", async () => {
    const file = (id: string) => {
      if (id === "tailwindcss")
        return createRequire(import.meta.url).resolve("tailwindcss/index.css");
      return join(styles, id.replace("glowyx-ui/", ""));
    };
    const { build } = await compile(snippetWith('@import "glowyx-ui/theme.css"'), {
      loadStylesheet: async (id, base) => ({
        path: id,
        base,
        // The variant has to come from the snippet, not from the theme.
        content: readFileSync(file(id), "utf8").replace(/^@custom-variant dark .*$/m, ""),
      }),
    });
    const css = build(["dark:underline", "rounded-lg"]);
    expect(css).toMatch(/\.dark\\:underline:where\(\.dark, \.dark \*\) \{/);
    expect(css).toMatch(/\.rounded-lg \{\s*border-radius: var\(--radius\)/);
  });

  // Tailwind's own parser takes a line break after a variant's name, PostCSS doesn't, and Next.js
  // apps go through PostCSS. The READMEs give the same lines: front-pages.test.ts compares them.
  it("gives stylesheets that Tailwind compiles through PostCSS too", {
    timeout: 60_000,
  }, async () => {
    const plugin = createRequire(import.meta.url).resolve("@tailwindcss/postcss");
    const postcss = createRequire(plugin)("postcss");
    const sheets = snippets.filter((snippet) => snippet.includes('@import "tailwindcss"'));
    expect(sheets).toHaveLength(3);
    // The one for only what an app uses goes into an app that has its dark mode already.
    expect(sheets.filter((sheet) => sheet.includes("@custom-variant dark"))).toHaveLength(2);
    for (const sheet of sheets) {
      // Only their own lines: the package's stylesheets aren't built when this runs.
      const own = sheet.replace(/@(import|source|source not) "[^"]*glowyx-ui[^;]*;/g, "");
      const css = `${own}\n@source inline("dark:underline tw:dark:underline");`;
      const { default: tailwind } = await import("@tailwindcss/postcss");
      const result = await postcss([tailwind({ base: styles, optimize: false })]).process(css, {
        from: join(import.meta.dirname, "app.css"),
      });
      expect(result.css).toContain("@layer theme");
      if (sheet.includes("@custom-variant dark")) {
        expect(result.css).toContain("dark\\:underline:where(.dark, .dark *)");
      }
    }
  });

  // light-way.test.ts compiles the same lines in an app: it gets what the pieces need and no more.
  it("names Button's files, with the rest of the package left out above them", () => {
    const lines = snippetWith("theme-only.css").split("\n");
    expect(lines.filter((line) => line.startsWith("@"))).toEqual([
      '@import "tailwindcss";',
      '@import "glowyx-ui/theme-only.css";',
      '@source not "../node_modules/glowyx-ui";',
      sourceLine(files.button ?? []),
    ]);
  });

  it("says what the prebuilt stylesheet weighs, and nothing before there is one", () => {
    const folder = mkdtempSync(join(tmpdir(), "glowyx-size-"));
    const file = join(folder, "styles.css");
    try {
      expect(prebuiltSize(file)).toBeUndefined();
      // Random bytes don't shrink.
      writeFileSync(file, randomBytes(16_500));
      expect(prebuiltSize(file)).toBe("17 kB");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("names the class that the wireframe mode has in the theme", () => {
    const tokens = readFileSync(join(styles, "tokens.css"), "utf8");
    const [, name = ""] = /<html class="(\w+)"/.exec(snippetWith("wireframe")) ?? [];
    expect(tokens).toMatch(new RegExp(`^(?:\\.${name})+,$`, "m"));
  });

  it("shows a light part of a dark page with classes that the theme has", () => {
    const tokens = readFileSync(join(styles, "tokens.css"), "utf8");
    expect(snippetWith('<aside class="light">')).toContain('<html class="dark">');
    expect(tokens).toMatch(/^ {2}\.dark \.light,$/m);
    // The same selectors as the theme's, or a colour of the app's would stay dark in such a part.
    expect(snippetWith("\n.dark .light {")).toMatch(/^:root,\n\.dark \.light \{/);
  });

  // wireframe.spec.ts holds both in a browser.
  it("says what a layer of our own changes for wireframe mode and for a theme of ours", async () => {
    const theme = { kind: "theme", id: "theme-moss", title: "Moss" };
    vi.resetModules();
    vi.doMock("../../../lists/items", async (original) => {
      const { items } = await original<typeof import("../../../lists/items")>();
      return { items: [theme, ...items] };
    });
    try {
      const { default: WithTheme } = await import("./page");
      const { prelude } = await prerender(<WithTheme />);
      const text = await new Response(prelude).text();
      const section = new DOMParser()
        .parseFromString(text, "text/html")
        .getElementById("prefix-or-v3");
      const said = section?.textContent.replace(/\s+/g, " ");
      expect(said).toContain('@import "glowyx-ui/themes/theme-moss.css" layer(glowyx);');
      expect(said).toContain("grey only if they are in @layer glowyx");
    } finally {
      vi.doUnmock("../../../lists/items");
      vi.resetModules();
    }
    const wireframe = page.getElementById("wireframe-mode")?.closest("section");
    expect(wireframe?.querySelector('a[href="#prefix-or-v3"]')).not.toBeNull();
  });

  it("puts the prebuilt styles below an app's own prefixed classes", async () => {
    const { build } = await compile(snippetWith("prefix(tw)"), {
      loadStylesheet: async (id, base) => ({
        path: id,
        base,
        content:
          id === "glowyx-ui/styles.css"
            ? ".ours { padding: 20px }"
            : readFileSync(createRequire(import.meta.url).resolve("tailwindcss/index.css"), "utf8"),
      }),
    });
    const css = build(["tw:p-2", "tw:dark:underline", "tw:bg-primary"]);
    // Unlayered, ours would take padding and borders off shadcn/ui's parts. The layer is one of our
    // own, so that what an app puts in `components` wins over ours too.
    expect(css).toMatch(/@layer theme, base, glowyx,\s+components, utilities;/);
    expect(css).toMatch(/@layer glowyx \{\s*\.ours \{/);
    expect(css).toMatch(/@layer utilities \{\s*\.tw\\:p-2 \{/);
    // Its own dark: classes follow .dark, as ours do.
    expect(css).toMatch(/\.tw\\:dark\\:underline:where\(\.dark, \.dark \*\) \{/);
    expect(css).not.toContain("prefers-color-scheme");
    // "tw:bg-primary makes no CSS"
    expect(css).not.toContain("bg-primary");
  });

  // Vite's index.html takes the script as HTML, a Next.js layout as JSX. In JSX, the lint of new
  // Next.js apps refuses > " ' and } (react/no-unescaped-entities), and Biome's refuses
  // dangerouslySetInnerHTML. So its strings are in backticks.
  it("gives a dark-mode script that runs as HTML and as JSX, and passes the lint there", async () => {
    /** The code between the two tags, which hold nothing else. */
    const inScript = (html: string) => {
      expect(html.startsWith("<script>") && html.endsWith("</script>")).toBe(true);
      return html.slice("<script>".length, -"</script>".length);
    };
    const snippet = snippetWith("prefers-color-scheme");
    const script = inScript(snippet);
    expect(script).toContain("matchMedia");
    expect(script).not.toMatch(/[<>"'{}]/);

    const { code } = await transformWithOxc(`const element = ${snippet}`, "layout.jsx", {
      jsx: { runtime: "classic" },
    });
    const element: ReactElement = new Function("React", `${code}\nreturn element;`)({
      createElement,
    });
    const rendered = inScript(renderToStaticMarkup(element));

    for (const source of [script, rendered]) {
      const turnsDark = (saved: string | null, systemIsDark: boolean) => {
        const root = document.createElement("html");
        root.className = "font";
        new Function("localStorage", "matchMedia", "document", source)(
          { getItem: (key: string) => (key === "theme" ? saved : null) },
          (query: string) => ({
            matches: query === "(prefers-color-scheme: dark)" && systemIsDark,
          }),
          { documentElement: root },
        );
        expect(root.classList.contains("font")).toBe(true);
        return root.classList.contains("dark");
      };
      expect([turnsDark(null, true), turnsDark(null, false)]).toEqual([true, false]);
      expect([turnsDark("dark", false), turnsDark("light", true)]).toEqual([true, false]);
    }
  });

  it("gives webpack a PostCSS config that builds Tailwind", async () => {
    const { plugins } = await configWith("@tailwindcss/postcss");
    expect(Object.keys(plugins)).toEqual(["@tailwindcss/postcss"]);
    const require = createRequire(import.meta.url);
    const { default: tailwind } = await import("@tailwindcss/postcss");
    const postcss = createRequire(require.resolve("@tailwindcss/postcss"))("postcss");
    const { css } = await postcss([
      tailwind({ base: styles, ...plugins["@tailwindcss/postcss"] }),
    ]).process('@import "tailwindcss"; @source inline("flex");', {
      from: join(import.meta.dirname, "app.css"),
    });
    expect(css).toContain(".flex");
  });

  it("names our package, and only that, in the Next.js config for webpack", async () => {
    expect(await configWith("optimizePackageImports")).toEqual({
      experimental: { optimizePackageImports: ["glowyx-ui"] },
    });
  });

  it("names only variables that the theme sets", () => {
    const tokens = readFileSync(join(styles, "tokens.css"), "utf8");
    const text = page.body.textContent;
    const named = [...text.matchAll(/(?<![\w-])--[a-z][\w-]*/g)].map(([name]) => name);
    expect(named).toContain("--popup-shadow");
    expect(named.filter((name) => !tokens.includes(`${name}: `))).toEqual([]);
  });

  it("says that charts need whole colours, and which to put in place of shadcn/ui's greys", () => {
    const text = page.body.textContent.replace(/\s+/g, " ");
    expect(text).toContain("shadcn/ui's default chart colours are greys");
    expect(text).toContain("Charts need whole colours, such as hsl(12 76% 61%)");
    expect(snippetWith("--chart-5:").match(/--chart-\d:/g)).toHaveLength(10);
  });

  it("gives the example theme a dark value for each colour it sets", () => {
    const names = (css = "") => [...css.matchAll(/(--[\w-]+):/g)].map(([, name]) => name);
    const [light, dark] = snippetWith("--radius: 0.5rem").split(".dark");
    expect(names(dark)).toEqual(names(light).filter((name) => name !== "--radius"));
  });

  // With only --primary changed, the focus ring and the first series of a chart stay cobalt.
  it("carries the example's brand colour to the focus rings and the charts, at 3:1 or more", () => {
    const { light, dark } = readThemeCss(readFileSync(join(styles, "tokens.css"), "utf8"));
    const values = (css = "") =>
      Object.fromEntries([...css.matchAll(/--([\w-]+): ([^;]+);/g)].map(([, k, v]) => [k, v]));
    const theirs = [light, { ...light, ...dark }];
    snippetWith("--radius: 0.5rem")
      .split(".dark")
      .map(values)
      .forEach(({ primary = "", ring, "chart-1": chart }, mode) => {
        expect([ring, chart]).toEqual(["var(--primary)", "var(--primary)"]);
        for (const surface of ["background", "card", "popover"])
          expect(wcagContrast(primary, theirs[mode]?.[surface] ?? "")).toBeGreaterThanOrEqual(3);
      });
  });

  it("names paths that the package has", () => {
    const { exports } = JSON.parse(readFileSync(join(styles, "../../package.json"), "utf8"));
    const paths = [...html.matchAll(/glowyx-ui\/([a-z-]+(?:\.css)?)(?=[<"&])/g)].map(
      ([, path]) => `./${path}`,
    );
    expect(paths).toContain("./button");
    expect(paths.filter((path) => !(path in exports))).toEqual([]);
  });

  it("has Jest transform our package and no other, as npm and as pnpm install it", () => {
    const [, pattern = ""] = snippetWith("transformIgnorePatterns").match(/"(.+)"/) ?? [];
    const left = (path: string) => new RegExp(pattern).test(path);
    const pnpm = (name: string) =>
      `/app/node_modules/.pnpm/${name}@1.0.0/node_modules/${name}/a.js`;
    expect(left("/app/node_modules/glowyx-ui/dist/index.js")).toBe(false);
    expect(left(pnpm("glowyx-ui"))).toBe(false);
    expect(left("/app/node_modules/react/index.js")).toBe(true);
    expect(left(pnpm("react"))).toBe(true);
  });

  // A code block is 356px wide on a 390px phone: 39 characters, less its padding. A URL can't break,
  // and neither can a path.
  it("keeps its code within the width of a phone", () => {
    const lines = snippets.flatMap((snippet) => snippet.split("\n"));
    expect(lines.length).toBeGreaterThan(50);
    expect(
      lines.filter((line) => line.length > 39 && !/https:|node_modules|themes\//.test(line)),
    ).toEqual([]);
  });

  it("links to every section in order, and to nothing that isn't there", () => {
    const links = [...page.querySelectorAll('nav[aria-label="On this page"] a')];
    const headings = [...page.querySelectorAll("h2[id]")];
    expect(headings.length).toBeGreaterThan(0);
    expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
      headings.map((heading) => [`#${heading.id}`, heading.textContent]),
    );
    const targets = [...page.querySelectorAll('a[href^="#"]')].map(
      (link) => link.getAttribute("href")?.slice(1) ?? "",
    );
    expect(targets.filter((id) => !page.getElementById(id))).toEqual([]);
  });

  it("shows the three aliases that components.json needs", () => {
    expect(Object.keys(JSON.parse(snippetWith('"aliases"')).aliases)).toEqual([
      "ui",
      "lib",
      "hooks",
    ]);
  });

  it("gives people from shadcn/ui names that exist here, for names that don't", () => {
    const parts = (codes: string[]) => codes.filter((code) => /^[A-Z][A-Za-z]+$/.test(code));
    expect(parts(shadcnNames.flatMap((row) => row.glowyx)).filter((n) => !exported.has(n))).toEqual(
      [],
    );
    const theirs = parts(shadcnNames.flatMap((row) => row.shadcn));
    expect(theirs.length).toBeGreaterThan(0);
    expect(theirs.filter((name) => name in glowyx)).toEqual([]);
  });
});

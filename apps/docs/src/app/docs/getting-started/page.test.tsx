import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import * as glowyx from "glowyx-ui";
import { prerender } from "react-dom/static";
import { compile } from "tailwindcss";
import { beforeAll, describe, expect, it } from "vitest";
import GettingStarted from "./page";
import { shadcnNames } from "./shadcn-names";

const styles = join(import.meta.dirname, "../../../../../../packages/ui/src/styles");

// What the page names already and another lane of 0.1.0 brings. Delete this list, and the
// places that read it, once the package exports them all.
const landing = ["DirectionProvider", "SelectFieldLabel", "./button"];
const exported = new Set([...Object.keys(glowyx), ...landing]);

let html: string;
let snippets: string[];

beforeAll(async () => {
  const { prelude } = await prerender(<GettingStarted />);
  html = await new Response(prelude).text();
  snippets = [...html.matchAll(/<pre[^>]*>(.*?)<\/pre>/gs)].map(([, code = ""]) =>
    code
      .replace(/<[^>]*>/g, "")
      .replace(/&#x([\da-f]+);/gi, (_, hex: string) =>
        String.fromCodePoint(Number.parseInt(hex, 16)),
      )
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&quot;", '"')
      .replaceAll("&amp;", "&"),
  );
});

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
    const css = build(["tw:p-2"]);
    expect(css).toMatch(/@layer theme, base, components, utilities;/);
    expect(css).toMatch(/@layer components \{\s*\.ours \{/);
    expect(css).toMatch(/@layer utilities \{\s*\.tw\\:p-2 \{/);
  });

  it("names paths that the package has", () => {
    const { exports } = JSON.parse(readFileSync(join(styles, "../../package.json"), "utf8"));
    const paths = [...html.matchAll(/glowyx-ui\/([a-z-]+(?:\.css)?)(?=[<"&])/g)].map(
      ([, path]) => `./${path}`,
    );
    expect(paths).toContain("./button");
    expect(paths.filter((path) => !(path in exports) && !landing.includes(path))).toEqual([]);
  });

  // A code block is 356px wide on a 390px phone: 39 characters, less its padding. A URL can't break.
  it("keeps its code within the width of a phone", () => {
    const lines = snippets.flatMap((snippet) => snippet.split("\n"));
    expect(lines.length).toBeGreaterThan(50);
    expect(lines.filter((line) => line.length > 39 && !line.includes("https://"))).toEqual([]);
  });

  it("links to every section in order, and to nothing that isn't there", () => {
    const text = (inner = "") => inner.replace(/<[^>]*>/g, "");
    const nav = html.match(/<nav aria-label="On this page">(.*?)<\/nav>/s)?.[1] ?? "";
    const links = [...nav.matchAll(/<a href="#([^"]+)"[^>]*>(.*?)<\/a>/gs)];
    const headings = [...html.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/gs)];
    expect(headings.length).toBeGreaterThan(0);
    expect(links.map(([, id, title]) => [id, text(title)])).toEqual(
      headings.map(([, id, title]) => [id, text(title)]),
    );
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id));
    const targets = [...html.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
    expect(targets.filter((id) => !ids.has(id))).toEqual([]);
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
    // SelectLabel is still here until its rename lands.
    expect(theirs.filter((name) => name in glowyx && name !== "SelectLabel")).toEqual([]);
  });
});

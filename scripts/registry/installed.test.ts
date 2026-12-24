import { describe, expect, it } from "vitest";
import {
  fontInstallProblems,
  installedProblems,
  servedFiles,
  themeProblems,
  tokenProblems,
  tokensNotBrought,
} from "./installed.ts";
import type { RegistryItem } from "./lib.ts";

const client = '"use client";\n';
const folders = { ui: "src/ui", hooks: "src/hooks", lib: "src/lib", components: "src/components" };

/** An item as the registry serves it. */
function item(name: string, files: Record<string, string>, needs: string[] = []): RegistryItem {
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name,
    type: "registry:ui",
    title: name,
    description: name,
    dependencies: [],
    registryDependencies: needs.map((need) => `http://127.0.0.1/r/${need}.json`),
    files: Object.entries(files).map(([path, content]) => ({
      path: `registry/glowyx/${path}`,
      type: "registry:ui",
      content,
    })),
  };
}

const a = `${client}import { useB } from "@/registry/glowyx/hooks/use-b";\nimport { c } from "@/registry/glowyx/lib/c";\n`;
const library: Record<string, RegistryItem> = {
  a: item("a", { "ui/a.tsx": a }, ["use-b", "c"]),
  "use-b": item(
    "use-b",
    { "hooks/use-b.ts": `${client}import { c } from "@/registry/glowyx/lib/c";\n` },
    ["c"],
  ),
  c: item("c", { "lib/c.ts": "export const c = 1;\n" }),
};
const serve = (name: string) => {
  const found = library[name];
  if (!found) throw new Error(`no item is called ${name}`);
  return found;
};

describe("servedFiles", () => {
  it("lists the files of an item and of all it needs, with who brings each", () => {
    const files = servedFiles(["a"], serve, folders);
    expect([...files].map(([path, { from }]) => [path, from])).toEqual([
      ["src/ui/a.tsx", "a"],
      ["src/hooks/use-b.ts", "use-b, which a needs"],
      ["src/lib/c.ts", "c, which a needs"],
    ]);
  });

  it("puts a block's files in a folder of the project's components", () => {
    const block = item("sales", {});
    block.files = [
      {
        path: "registry/glowyx/components/sales/sales.tsx",
        type: "registry:component",
        target: "@components/sales/sales.tsx",
        content: "",
      },
    ];
    expect([...servedFiles(["sales"], () => block, folders).keys()]).toEqual([
      "src/components/sales/sales.tsx",
    ]);
  });
});

describe("installedProblems", () => {
  /** The problems of an app that has the three items, with these files changed. */
  function problems(changed: Record<string, string | undefined> = {}): string[] {
    const files = servedFiles(["a"], serve, folders);
    const app = new Map<string, string | undefined>(
      Array.from(files, ([path, { content }]) => [
        path,
        content.replaceAll("@/registry/glowyx/", "@/"),
      ]),
    );
    for (const [path, text] of Object.entries(changed)) app.set(path, text);
    return installedProblems(files, (path) => app.get(path), folders);
  }

  it("passes a component, a hook and a lib file that import each other", () => {
    expect(problems()).toEqual([]);
  });

  it("fails a file that isn't there, and what imports it", () => {
    expect(problems({ "src/ui/a.tsx": undefined })).toEqual(["src/ui/a.tsx: was not installed"]);
    expect(problems({ "src/hooks/use-b.ts": undefined })).toEqual([
      "src/ui/a.tsx: imports @/hooks/use-b, which was not installed",
      "src/hooks/use-b.ts: was not installed",
    ]);
  });

  it("fails an import that the CLI left as the registry wrote it, or lost", () => {
    expect(problems({ "src/ui/a.tsx": a })).toEqual([
      "src/ui/a.tsx: still imports from @/registry/",
      "src/ui/a.tsx: does not import @/hooks/use-b",
      "src/ui/a.tsx: does not import @/lib/c",
    ]);
    expect(problems({ "src/hooks/use-b.ts": client })).toEqual([
      "src/hooks/use-b.ts: does not import @/lib/c",
    ]);
  });

  it("fails a file that still imports the package", () => {
    const text = `${client}import { useB } from "@/hooks/use-b";\nimport { c } from "@/lib/c";\nimport { D } from "glowyx-ui";\n`;
    expect(problems({ "src/ui/a.tsx": text })).toEqual(["src/ui/a.tsx: still imports glowyx-ui"]);
  });

  // It holds only because shadcn 4.24.1 keeps the directive under `rsc: false`. Without it, a copied
  // hook breaks in a server component; with one too many, a server component can't call a lib function.
  it('fails a file that lost its "use client", or gained one', () => {
    const [, ...rest] = a.replaceAll("@/registry/glowyx/", "@/").split("\n");
    expect(problems({ "src/ui/a.tsx": rest.join("\n") })).toEqual([
      'src/ui/a.tsx: must start with "use client"',
    ]);
    expect(problems({ "src/lib/c.ts": `${client}export const c = 1;\n` })).toEqual([
      'src/lib/c.ts: must not start with "use client"',
    ]);
  });
});

describe("tokenProblems", () => {
  const css = (light: string, dark: string, mapped: string) =>
    `:root { --radius: 1rem; ${light} }\n.dark { ${dark} }\n@theme inline { ${mapped} }\n`;
  const alert: RegistryItem = {
    ...item("alert", {}),
    cssVars: { light: { success: "oklch(0.5 0 0)" }, dark: { success: "oklch(0.8 0 0)" } },
  };
  const good = css(
    "--success: green;",
    "--success: lime;",
    "--color-success: var(--success); --color-card: var(--card);",
  );

  it("passes a stylesheet with the tokens an item brings, in both modes and as a colour", () => {
    expect(tokenProblems(good, [alert], new Map([["src/ui/alert.tsx", "bg-success"]]))).toEqual([]);
  });

  it("fails one that lacks them", () => {
    expect(tokenProblems(css("", "", ""), [alert], new Map())).toEqual([
      "src/index.css: lacks --success in :root, which alert brings",
      "src/index.css: lacks --success in .dark, which alert brings",
      "src/index.css: lacks --color-success in @theme inline, which alert brings",
    ]);
  });

  // An item that forgets a token installs without a word, and its class draws nothing.
  it("fails a file that uses a token of ours that nobody brought", () => {
    const sources = new Map([
      ["src/ui/tag.tsx", 'cn("hover:bg-warning/20 text-warning-foreground")'],
      ["src/ui/veil.tsx", '"bg-[var(--overlay,black)]"'],
      ["src/ui/fine.tsx", '"bg-success shadow-warning-ish my-info"'],
    ]);
    expect(
      tokenProblems(good, [], sources, ["success", "warning", "warning-foreground", "overlay"]),
    ).toEqual([
      "src/ui/tag.tsx: uses --warning, which src/index.css doesn't set",
      "src/ui/tag.tsx: uses --warning-foreground, which src/index.css doesn't set",
      "src/ui/veil.tsx: uses --overlay, which src/index.css doesn't set",
    ]);
  });
});

// Together in one app, an item that brings a token hides another that forgot it.
describe("tokensNotBrought", () => {
  const css = ":root { --card: white; }\n.dark { --card: black; }";
  const ours = ["card", "success", "glow-1"];
  const tag = item("tag", { "ui/tag.tsx": '"bg-card border-l-success"' }, ["glow"]);
  const all: Record<string, RegistryItem> = {
    tag: { ...tag, cssVars: { light: { success: "green" }, dark: { success: "lime" } } },
    glow: {
      ...item("glow", { "lib/glow.ts": '"var(--glow-1)"' }),
      cssVars: { light: { "glow-1": "red" }, dark: { "glow-1": "red" } },
    },
    halo: item("halo", { "ui/halo.tsx": '"bg-glow-1"' }, ["glow"]),
    // Uses what tag brings, and doesn't need tag.
    chip: item("chip", { "ui/chip.tsx": '"bg-card border-l-success"' }, ["glow"]),
  };
  const get = (name: string) => all[name] as RegistryItem;

  it("passes items whose tokens the app has, or they and what they need bring", () => {
    expect(tokensNotBrought(["tag", "glow", "halo"], get, css, ours)).toEqual([]);
  });

  it("names the one item that uses a token which only another brings", () => {
    expect(tokensNotBrought(Object.keys(all), get, css, ours)).toEqual([
      "src/ui/chip.tsx: uses --success, which chip doesn't bring",
    ]);
  });
});

describe("themeProblems", () => {
  const theme: RegistryItem = {
    ...item("moss", {}),
    type: "registry:theme",
    cssVars: {
      theme: { "radius-xl": "calc(var(--radius) * 1.25)" },
      light: { card: "white", radius: "1rem" },
      dark: { card: "black" },
    },
    css: {
      "@layer theme": { ":root": { "color-scheme": "light" } },
      ".dark": { "color-scheme": "dark" },
      ".wireframe.wireframe": { "--card": "gray" },
    },
  };
  const css = `:root { --card: white; --radius: 1rem; }
.dark { --card: black; color-scheme: dark; }
@theme inline { --radius-xl: calc(var(--radius) * 1.25); }
@layer theme { :root { color-scheme: light; } }
.wireframe.wireframe { --card: gray; }`;

  it("passes a stylesheet that holds every value of the theme", () => {
    expect(themeProblems(css, theme)).toEqual([]);
  });

  it("names every value that is missing or another's", () => {
    const other = css
      .replace("--radius: 1rem;", "--radius: 0.625rem;")
      .replace("* 1.25", "+ 4px")
      .replace("--card: gray;", "");
    expect(themeProblems(other, theme)).toEqual([
      "src/index.css: --radius is 0.625rem in :root, and moss sets 1rem",
      "src/index.css: --radius-xl is calc(var(--radius) + 4px) in @theme inline, and moss sets calc(var(--radius) * 1.25)",
      "src/index.css: --card is missing in .wireframe.wireframe, and moss sets gray",
    ]);
  });
});

describe("fontInstallProblems", () => {
  const lora: RegistryItem = {
    ...item("lora", {}),
    type: "registry:font",
    font: {
      family: "'Lora', serif",
      provider: "google",
      import: "Lora",
      variable: "--font-serif",
      weight: ["400", "700"],
      dependency: "@fontsource/lora",
      selector: "h1, h2",
    },
    css: { '@import "@fontsource/lora/700.css"': {} },
  };

  const base =
    "@layer base {\n  html {\n    @apply font-sans;\n  }\n  h1, h2 {\n    @apply font-serif;\n  }\n}";
  const good = `@import "@fontsource/lora";\n@import "@fontsource/lora/700.css";\n@theme inline { --font-serif: 'Lora', serif; }\n${base}`;

  it("passes a stylesheet that imports every weight, names the family and gives it to its text", () => {
    expect(fontInstallProblems(good, lora)).toEqual([]);
  });

  // Without a selector the CLI gives a serif or a mono font to html: all of the app's text.
  it("fails one where the font takes the place of the app's own", () => {
    const css = good.replace("font-sans", "font-serif").replace(/h1, h2 \{[^}]*\}/, "");
    expect(fontInstallProblems(css, lora)).toEqual([
      "src/index.css: html has font-serif after lora, not font-sans",
      "src/index.css: h1, h2 doesn't get --font-serif, which lora brings",
    ]);
  });

  it("names what is missing", () => {
    const css = `@import "@fontsource/lora";\n@theme inline { --font-serif: Lora; }\n${base}`;
    expect(fontInstallProblems(css, lora)).toEqual([
      'src/index.css: lacks @import "@fontsource/lora/700.css", which lora brings',
      "src/index.css: --font-serif is Lora, and lora sets 'Lora', serif",
    ]);
  });
});

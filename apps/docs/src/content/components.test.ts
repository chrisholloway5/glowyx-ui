import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { examples } from "../examples/index";
import { items } from "../lists/items";
import { blockDocs } from "./blocks";
import {
  chartColoursCode,
  chartColoursNote,
  componentDocs,
  partsNote,
  renderNote,
} from "./components";
import { nav } from "./nav";

const docsRoot = join(import.meta.dirname, "..", "..");
const registry = JSON.parse(readFileSync(join(docsRoot, "..", "..", "registry.json"), "utf8")) as {
  items: { name: string; type: string }[];
};

describe("componentDocs", () => {
  it("documents every registry item that is a component", () => {
    const components = registry.items
      .filter((item) => item.type === "registry:ui")
      .map((item) => item.name)
      .sort();
    expect(componentDocs.map((doc) => doc.registryName).sort()).toEqual(components);
  });

  it("points every example key at a real file and component", () => {
    for (const doc of componentDocs) {
      expect(doc.examples.length, doc.slug).toBeGreaterThan(0);
      for (const key of doc.examples) {
        expect(key.startsWith(`${doc.slug}-`), key).toBe(true);
        expect(examples[key], key).toBeTypeOf("function");
        expect(existsSync(join(docsRoot, "src", "examples", `${key}.tsx`)), key).toBe(true);
      }
    }
  });

  it("uses every example file on exactly one page", () => {
    const files = readdirSync(join(docsRoot, "src", "examples"))
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => file.slice(0, -".tsx".length))
      .sort();
    expect(items.flatMap((item) => ("examples" in item ? item.examples : [])).sort()).toEqual(
      files,
    );
    expect(Object.keys(examples).sort()).toEqual(files);
  });

  it("lists the examples in alphabetical order", () => {
    const keys = Object.keys(examples);
    expect(keys).toEqual([...keys].sort());
  });

  it("uses unique slugs that match the registry names", () => {
    const slugs = componentDocs.map((doc) => doc.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const doc of componentDocs) expect(doc.slug).toBe(doc.registryName);
  });

  it("imports every component its usage renders", () => {
    for (const doc of componentDocs) {
      const imported = new Set([
        ...doc.imports,
        ...(doc.usageImports ?? []).flatMap((i) => i.names),
      ]);
      const declared = new Set(
        [...doc.usage.matchAll(/(?:function|const)\s+([A-Z]\w*)/g)].map((match) => match[1]),
      );
      const used = [...doc.usage.matchAll(/<([A-Z]\w*)/g)].map((match) => match[1] as string);
      for (const name of used)
        expect(imported.has(name) || declared.has(name), `${doc.slug}: ${name}`).toBe(true);
    }
  });

  it("closes every backtick that marks code in a note", () => {
    for (const doc of componentDocs) {
      for (const { id, text } of doc.notes ?? [])
        expect(text.split("`").length % 2, `${doc.slug}: ${id}`).toBe(1);
    }
  });

  it("gives every page at least one props table", () => {
    for (const doc of componentDocs) {
      expect(doc.props.length, doc.slug).toBeGreaterThan(0);
      for (const table of doc.props)
        expect(Object.keys(table.rows).length, doc.slug).toBeGreaterThan(0);
    }
  });
});

describe("props tables and keyboard tables", () => {
  const page = (slug: string) => componentDocs.find((doc) => doc.slug === slug);

  // flex and gap on these parts do nothing for the children, and in shadcn/ui they do.
  it("says on both pages that a panel's className doesn't lay out its children", () => {
    for (const [slug, part] of [
      ["accordion", "AccordionContent"],
      ["collapsible", "CollapsibleContent"],
    ] as const) {
      const table = page(slug)?.props.find(({ component }) => component === part);
      expect(table?.rows.className?.description, part).toMatch(
        /children sit in an element of ours.*such as flex and gap-\d/,
      );
    }
  });

  it("gives the same keys for a menu item on both menus' pages", () => {
    const chooses = (slug: string) =>
      page(slug)?.keyboard?.find(({ action }) => action === "Chooses the item.")?.keys;
    expect(chooses("menu")).toBe("Enter or Space");
    expect(chooses("context-menu")).toBe(chooses("menu"));
  });
});

describe("effect pages", () => {
  const page = (slug: string) => componentDocs.find((doc) => doc.slug === slug);

  // Without Tailwind, relative isolate overflow-hidden does nothing on an element of the reader's own.
  it("shows Aurora in a parent that holds the light in, with and without Tailwind", () => {
    const aurora = page("aurora");
    expect(aurora?.usage).toContain(
      '<section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>',
    );
    expect(aurora?.notes?.[0]?.text).toContain(
      "`position: relative`, `isolation: isolate` and `overflow: hidden`",
    );
  });

  it("says what Gradient Text does to emoji and to the tails of a whole heading", () => {
    const notes = page("gradient-text")?.notes;
    expect(notes?.map((note) => note.id)).toEqual(["emoji", "whole-headings"]);
    expect(notes?.[0]?.text).toMatch(/flat shapes.*next to it/);
    expect(notes?.[1]?.text).toMatch(/render.*padding at the bottom/);
  });
});

describe("chart pages", () => {
  const charts = componentDocs.filter((doc) => doc.category === "charts");

  it("gives every chart page its layout and chart colours notes", () => {
    expect(charts.length).toBeGreaterThan(0);
    for (const doc of charts) {
      expect(
        doc.notes?.map((note) => note.id),
        doc.slug,
      ).toEqual(["layout", "chart-colours"]);
      expect(doc.notes?.at(-1), doc.slug).toEqual(chartColoursNote);
    }
  });

  it("explains the chart colours in the words the plan gives", () => {
    expect(chartColoursNote).toEqual({
      id: "chart-colours",
      title: "Chart colours",
      text: "Charts draw their series in five colour tokens, `--chart-1` to `--chart-5`. The Glowyx theme sets each one in light and dark mode at a contrast of 3:1 or more against the card, background and popover colours, and adding a chart brings them. If your app already defines shadcn's chart tokens, the CLI keeps yours. shadcn/ui's default chart colours are greys, and some are too faint for charts: put the ones below in their place, or check each of yours at 3:1 against the surface your charts sit on. Charts need whole colours, such as `hsl(12 76% 61%)`, in these variables and in `--muted-foreground`. A theme that came from Tailwind CSS v3 may hold bare numbers, such as `12 76% 61%`, which leave the charts without colours: move `hsl()` from `@theme` into the variables.",
      code: chartColoursCode,
      lang: "css",
    });
  });

  it("gives the theme's own chart colours to paste, light and dark", () => {
    const tokens = readFileSync(
      join(docsRoot, "..", "..", "packages", "ui", "src", "styles", "tokens.css"),
      "utf8",
    );
    const [mode = ""] = tokens.split(":host(.wireframe)");
    const theme = mode.match(/--chart-\d: [^;]+;/g);
    expect(theme).toHaveLength(10);
    expect(chartColoursCode.match(/--chart-\d: [^;]+;/g)).toEqual(theme);
    expect(chartColoursCode).toMatch(
      /^:root \{(\n {2}--chart-.*){5}\n\}\n\n\.dark \{(\n {2}--chart-.*){5}\n\}$/,
    );
  });

  it("describes only parts that the page's chart has", () => {
    const text = (slug: string) => {
      const doc = charts.find((chart) => chart.slug === slug);
      return `${doc?.notes?.[0]?.text} ${doc?.motion}`;
    };
    expect(text("donut-chart")).not.toMatch(/\b(lines|axes|arrow keys|tooltip|bars|columns)\b/i);
    expect(text("line-chart")).not.toMatch(/\b(bars|columns|segments)\b/i);
    expect(text("bar-chart")).not.toMatch(/\b(lines|segments)\b/i);
  });

  it("calls the plot's one tab stop what the accessibility text calls it", () => {
    expect(JSON.stringify(charts)).not.toMatch(/data cursor/i);
  });

  it("gives a centred donut a width, which auto margins take away in a grid or a flex column", () => {
    const text = charts.find((doc) => doc.slug === "donut-chart")?.notes?.[0]?.text;
    expect(text).toContain('`className="mx-auto w-full max-w-sm"`');
    expect(text).toContain('`style={{ width: "100%", maxWidth: "24rem", marginInline: "auto" }}`');
  });

  it("says how to size a sparkline with and without Tailwind", () => {
    const sparkline = charts.find((doc) => doc.slug === "sparkline");
    // styles.css has no w-16, so without Tailwind that class would leave a sparkline no width.
    expect(sparkline?.notes?.[0]?.text).toContain(
      "Pass `className` to change that, such as `h-6 w-16`. Without Tailwind, set `width` and `height` in `style` instead.",
    );
  });

  it("names the figure a chart renders", () => {
    expect(renderNote("figure").text).toBe("Also takes any figure attribute. More on render in");
  });
});

describe("props table notes", () => {
  const useRender = {
    label: "Base UI's useRender",
    href: "https://base-ui.com/react/utils/use-render",
  };

  it("names the element a part renders", () => {
    expect(renderNote("nav")).toEqual({
      text: "Also takes any nav attribute. More on render in",
      ...useRender,
    });
  });

  it("gives a component whose parts render different elements one note for them all", () => {
    expect(partsNote).toEqual({
      text: "Every part also takes render, className and any attribute of its element. More on render in",
      ...useRender,
    });
  });
});

describe("nav", () => {
  it("lists the guides first, each named like its page", () => {
    expect(nav[0]).toEqual({
      title: "Guides",
      items: [
        { title: "Getting started", href: "/docs/getting-started/" },
        { title: "Components", href: "/docs/components/" },
      ],
    });
  });

  it("lists every component page once, named like its page", () => {
    for (const doc of componentDocs) {
      const items = nav.flatMap((group) => group.items);
      expect(items.filter((item) => item.href === `/docs/components/${doc.slug}/`)).toEqual([
        { title: doc.title, href: `/docs/components/${doc.slug}/` },
      ]);
    }
    const hrefs = nav.slice(1).flatMap((group) => group.items.map((item) => item.href));
    expect(hrefs.sort()).toEqual(
      [
        ...componentDocs.map((doc) => `/docs/components/${doc.slug}/`),
        ...blockDocs.map((doc) => `/docs/blocks/${doc.slug}/`),
      ].sort(),
    );
  });

  it("lists each block page after its category's components", () => {
    const charts = nav.find((group) => group.title === "Charts and dashboard");
    expect(charts?.items.map((item) => item.title)).toEqual([
      "Line Chart",
      "Bar Chart",
      "Donut Chart",
      "Sparkline",
      "Analytics dashboard",
    ]);
    expect(charts?.items.at(-1)?.href).toBe("/docs/blocks/analytics-dashboard/");
  });

  it("groups components under the spec's category names, in the spec's order", () => {
    expect(nav.map((group) => group.title)).toEqual([
      "Guides",
      "Forms and inputs",
      "Data display",
      "Overlays and feedback",
      "Navigation and layout",
      "Text effects",
      "Background effects",
      "Charts and dashboard",
    ]);
  });
});

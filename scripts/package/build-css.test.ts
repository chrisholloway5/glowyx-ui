import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "..", "packages", "ui", "src");
const buildCss = readFileSync(join(src, "styles", "build.css"), "utf8");

/** The classes build.css keeps out of styles.css. */
const leftOut = Array.from(
  buildCss.matchAll(/@source not inline\("([^"]+)"\)/g),
  ([, names = ""]) => names.split(/\s+/),
).flat();

/** These are also a prop, a tag, a slot or a variant, which a string may hold alone. */
const names = /^(container|hidden|outline|table(-caption|-cell|-row)?)$/;

/**
 * What stands before one of these names when it is no class: `variant: "`, `variant: current ? "`,
 * `=== "`, `data-slot="`, an input's `type="`, the tag and the slot of `usePart("`, and in types
 * `Pick<Portal.Props, "`, `PartProps<"` and `| "`.
 */
const notClass =
  /(\bvariant:\s*(\w+ \? )?|[=!]==\s*|\b(data-slot|type)=|\busePart\(\s*("\w+",\s*)?|\.Props,\s*|\bPartProps<|(?<!\|)\|\s*)$/;

/** The words in the source's strings that could be classes. */
function words(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  const strings = Array.from(code.matchAll(/"([^"\n]*)"/g))
    .filter(({ index, 1: text = "" }) => !(names.test(text) && notClass.test(code.slice(0, index))))
    .map(([, text = ""]) => text);
  // What stands in a template's ${…} is code, and its strings are in the list above.
  const templates = Array.from(code.matchAll(/`([^`]*)`/g), ([, text = ""]) =>
    text.replace(/\$\{[^}]*\}/g, " "),
  );
  // A word that ends in a comma or a stop makes the whole text a sentence: no class does.
  return [...strings, ...templates]
    .filter((text) => !/[a-z][.,:;!?](\s|$)/.test(text))
    .flatMap((text) => text.split(/\s+/));
}

describe("words", () => {
  it("finds a class that stands alone, wherever it is written", () => {
    for (const source of [
      '<i className="hidden" />',
      'cn("flex", open && "hidden")',
      'cn(open ? "flex" : "hidden")',
      'mergeClassName("hidden", className)',
      'cva("flex", { variants: { open: { false: "hidden" } } })',
      'usePart("div", "card", "hidden", props, ref)',
      `cn(\`flex \${wide} hidden\`)`,
      `<i className={\`flex \${open ? "" : "hidden"}\`} />`,
    ]) {
      expect(words(source), source).toContain("hidden");
    }
  });

  it("leaves out the same word as a prop, a tag, a slot or a variant", () => {
    for (const source of [
      'interface P extends Pick<Base.Portal.Props, "container"> {}',
      'type P = PartProps<"table">;',
      'variant?: "default" | "outline" | undefined;',
      'variant?:\n    | "outline"\n    | "ghost";',
      'buttonVariants({ variant: "outline" })',
      'buttonVariants({ variant: current ? "outline" : "ghost" })',
      'if (variant === "outline") return;',
      'usePart("table", "table", "w-full", props, ref)',
      'usePart("tr", "table-row", "border-b", props, ref)',
      'usePart(\n    "tr",\n    "table-row",\n    "border-b",\n    props,\n  )',
      '<div data-slot="table" />',
      '<input type="hidden" />',
      'console.warn("Take the hidden table off, or put it outside.")',
    ]) {
      expect(
        words(source).filter((word) => names.test(word)),
        source,
      ).toEqual([]);
    }
  });
});

describe("build.css", () => {
  const files = ["components", "lib"].flatMap((dir) =>
    readdirSync(join(src, dir), { recursive: true, encoding: "utf8" })
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .map((name) => join(dir, name)),
  );

  // A class it leaves out does nothing on the prebuilt route, and nothing else would tell.
  it("leaves out no class that a component uses, but the three that it says in rules of its own", () => {
    expect(leftOut).toContain("container");
    const layered = leftOut.filter((name) => name.includes("var(--glowyx-table-cell-color,"));
    expect(layered).toHaveLength(2);
    const lines = leftOut.filter((name) => name.startsWith("[@layer_glowyx-lines]:"));
    expect(lines).toHaveLength(1);
    const used = files.flatMap((file) =>
      words(readFileSync(join(src, file), "utf8"))
        .filter((word) => leftOut.includes(word))
        .map((word) => `${file}: ${word}`),
    );
    // As Table and TimePicker write them, or styles.css would have each of them twice.
    const table = join("components", "ui", "table.tsx");
    const timePicker = join("components", "ui", "time-picker.tsx");
    expect(used.sort()).toEqual(
      [
        ...layered.map((name) => `${table}: ${name}`),
        ...lines.map((name) => `${timePicker}: ${name}`),
      ].sort(),
    );
  });

  // Tailwind declares every name of our theme that it reads in a source, there and in no layer: a page
  // without Tailwind that has a --color-primary of its own would lose it.
  it("keeps the theme's names off the root", () => {
    const theme = readFileSync(join(src, "styles", "theme-only.css"), "utf8");
    const ours = new Set(theme.match(/(?<=^ {2})--[\w-]+(?=:)/gm));
    expect(ours).toContain("--color-primary");
    const read = files.flatMap(
      (file) => readFileSync(join(src, file), "utf8").match(/(?<![\w-])--[\w-]+/g) ?? [],
    );
    const onRoot = [...new Set(read)].filter((name) => ours.has(name) && !leftOut.includes(name));
    // These two have been there since 0.1.0, and a page may read them.
    expect(onRoot.sort()).toEqual(["--color-foreground", "--color-secondary"]);
  });
});

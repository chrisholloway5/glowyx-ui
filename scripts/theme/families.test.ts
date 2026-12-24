/** The variables of type, movement and layers: that they fit together, and that the pieces read them so. */
import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { textStyles, typeScales } from "../../packages/ui/src/lib/type-scale.ts";
import { loadLibrary } from "../items/library.ts";
import { loadGroups } from "./tokens.ts";

const library = await loadLibrary();
const families = ["type", "text-styles", "motion", "layers"];
const defaults = new Map(
  loadGroups()
    .filter(({ id }) => families.includes(id))
    .flatMap(({ tokens }) => tokens.map(({ name, derives = "" }) => [name, derives] as const)),
);

/** Without the blanks, which a class writes as `_`. */
const plain = (value: string) => value.replace(/[\s_]/g, "");

/** What stands behind the comma of each `var(--name, …)`, brackets and all. */
function readsIn(code: string): { name: string; fallback: string }[] {
  return Array.from(code.matchAll(/var\(--([\w-]+),/g), (found) => {
    const from = found.index + found[0].length;
    let end = from;
    for (let open = 1; end < code.length; end += 1) {
      if (code[end] === "(") open += 1;
      if (code[end] === ")") open -= 1;
      if (open === 0) break;
    }
    return { name: found[1] ?? "", fallback: plain(code.slice(from, end)) };
  });
}

/** What the list says with every variable at its default, as when nobody has set one. */
function settled(value: string): string {
  const [read] = readsIn(value);
  if (!read) return plain(value);
  return settled(plain(value).replace(`var(--${read.name},${read.fallback})`, read.fallback));
}

describe("the variables of type, movement and layers", () => {
  it("are never read without their default, for nobody declares them", () => {
    // Without one the whole line falls away: a menu with no z-index, a title in the size around it.
    const bare = library.sources.flatMap((path) =>
      Array.from(library.read(path).matchAll(/var\(\s*--([\w-]+)\s*\)/g), ([, name = ""]) => name)
        .filter((name) => defaults.has(name))
        .map((name) => `${path}: --${name}`),
    );
    expect(bare).toEqual([]);
  });

  it("have the same default in every piece that reads one", () => {
    // A title that nobody gave a weight has its own style's, and a hero a heavier one.
    // Page Look reads the heading font only where it has set --font-heading itself.
    const perPlace = new Set(["glowyx-heading-weight", "glowyx-font-heading"]);
    const wrong = library.sources.flatMap((path) =>
      readsIn(library.read(path))
        .filter(({ name }) => defaults.has(name) && !perPlace.has(name))
        .filter(({ name, fallback }) => fallback !== plain(defaults.get(name) ?? ""))
        .map(
          ({ name, fallback }) => `${path}: --${name} is ${defaults.get(name)}, not ${fallback}`,
        ),
    );
    expect(wrong).toEqual([]);
  });

  it("say of each text style what the standard scale says", () => {
    for (const style of textStyles) {
      const { size, line, spacing, weight } = typeScales.standard[style];
      const listed = ["size", "line", "spacing", "weight"].map((part) =>
        settled(defaults.get(`glowyx-text-${style}-${part}`) ?? ""),
      );
      expect(listed, style).toEqual([plain(size), `${line}`, spacing, `${weight}`]);
    }
  });

  it("write each time with its unit, also 0, or a closed popup would stay for ever", () => {
    for (const [name, value] of defaults) {
      if (/-(?:time-\w+|stagger)$/.test(name)) expect(value, name).toMatch(/^\d+ms$/);
    }
  });

  it("begin each spring at 0 and end it at 1", () => {
    const springs = ["soft", "firm", "bouncy"].map((name) =>
      (defaults.get(`glowyx-ease-spring-${name}`) ?? "").slice("linear(".length, -1).split(", "),
    );
    for (const stops of springs) expect([stops[0], stops.at(-1)]).toEqual(["0", "1"]);
    const furthest = springs.map((stops) => Math.max(...stops.map(Number)));
    expect(furthest).toEqual([...furthest].sort((a, b) => a - b));
    expect(furthest[0]).toBeLessThan(1.02);
  });

  it("put the layers in one order, a dialog level with the menu that opens from it", () => {
    const layers = [...defaults].filter(([name]) => name.startsWith("glowyx-layer-"));
    const heights = layers.map(([, value]) => Number(value));
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(defaults.get("glowyx-layer-popup")).toBe(defaults.get("glowyx-layer-dialog"));
  });

  it("stand in classes that a caller's own class replaces", () => {
    const classes = [
      ["z-[var(--glowyx-layer-popup,50)]", "z-10"],
      ["duration-[calc(var(--glowyx-time-popup,150ms)*var(--glowyx-motion,1))]", "duration-0"],
      ["ease-[var(--glowyx-ease-enter,cubic-bezier(0,0,0.2,1))]", "ease-linear"],
      [
        "text-[length:calc(var(--glowyx-size-md,0.875rem)*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))]",
        "text-lg",
      ],
      ["leading-[var(--glowyx-leading-md,calc(1.25/0.875))]", "leading-6"],
      ["font-[family-name:var(--glowyx-font-heading,var(--font-heading,inherit))]", "font-mono"],
      ["font-[number:var(--glowyx-heading-weight,600)]", "font-bold"],
    ];
    for (const [ours = "", theirs = ""] of classes) expect(cn(ours, theirs)).toBe(theirs);
    const size = classes[3]?.[0] ?? "";
    expect(cn(size, "text-red-600")).toBe(`${size} text-red-600`);
  });
});

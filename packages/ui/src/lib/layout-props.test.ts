import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";
import { type LayoutItemOwnProps, layoutItemStyle, layoutStyle } from "./layout-props.js";

const vars = (style: object) => style as Record<string, string>;
const at = (props: LayoutItemOwnProps) => vars(layoutItemStyle(props).style);

describe("space", () => {
  it("counts quarter rems, by the app's own scale if it has one", () => {
    const { className, style } = layoutStyle({ gap: 4 });
    expect(className).toContain("gap-(--glowyx-gap)");
    expect(vars(style)).toEqual({ "--glowyx-gap": "calc(var(--spacing, 0.25rem) * 4)" });
  });

  it("takes a string as it is, and gives a bare 0 its unit for calc()", () => {
    expect(vars(layoutStyle({ gap: "clamp(1rem, 4vw, 2rem)" }).style)["--glowyx-gap"]).toBe(
      "clamp(1rem, 4vw, 2rem)",
    );
    for (const none of [0, "0", " 0 "]) {
      expect(vars(layoutStyle({ gap: none }).style)["--glowyx-gap"]).toBe("0px");
    }
  });

  it("reads a number in a string as a number: as a length it would be none, and the gap gone", () => {
    for (const four of ["4", " 4 "]) {
      expect(layoutStyle({ gap: four }).style).toEqual(layoutStyle({ gap: 4 }).style);
    }
    expect(layoutStyle({ gap: "-4" }).style).toEqual({});
  });

  it("drops what is no length, and what would end the declaration in a server's HTML", () => {
    for (const wrong of [-1, Number.NaN, Number.POSITIVE_INFINITY, "", "  ", "0;color:red"]) {
      const { className, style } = layoutStyle({ gap: wrong, padding: { md: wrong } });
      expect(style, String(wrong)).toEqual({});
      expect(className).not.toMatch(/gap-|p-|md:/);
    }
    // Data from an API has null where a type has undefined.
    const empty = { gap: null, padding: { base: null } } as unknown as { gap?: number };
    expect(layoutStyle(empty).style).toEqual({});
  });
});

describe("values by width", () => {
  it("fall back to the next smaller width given", () => {
    const { style } = layoutStyle({ gap: { base: "1px", md: "2px", xl: "3px" } });
    expect(vars(style)).toEqual({
      "--glowyx-gap-md": "var(--glowyx-at-md) 2px",
      "--glowyx-gap-xl": "var(--glowyx-at-xl) 3px",
      "--glowyx-gap": "var(--glowyx-gap-xl, var(--glowyx-gap-md, 1px))",
    });
  });

  it("add classes for the widths given and for no other", () => {
    const { className } = layoutStyle({ gap: { base: 2, md: 4 }, padding: { md: 6 } });
    expect(className.match(/at-(sm|md|lg|xl):var/g)).toEqual(["at-md:var"]);
    expect(layoutStyle({ gap: 2 }).className).not.toContain("--glowyx-at-");
  });

  it("begin with the default where the smallest width has no value", () => {
    const { style } = layoutStyle({ gap: { md: "2px" }, rowGap: { lg: "1px" } }, { gap: "9px" });
    expect(vars(style)["--glowyx-gap"]).toBe("var(--glowyx-gap-md, 9px)");
    expect(vars(style)["--glowyx-row-gap"]).toBe("var(--glowyx-row-gap-lg, var(--glowyx-gap))");
  });

  it("go by the screen or by a container, never by both, at the same widths", () => {
    const gap = { sm: 1, md: 2, lg: 3, xl: 4 };
    const screen = layoutStyle({ gap }).className;
    const container = layoutStyle({ gap, respondTo: "container" }).className;
    expect(screen).not.toContain("@");
    expect(container).not.toMatch(/(^|\s)(sm|md|lg|xl):/);
    expect(container.match(/@min-\[\d+rem\]/g)).toEqual([
      "@min-[40rem]",
      "@min-[48rem]",
      "@min-[64rem]",
      "@min-[80rem]",
    ]);
  });
});

describe("padding", () => {
  it("has a side of its own that starts from the padding of all", () => {
    const { style } = layoutStyle({ padding: "4px", paddingX: { md: "8px" } });
    expect(vars(style)["--glowyx-padding-x"]).toBe(
      "var(--glowyx-padding-x-md, var(--glowyx-padding))",
    );
  });
});

describe("layoutItemStyle", () => {
  it("hands back the props that aren't about layout, and nothing for a plain child", () => {
    const { className, style, rest } = layoutItemStyle({ width: undefined, id: "a", title: "b" });
    expect(rest).toEqual({ id: "a", title: "b" });
    expect(className).toBe("");
    expect(style).toEqual({});
  });

  it("lets what fills shrink below its content, down to the least that is set", () => {
    expect(layoutItemStyle({ width: "fill" }).className).toContain("min-w-0");
    const { className, style } = layoutItemStyle({ width: "fill", minWidth: { md: "9rem" } });
    expect(className).not.toMatch(/min-w-0/);
    expect(vars(style)["--glowyx-min-width"]).toBe("var(--glowyx-min-width-md, 0px)");
    expect(layoutItemStyle({ width: "hug" }).className).not.toContain("min-w");
  });

  it("reads the direction of its parent, and never that of a part further out", () => {
    const style = at({ width: "fill" });
    expect(style["--glowyx-x"]).toBe("var(--glowyx-in-row) 1");
    expect(style["--glowyx-flex"]).toBe("calc(1 * var(--glowyx-x, 0)) 1 auto");
  });

  it("keeps a fixed size from shrinking, but not a share", () => {
    expect(at({ width: 20 })["--glowyx-flex"]).toBe("calc(1 * 0) var(--glowyx-y, 0) auto");
    expect(at({ width: 20, height: 20 })["--glowyx-flex"]).toBe("calc(1 * 0) 0 auto");
    for (const loose of ["50%", "auto", "fit-content"]) {
      expect(at({ width: loose })["--glowyx-flex"], loose).toBeUndefined();
    }
  });

  it("takes its share, and 1 for a share that is no number", () => {
    expect(at({ width: "fill", grow: 2 })["--glowyx-flex"]).toMatch(/^calc\(2 /);
    for (const wrong of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(at({ width: "fill", grow: wrong })["--glowyx-flex"]).toMatch(/^calc\(1 /);
    }
  });

  it("works out a value made of two props at each width where one of them changes", () => {
    const style = at({ width: { base: "fill", lg: 20 }, height: { md: "fill" } });
    expect(style["--glowyx-flex-md"]).toBe("var(--glowyx-at-md) calc(1 * 1) 1 auto");
    expect(style["--glowyx-flex-lg"]).toBe(
      "var(--glowyx-at-lg) calc(1 * var(--glowyx-y, 0)) var(--glowyx-y, 0) auto",
    );
  });

  it("spans no more columns than the Grid has", () => {
    expect(at({ columnSpan: 4 })["--glowyx-grid-column"]).toBe(
      "auto / span min(4, var(--glowyx-columns, 4))",
    );
    // From the second column on there is one column less.
    expect(at({ columnSpan: 4, columnStart: 2 })["--glowyx-grid-column"]).toBe(
      "2 / span min(4, var(--glowyx-columns, 5) - 1)",
    );
    expect(at({ columnSpan: "full", columnStart: 2 })["--glowyx-grid-column"]).toBe("1 / -1");
    expect(at({ columnStart: 2 })["--glowyx-grid-column"]).toBe("2");
    expect(at({ columnSpan: 1.5, rowSpan: 0, columnStart: -1 })).toEqual({});
  });

  it("marks a placed child for its parent, and lets the inset go below zero", () => {
    const { className, style, rest } = layoutItemStyle({ place: "top-end", inset: -1 });
    expect(rest).toEqual({ "data-placed": "" });
    expect(className).toContain("absolute");
    expect(vars(style)["--glowyx-inset"]).toBe("calc(var(--spacing, 0.25rem) * -1)");
    expect(at({ place: "top" })["--glowyx-inset"]).toBe("0px");
  });
});

describe("the classes", () => {
  it("are all whole Tailwind classes", async () => {
    const all = ["layout-props.ts", "../components/ui/stack.tsx"].flatMap((file) =>
      // Every string that writes or reads one of our variables, but for the values.
      Array.from(
        readFileSync(join(import.meta.dirname, file), "utf8").matchAll(/^.*"(.+)",?;?\)?$/gm),
        ([, text = ""]) => text,
      )
        .filter((text) => /\[--glowyx|\(--glowyx|\[:where/.test(text) && !/^var|^calc/.test(text))
        .flatMap((text) => text.split(" ")),
    );
    expect(all.length).toBeGreaterThan(60);
    const { build } = await compile(
      '@import "tailwindcss/theme.css"; @import "tailwindcss/utilities.css" source(none); @import "../styles/theme.css";',
      { base: import.meta.dirname, onDependency() {} },
    );
    const written = (name: string) => name.replace(/[^\w-]/g, (mark) => `\\${mark}`);
    const css = build(all);
    expect(all.filter((name) => !css.includes(written(name)))).toEqual([]);
  });
});

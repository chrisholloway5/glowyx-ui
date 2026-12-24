import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { contrastRatio, convertColor, parseColor, type RgbColor } from "../../lib/color-math.js";
import { seedOf } from "../../lib/seeded-random.js";
import { SeededArt, type SeededArtOwnProps } from "./seeded-art.js";

const variants = [
  "quilt",
  "facets",
  "bands",
  "rings",
  "maze",
  "hills",
  "confetti",
  "blobs",
] as const;

const markup = (props: SeededArtOwnProps) => renderToStaticMarkup(<SeededArt {...props} />);
/** The shapes with their colours' numbers: what a seed promises. */
const drawing = (props: SeededArtOwnProps) => (markup(props).match(/<path[^>]*>/g) ?? []).join("");
const palette = (props: SeededArtOwnProps) =>
  [...(/style="([^"]*)"/.exec(markup(props))?.[1] ?? "").matchAll(/seeded-art-\d:([^;]+)/g)].map(
    ([, one]) => one as string,
  );
const root = () => document.querySelector("[data-glowyx-seeded-art]") as SVGSVGElement;

const titles = Array.from({ length: 100 }, (_, i) => `Chapter ${i + 1}`);

describe("SeededArt", () => {
  // People's covers hang on these numbers. If one changes, the drawing has changed: give the new one a
  // variant of its own instead of a new number here.
  it.each([
    ["quilt", 1_642_216_553, 2_982_181_413],
    ["facets", 3_353_639_127, 1_906_283_599],
    ["bands", 330_571_447, 1_926_017_220],
    ["rings", 2_748_044_473, 2_106_448_945],
    ["maze", 1_940_297_060, 286_623_750],
    ["hills", 3_984_784_826, 372_269_830],
    ["confetti", 372_717_655, 2_631_063_637],
    ["blobs", 1_909_654_236, 3_870_691_155],
  ] as const)("draws %s as it always has", (variant, high, low) => {
    const of = (detail: "high" | "low") =>
      seedOf(
        ["Harbour walk", ""]
          .flatMap((seed) => [
            ...(["wide", "square", "tall"] as const).map((ratio) =>
              drawing({ seed, variant, detail, ratio }),
            ),
            ...(["chart", "primary"] as const).map((tone) => palette({ seed, tone })),
          ])
          .join()
          // A theme's own colours may change.
          .replace(/, oklch\([^)]*\)/g, ""),
      );
    expect([of("high"), of("low")]).toEqual([high, low]);
  });

  it.each(variants)("keeps %s small, whatever the seed", (variant) => {
    for (const seed of titles.slice(0, 20)) {
      expect(markup({ seed, variant }).length).toBeLessThan(4096);
      expect(drawing({ seed, variant })).not.toMatch(/NaN|undefined|e-\d/);
    }
  });

  it.each(variants)("gives titles that differ in one sign another %s", (variant) => {
    expect(new Set(titles.map((seed) => drawing({ seed, variant }))).size).toBe(100);
  });

  it("spreads its colours over the titles", () => {
    expect(new Set(titles.map((seed) => palette({ seed }).join())).size).toBeGreaterThan(15);
  });

  it.each<Omit<SeededArtOwnProps, "seed">>([
    { tone: "glow" },
    { tone: "chart" },
    { tone: "primary" },
    { tone: "neutral" },
    { colors: ["teal"] },
    { colors: ["teal", "teal"] },
    { colors: ["teal", "orange"] },
    { colors: ["teal", "orange", "navy", "pink", "gold", "tan"] },
  ])("never has one colour twice: %j", (props) => {
    for (const seed of titles.slice(0, 30)) {
      const five = palette({ seed, ...props });
      expect(five).toHaveLength(5);
      expect(new Set(five).size, seed).toBe(5);
    }
  });

  it("never sets two squares of one colour side by side", () => {
    for (const seed of titles.slice(0, 10)) {
      const squares = new Map<string, string>();
      for (const [, color, d] of drawing({ seed }).matchAll(/art-(\d)\)[^>]*? d="([^"]*)"/g)) {
        for (const [, x, y] of (d as string).matchAll(/M(\d+) (\d+)h40v40h-40z/g))
          squares.set(`${x} ${y}`, color as string);
      }
      expect(squares.size).toBe(28);
      for (const [place, color] of squares) {
        const [x, y] = place.split(" ").map(Number) as [number, number];
        expect(squares.get(`${x + 40} ${y}`)).not.toBe(color);
        expect(squares.get(`${x} ${y + 40}`)).not.toBe(color);
      }
    }
  });

  it("never gives two blobs of a picture one colour, for they can touch", () => {
    for (const seed of titles.slice(0, 30)) {
      const fills = [
        ...drawing({ seed, variant: "blobs" }).matchAll(/<path fill="([^"]*)" d="M[^Q"]*Q/g),
      ];
      const outer = fills.map(([, fill]) => fill).filter((_, i) => i % 2 === 0);
      expect(outer).toHaveLength(4);
      expect(new Set(outer).size, seed).toBe(4);
    }
  });

  // A line that grows with the picture lets the shapes of a large cover stick out of their squares.
  it.each(["quilt", "facets"] as const)(
    "closes the seams of %s with a line of one width",
    (variant) => {
      const seams = drawing({ seed: "a", variant }).match(/<path[^>]*stroke=[^>]*>/g) ?? [];
      expect(seams.length).toBeGreaterThan(3);
      for (const seam of seams) expect(seam).toContain('vector-effect="non-scaling-stroke"');
    },
  );

  it("takes a number for its text, and an empty text", () => {
    expect(drawing({ seed: 7 })).toBe(drawing({ seed: "7" }));
    expect(drawing({ seed: "" })).toContain("<path");
  });

  it("falls back to the tone without colours", () => {
    expect(palette({ seed: "a", colors: [] })).toEqual(palette({ seed: "a" }));
  });

  it("draws fewer shapes with little detail", () => {
    for (const variant of variants) {
      expect(drawing({ seed: "a", variant, detail: "low" }).length).toBeLessThan(
        drawing({ seed: "a", variant }).length * 0.7,
      );
    }
  });

  it("is decoration until it has a label", async () => {
    const { rerender, container } = render(<SeededArt seed="a" initials="AS" />);
    expect(root()).toHaveAttribute("aria-hidden", "true");
    rerender(<SeededArt seed="a" initials="AS" label="Ana Silva" />);
    expect(screen.getByRole("img", { name: "Ana Silva" })).toBe(root());
    expect(root()).not.toHaveAttribute("aria-hidden");
    await expectNoA11yViolations(container);
  });

  it("sets initials, smaller when there are more, and none for an empty text", () => {
    const { rerender } = render(<SeededArt seed="a" initials="AS" />);
    const size = () => Number(root().querySelector("text")?.getAttribute("font-size"));
    const two = size();
    expect(root().querySelector("text")).toHaveTextContent("AS");
    rerender(<SeededArt seed="a" initials="ASM" />);
    expect(size()).toBeLessThan(two);
    // Arabic initials have a sign between them that takes no room.
    rerender(<SeededArt seed="a" initials={"أ\u200cب"} />);
    expect(size()).toBe(two);
    for (const none of ["", " "]) {
      rerender(<SeededArt seed="a" initials={none} />);
      expect(root().querySelector("text")).toBeNull();
      expect(root().querySelector("circle")).toBeNull();
    }
  });

  it("keeps initials readable over any colour, in both modes", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/tokens.css"), "utf8");
    const tokens = (name: string) =>
      [...css.matchAll(new RegExp(`--${name}: (oklch[^;]+);`, "g"))]
        .slice(0, 2)
        .map(([, value]) => convertColor(parseColor(value as string) as never, "rgb") as RgbColor);
    const [paper, ink] = [tokens("background"), tokens("foreground")];
    for (const mode of [0, 1]) {
      const [disc, text] = [paper[mode], ink[mode]] as [RgbColor, RgbColor];
      // Every colour lies between these two.
      for (const behind of [0, 255]) {
        const seen = (part: number) => part * 0.85 + behind * 0.15;
        const ground = { ...disc, r: seen(disc.r), g: seen(disc.g), b: seen(disc.b) };
        expect(contrastRatio(text, ground)).toBeGreaterThan(4.5);
      }
    }
  });

  it("gives each picture a gradient of its own", () => {
    render(
      <>
        <SeededArt seed="a" />
        <SeededArt seed="a" />
      </>,
    );
    const ids = [...document.querySelectorAll("linearGradient")].map((one) => one.id);
    expect(new Set(ids).size).toBe(2);
    const fills = [...document.querySelectorAll("rect")].map((one) => one.getAttribute("fill"));
    expect(fills).toEqual(ids.map((id) => `url(#${id})`));
  });

  it("puts the caller's classes last, and passes the rest to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<SeededArt ref={ref} seed="a" id="mine" className="size-10" style={{ opacity: 0.5 }} />);
    expect(root()).toBe(ref.current);
    expect(root()).toHaveAttribute("id", "mine");
    expect(root()).toHaveClass("glowyx", "size-10");
    expect(root()).not.toHaveClass("w-full");
    expect(root().style.opacity).toBe("0.5");
    expect(root().style.getPropertyValue("--glowyx-seeded-art-1")).not.toBe("");
    for (const drawn of root().querySelectorAll("[class]")) expect(drawn).toHaveClass("glowyx");
  });
});

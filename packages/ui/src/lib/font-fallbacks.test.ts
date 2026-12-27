import { afterEach, describe, expect, it, vi } from "vitest";
import { type FontMetrics, fontFallbackCss, fontFallbacks } from "./font-fallbacks.js";
import { fontList } from "./font-list.js";

const acme: FontMetrics = {
  family: "Acme Sans",
  class: "sans",
  ascent: 950,
  descent: -250,
  lineGap: 0,
  unitsPerEm: 1000,
  averageWidth: 500,
  boldWidth: 520,
};

/** The rules, each as its lines without the brackets. */
const rules = (css: string) =>
  [...css.matchAll(/@font-face \{\n([\s\S]*?)\n\}/g)].map(([, body = ""]) =>
    Object.fromEntries(
      body.split("\n").map((line) => {
        const [, name = "", value = ""] = /^ {2}([\w-]+): (.+);$/.exec(line) ?? [];
        return [name, value];
      }),
    ),
  );

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("fontFallbackCss", () => {
  it("stretches a local font to the width and the height of the web font", () => {
    const { css, fontFamily } = fontFallbackCss(acme, { from: ["Arial"] });
    expect(fontFamily).toBe(
      '"Acme Sans", "Acme Sans Fallback", ui-sans-serif, system-ui, sans-serif',
    );
    const [regular, bold] = rules(css);
    expect(regular).toEqual({
      "font-family": '"Acme Sans Fallback"',
      src: 'local("Arial"), local("ArialMT"), local("Liberation Sans"), local("LiberationSans")',
      "font-weight": "100 500",
      // 0.5 em against Arial's 913 / 2048.
      "size-adjust": "112.16%",
      "ascent-override": "84.7%",
      "descent-override": "22.29%",
      "line-gap-override": "0%",
    });
    expect(bold).toMatchObject({
      src: 'local("Arial Bold"), local("Arial-BoldMT"), local("Liberation Sans Bold"), local("LiberationSans-Bold")',
      "font-weight": "600 900",
      "size-adjust": "108.34%",
    });
  });

  it("has the best local font in the last rules, since a browser starts there", () => {
    const { css } = fontFallbackCss(acme, { from: ["Helvetica Neue", "Roboto"] });
    expect(rules(css).map(({ src }) => src)).toEqual([
      'local("Roboto"), local("Roboto-Regular")',
      'local("Roboto Bold"), local("Roboto-Bold")',
      'local("Helvetica Neue"), local("HelveticaNeue")',
      'local("Helvetica Neue Bold"), local("HelveticaNeue-Bold")',
    ]);
  });

  it("has a stand-in on Linux for a font with serifs too, and not only for one without", () => {
    const sources = rules(fontFallbackCss("font-instrument-serif").css).map(({ src }) => src);
    expect(sources.join()).toContain('local("Liberation Serif"), local("LiberationSerif")');
  });

  it("knows the library's fonts by their ids, and the names their packages give them", () => {
    const { css, fontFamily } = fontFallbackCss("font-inter");
    expect(fontFamily).toBe(
      '"Inter Variable", "Inter Fallback", ui-sans-serif, system-ui, sans-serif',
    );
    expect(rules(css)).toHaveLength(6);
    expect(fontFallbackCss("font-inter", { family: "Inter" }).fontFamily).toMatch(
      /^"Inter", "Inter Fallback", /,
    );
    expect(fontFallbackCss("font-lora").css).toContain('local("Georgia")');
    // Code makes the small letters of every font equally high, and Courier New would be a third wider then.
    const mono = rules(fontFallbackCss("font-fira-code").css).map(({ src }) => src);
    expect(mono.at(-1)).toBe('local("Consolas Bold"), local("Consolas-Bold")');
    expect(mono.join()).not.toContain("Courier");
  });

  it("has one rule for all weights of a font without a bold", () => {
    const all = rules(fontFallbackCss("font-bebas-neue", { from: ["Arial"] }).css);
    expect(all.map((each) => each["font-weight"])).toEqual(["100 900"]);
  });

  it("has a rule of its own for a weight that is much wider or narrower", () => {
    const sizes = (widths: FontMetrics["widths"]) =>
      rules(fontFallbackCss({ ...acme, widths }, { from: ["Arial"] }).css).map((each) => [
        each["font-weight"],
        each["size-adjust"],
        /Bold/.test(each.src ?? ""),
      ]);
    expect(sizes({ 600: 440, 800: 780 })).toEqual([
      ["100 500", "112.16%", false],
      ["600", "91.67%", true],
      ["700", "108.34%", true],
      // The heaviest one measured also stands in for those that are heavier still.
      ["800 900", "162.51%", true],
    ]);
    expect(sizes({ 300: 460, 500: 540 })).toEqual([
      ["100 300", "103.19%", false],
      ["400", "112.16%", false],
      ["500", "121.13%", false],
      ["600 900", "108.34%", true],
    ]);
    expect(sizes({})).toEqual(sizes(undefined));
  });

  it("matches only the height of a font for another script", () => {
    const { css } = fontFallbackCss("font-noto-sans-arabic");
    expect(css).toContain("ascent-override: 137.4%");
    expect(css).not.toContain("size-adjust");
  });

  it("has nothing for Chinese, Japanese and Korean, and doesn't complain", () => {
    const warn = vi.spyOn(console, "warn");
    expect(fontFallbackCss("font-noto-sans-jp")).toEqual({
      css: "",
      fontFamily: '"Noto Sans JP Variable", ui-sans-serif, system-ui, sans-serif',
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns of an unknown font in development and gives the plain stack", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const plain = { css: "", fontFamily: "ui-sans-serif, system-ui, sans-serif" };
    expect(fontFallbackCss("inter")).toEqual(plain);
    expect(fontFallbackCss("toString")).toEqual(plain);
    expect(fontFallbackCss("inter", { family: "Inter" }).fontFamily).toMatch(/^"Inter", ui-/);
    expect(warn).toHaveBeenCalledTimes(3);
    vi.stubEnv("NODE_ENV", "production");
    expect(fontFallbackCss("inter")).toEqual(plain);
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it("leaves out a local font that it has no measures of", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error Comic Sans isn't one of the measured fonts.
    const { css, fontFamily } = fontFallbackCss(acme, { from: ["Comic Sans MS"] });
    expect(css).toBe("");
    expect(fontFamily).toBe('"Acme Sans", ui-sans-serif, system-ui, sans-serif');
    expect(warn).toHaveBeenCalledOnce();
  });

  it("writes a name with quotes in it so that it can't end the rule or the style element", () => {
    const { css, fontFamily } = fontFallbackCss({ ...acme, family: 'A"</style>' });
    expect(css).not.toContain("</style>");
    expect(fontFamily).toMatch(/^"A\\22 \\3c \/style>", /);
  });
});

describe("the metrics", () => {
  it("know every weight of Syne, whose letters grow with it", () => {
    const sizes = Object.fromEntries(
      rules(fontFallbackCss("font-syne", { from: ["Arial"] }).css).map((each) => [
        each["font-weight"],
        Number.parseFloat(each["size-adjust"] ?? "") / 100,
      ]),
    );
    // The widths of its letters in thousandths, against Arial's.
    expect(sizes["100 400"]).toBeCloseTo(0.439 / (913 / 2048), 2);
    expect(sizes["600"]).toBeCloseTo(0.508 / (983 / 2048), 2);
    expect(sizes["700"]).toBeCloseTo(0.548 / (983 / 2048), 2);
    expect(sizes["800 900"]).toBeCloseTo(0.789 / (983 / 2048), 2);
  });

  it("are there for every font of the list", () => {
    expect(Object.keys(fontFallbacks)).toEqual(fontList.map(({ id }) => id));
  });

  it("leave a stand-in out only where no local font is common to all systems", () => {
    for (const { id, scripts } of fontList) {
      const { standIn, averageWidth } = fontFallbacks[id] ?? {};
      const none = /Chinese|Japanese|Korean|Maths/.test(scripts[0] ?? "");
      expect(standIn === false, id).toBe(none);
      expect(averageWidth !== undefined, id).toBe(scripts[0] === "Latin");
    }
  });

  it("never stretch a letter to less than half or more than one and a half times its size, but for the few fonts as narrow or as wide as that", () => {
    const extreme = new Set(
      [
        "climate-crisis",
        "press-start-2p",
        "silkscreen",
        "six-caps",
        "sixtyfour",
        "syncopate",
        "syne",
        "ultra",
      ].map((name) => `font-${name}`),
    );
    for (const id of Object.keys(fontFallbacks)) {
      const [least, most] = extreme.has(id) ? [40, 240] : [50, 150];
      for (const [, size] of fontFallbackCss(id).css.matchAll(/size-adjust: ([\d.]+)%/g)) {
        expect(Number(size), id).toBeGreaterThan(least);
        expect(Number(size), id).toBeLessThan(most);
      }
    }
  });
});

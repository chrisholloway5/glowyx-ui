import { describe, expect, it } from "vitest";
import {
  type Color,
  colorName,
  contrastRatio,
  convertColor,
  formatColor,
  isInGamut,
  parseColor,
} from "./color-math.js";

const read = (text: string): Color => {
  const color = parseColor(text);
  if (!color) throw new Error(`${text} was not read`);
  return color;
};
const hex = (text: string) => formatColor(read(text));

/** 500 colours that are the same in every run, each fourth one see-through. */
const seeded = (() => {
  let seed = 7;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed % 256).toString(16).padStart(2, "0");
  };
  return Array.from({ length: 500 }, (_, i) => {
    const color = `#${next()}${next()}${next()}`;
    const alpha = next();
    return i % 4 === 0 && alpha !== "ff" ? color + alpha : color;
  });
})();

describe("parseColor", () => {
  it("reads hex with 3, 4, 6 and 8 digits, also without its #", () => {
    expect(hex("#1d4ed8")).toBe("#1d4ed8");
    expect(hex(" 1D4ED8 ")).toBe("#1d4ed8");
    expect(hex("#f0a")).toBe("#ff00aa");
    expect(hex("f0a8")).toBe("#ff00aa88");
    expect(hex("#1d4ed880")).toBe("#1d4ed880");
    expect(hex("#1d4ed8ff")).toBe("#1d4ed8");
  });

  it("reads every form of rgb(), hsl() and oklch()", () => {
    for (const text of [
      "rgb(29, 78, 216)",
      "RGB(29 78 216)",
      "rgba(29, 78, 216, 1)",
      "rgb(29 78 216 / 100%)",
      "rgb( 11.3725% 30.5882% 84.7059% )",
    ]) {
      expect(hex(text), text).toBe("#1d4ed8");
    }
    for (const text of [
      "hsl(210, 50%, 40%)",
      "hsl(210deg 50% 40%)",
      "hsl(-150 50 40)",
      "hsl(570 50% 40%)",
      "hsl(0.583333333turn 50% 40%)",
      "hsl(3.66519rad 50% 40%)",
    ]) {
      expect(hex(text), text).toBe("#336699");
    }
    expect(hex("oklch(0.627955 0.257683 29.2339)")).toBe("#ff0000");
    expect(hex("oklch(62.7955% 64.42075% 29.2339deg / .5)")).toBe("#ff000080");
    expect(hex("oklch(1 0 none)")).toBe("#ffffff");
    expect(hex("rgb(300 -20 0)")).toBe("#ff0000");
  });

  it("reads the names that CSS has", () => {
    expect(hex("RebeccaPurple")).toBe("#663399");
    expect(hex("tan")).toBe("#d2b48c");
    expect(hex("yellowgreen")).toBe("#9acd32");
    expect(hex("aliceblue")).toBe("#f0f8ff");
    expect(hex("transparent")).toBe("#00000000");
  });

  it("gives null for what is no colour", () => {
    for (const text of [
      "",
      "#",
      "#12",
      "#12345",
      "#ggg",
      "blu",
      "constructor",
      "currentColor",
      "var(--primary)",
      "rgb()",
      "rgb(1 2)",
      "rgb(1 2 3 4 5)",
      "rgb(1 2 x)",
      "rgb(1deg 2 3)",
      "hsl(10% 50% 50%)",
      "hsl(1 2% 3%",
    ]) {
      expect(parseColor(text), text).toBeNull();
    }
  });

  it("gives null for a long text too, and doesn't throw", () => {
    expect(parseColor("a".repeat(100_000))).toBeNull();
  });
});

describe("formatColor", () => {
  it("writes each form, and leaves out an alpha of 1", () => {
    const blue = read("#1d4ed8");
    expect(formatColor(blue, "hex")).toBe("#1d4ed8");
    expect(formatColor(blue, "rgb")).toBe("rgb(29 78 216)");
    expect(formatColor(blue, "hsl")).toBe("hsl(224.3 76.3% 48%)");
    expect(formatColor(blue, "oklch")).toBe("oklch(0.4882 0.2172 264.38)");
    expect(formatColor(read("#1d4ed880"), "rgb")).toBe("rgb(29 78 216 / 0.5)");
    expect(formatColor(read("#808080"), "oklch")).toBe("oklch(0.5999 0 0)");
    expect(formatColor(read("hsl(359.99 50% 50%)"), "hsl")).toBe("hsl(0 50% 50%)");
  });

  it.each(["hex", "rgb", "hsl", "oklch"] as const)("%s: text to colour to text", (format) => {
    for (const color of seeded) {
      const text = formatColor(read(color), format);
      expect(formatColor(read(text), format), color).toBe(text);
      expect(hex(text), text).toBe(color);
    }
  });

  it("keeps what people type", () => {
    for (const text of ["hsl(210 50% 40%)", "hsl(33 0% 50%)", "hsl(33 50% 0%)"]) {
      expect(formatColor(read(text), "hsl")).toBe(text);
    }
    for (const text of ["oklch(0.5 0.22 265)", "oklch(0.87 0.16 95 / 0.3)"]) {
      expect(formatColor(read(text), "oklch")).toBe(text);
    }
  });
});

describe("the hue", () => {
  it("survives black, white and grey", () => {
    const blue = read("hsl(224 76% 48%)");
    for (const gone of [
      { ...blue, v: 0 },
      { ...blue, s: 0 },
      { ...blue, s: 0, v: 1 },
    ]) {
      expect(convertColor(gone, "hsl").h).toBeCloseTo(224);
      expect(convertColor(convertColor(gone, "hsl"), "hsv")).toMatchObject({ h: 224, v: gone.v });
    }
    expect(convertColor(convertColor({ ...blue, v: 0 }, "hsl"), "hsv").s).toBeCloseTo(blue.s);
    expect(read("hsl(224 0% 50%)").h).toBeCloseTo(224);
    expect(read("oklch(0.6 0 265)")).toMatchObject({ s: 0 });
    expect(convertColor(read("oklch(0.6 0 265)"), "oklch").h).toBeCloseTo(265, 0);
  });
});

describe("convertColor", () => {
  it("gives the numbers of each form, and takes them back", () => {
    const orange = read("#ff800080");
    expect(convertColor(orange, "rgb")).toEqual({
      space: "rgb",
      r: 255,
      g: expect.closeTo(128),
      b: expect.closeTo(0),
      alpha: 128 / 255,
    });
    for (const space of ["hsv", "rgb", "hsl", "oklch"] as const) {
      expect(convertColor(orange, space).space).toBe(space);
      expect(formatColor(convertColor(orange, space))).toBe("#ff800080");
    }
  });
});

describe("numbers outside their range", () => {
  it("turns a hue around, and holds the channels of a hex", () => {
    const at = (h: number) => formatColor({ space: "hsv", h, s: 1, v: 1, alpha: 1 });
    expect([at(-240), at(-120), at(360), at(480)]).toEqual([
      "#00ff00",
      "#0000ff",
      "#ff0000",
      "#00ff00",
    ]);
    expect(formatColor({ space: "rgb", r: 300, g: -4, b: 0, alpha: 1 })).toBe("#ff0000");
  });
});

describe("a colour that the screen can't show", () => {
  it("is known beforehand", () => {
    expect(isInGamut("oklch(0.7 0.4 150)")).toBe(false);
    expect(isInGamut({ space: "oklch", l: 0.7, c: 0.4, h: 150, alpha: 1 })).toBe(false);
    expect(isInGamut("oklch(0.7 0.1 150)")).toBe(true);
    expect(isInGamut("#00ff00")).toBe(true);
    expect(isInGamut("no colour")).toBe(false);
    // The edge itself: sRGB's own corners, with the digits that formatColor gives them.
    for (const corner of ["#f00", "#0f0", "#00f", "#ff0", "#0ff", "#f0f", "#fff", "#000"]) {
      expect(isInGamut(formatColor(read(corner), "oklch")), corner).toBe(true);
    }
  });

  it("loses strength, not its hue or lightness", () => {
    const shown = convertColor(read("oklch(0.7 0.4 150)"), "oklch");
    expect(shown.l).toBeCloseTo(0.7, 2);
    expect(shown.h).toBeCloseTo(150, 0);
    expect(shown.c).toBeGreaterThan(0.15);
    expect(shown.c).toBeLessThan(0.25);
    expect(hex("oklch(1.4 0.4 150)")).toBe("#ffffff");
    expect(hex("oklch(-1 0.4 150)")).toBe("#000000");
  });
});

describe("contrastRatio", () => {
  const ratio = (a: string, b: string) => contrastRatio(read(a), read(b));

  it("follows WCAG", () => {
    expect(ratio("#000", "#fff")).toBeCloseTo(21);
    expect(ratio("#fff", "#fff")).toBe(1);
    expect(ratio("#767676", "#fff")).toBeCloseTo(4.54, 2);
    expect(ratio("#777", "#fff")).toBeCloseTo(4.48, 2);
    expect(ratio("#1d4ed8", "#fff")).toBeCloseTo(ratio("#fff", "#1d4ed8"));
  });

  it("sees a see-through text as it looks on its background", () => {
    expect(ratio("#00000000", "#fff")).toBe(1);
    expect(ratio("rgb(0 0 0 / 0.5)", "#fff")).toBeCloseTo(ratio("rgb(127.5 127.5 127.5)", "#fff"));
  });
});

describe("colorName", () => {
  it.each([
    ["#1d4ed8", "dark vivid blue"],
    ["#ff0000", "vivid red"],
    ["#8b0000", "dark red"],
    ["#ffa500", "vivid orange"],
    ["#8b4513", "brown"],
    ["#ffff00", "vivid yellow"],
    ["#808000", "dark yellow"],
    ["#90ee90", "light green"],
    ["#008080", "teal"],
    ["#00ffff", "vivid cyan"],
    ["#64748b", "greyish blue"],
    ["#7c3aed", "vivid violet"],
    ["#800080", "dark purple"],
    ["#ff00ff", "vivid magenta"],
    ["#ffc0cb", "light pink"],
    ["#ffffff", "white"],
    ["#000000", "black"],
    ["#808080", "grey"],
    ["#d4d4d8", "light grey"],
    ["#404040", "dark grey"],
    ["transparent", "transparent"],
  ])("%s is %s", (text, name) => {
    expect(colorName(read(text))).toBe(name);
  });

  it("speaks other languages, whose words may stand in another order", () => {
    const french = {
      blue: "bleu",
      dark: "foncé",
      vivid: "vif",
      phrase: (name: string, shades: readonly string[]) => [name, ...shades].join(" "),
    };
    expect(colorName(read("#1d4ed8"), french)).toBe("bleu foncé vif");
    expect(colorName(read("#ff0000"), { red: undefined })).toBe("vivid red");
  });
});

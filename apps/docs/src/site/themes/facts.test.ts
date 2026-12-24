import { describe, expect, it } from "vitest";
import { factsOf, hueOf } from "./facts.ts";

const theme = (day: string, night: string, radius = "1rem") => ({
  light: {
    "--primary": day,
    "--radius": radius,
    "--background": "oklch(1 0 0)",
    "--foreground": "oklch(0.2 0 0)",
  },
  dark: {
    "--primary": night,
    "--background": "oklch(0.1 0 0)",
    "--foreground": "oklch(0.95 0 0)",
  },
});

describe("hueOf", () => {
  it("names a colour as people do", () => {
    const named = {
      red: 27,
      orange: 50,
      yellow: 95,
      green: 150,
      teal: 190,
      blue: 265,
      violet: 295,
    };
    for (const [hue, angle] of Object.entries(named))
      expect(hueOf(`oklch(0.6 0.15 ${angle})`)).toBe(hue);
    expect(hueOf("oklch(0.6 0.15 350)")).toBe("pink");
    expect(hueOf("oklch(0.6 0.15 5)")).toBe("pink");
    expect(hueOf("oklch(0.6 0.01 27)")).toBe("grey");
    expect(hueOf(undefined)).toBe("grey");
  });
});

describe("factsOf", () => {
  it("knows a theme with one colour by day and another by night under both", () => {
    const volcano = factsOf(theme("oklch(0.27 0.012 30)", "oklch(0.774 0.137 40)", "0.25rem"));
    expect(volcano).toMatchObject({ hues: ["grey", "orange"], corner: "square", strict: true });
    // It stands where its colour is, not with the greys.
    expect(volcano.place).toBe(25);
  });

  it("puts themes round the wheel, and the grey ones last", () => {
    const place = (colour: string) => factsOf(theme(colour, colour)).place;
    const order = ["oklch(0.6 0.2 27)", "oklch(0.6 0.2 265)", "oklch(0.6 0.2 5)", "oklch(0.2 0 0)"];
    expect(order.map(place)).toEqual([...order.map(place)].sort((a, b) => a - b));
  });
});

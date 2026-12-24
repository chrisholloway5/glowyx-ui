import { afterEach, describe, expect, it, vi } from "vitest";
import { type ThemeSettings, themeClasses, themeSettings } from "./theme-settings.js";

afterEach(() => vi.restoreAllMocks());

describe("themeClasses", () => {
  it("gives a class for each setting, the mode first", () => {
    expect(themeClasses({ theme: "forest", density: "compact" })).toBe(
      "theme-forest density-compact",
    );
    expect(themeClasses({ gray: "sand", brand: "emerald", mode: "dark" })).toBe(
      "dark grays-sand brand-emerald",
    );
    expect(
      themeClasses({
        corners: "pill",
        depth: "hard",
        fields: "filled",
        focus: "double",
        motion: "calm",
        text: "large",
        night: "black",
        contrast: "more",
        signals: true,
        wireframe: true,
      }),
    ).toBe(
      "corners-pill depth-hard fields-filled focus-style-double motion-calm letters-large night-black contrast-more signals-clear wireframe",
    );
  });

  it("takes a theme by the name of its file too", () => {
    expect(themeClasses({ theme: "theme-forest" })).toBe("theme-forest");
  });

  it("gives nothing for what is left out, off, or as the system has it", () => {
    expect(themeClasses({})).toBe("");
    expect(
      themeClasses({ theme: undefined, contrast: "system", signals: false, wireframe: false }),
    ).toBe("");
  });

  it("gives a class for a default too, so that a part can go back to it", () => {
    expect(themeClasses({ density: "normal", corners: "round", contrast: "normal" })).toBe(
      "density-normal corners-round contrast-normal",
    );
  });

  it("gives nothing for a value it doesn't know, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const odd = {
      theme: 'a" onload="x',
      brand: "beige",
      mode: "dusk",
      toString: "x",
      size: "large",
    } as unknown as ThemeSettings;
    expect(themeClasses(odd)).toBe("");
    expect(themeClasses(odd)).toBe("");
    expect(warn).toHaveBeenCalledTimes(5);
    expect(warn).toHaveBeenCalledWith(
      'Glowyx UI: the theme settings have no brand: "beige", so it gives no class.',
    );
  });

  it("has a class of its own for every value", () => {
    const classes = Object.entries(themeSettings).flatMap(([key, values]) =>
      values.map((value) => themeClasses({ [key]: value })),
    );
    const given = classes.filter(Boolean);
    expect(new Set(given).size).toBe(given.length);
    // Two that are off, and the contrast that the system decides.
    expect(classes.length - given.length).toBe(3);
  });
});

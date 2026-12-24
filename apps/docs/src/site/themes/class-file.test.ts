import { describe, expect, it } from "vitest";
import { classesOf, plainCss, variablesIn } from "./class-file.ts";

const presets = `/* Corners: from square { to } full. */
@layer theme {
  .corners-square { --radius: 0rem; }
  .corners-round,
  .corners-round :where(.dark, [class*="theme-"]) { --radius: 1rem; }
}`;

const styles = `/* Shadows */
@utility shadow-soft-1 { &.shadow-soft-1 { --tw-shadow: 0 1px 2px red; box-shadow: var(--tw-shadow); } }
@utility shadow-soft-2 { box-shadow: 0 2px 4px red; }
@utility shadow-hard-1 { box-shadow: 1px 1px 0 red; @variant dark { box-shadow: 1px 1px 0 white; } }
@utility shadow-hard-2 { box-shadow: 2px 2px 0 red; }
@utility shadow-* { box-shadow: --value(--shadow-*); }`;

const names = (css: string) => classesOf(css).map(({ name }) => name);

describe("classesOf", () => {
  it("finds the classes of a preset, once each, and none of the modes around them", () => {
    expect(names(presets)).toEqual(["corners-square", "corners-round"]);
    expect(names(".dark .brand-red, .brand-red.dark { --primary: red; }")).toEqual(["brand-red"]);
  });

  it("finds Tailwind's utilities but for those that take a value", () => {
    expect(names(styles)).toEqual([
      "shadow-soft-1",
      "shadow-soft-2",
      "shadow-hard-1",
      "shadow-hard-2",
    ]);
  });

  it("sorts them by the word in the middle, or by the comments over them", () => {
    expect(classesOf(styles).map(({ group }) => group)).toEqual(["Soft", "Soft", "Hard", "Hard"]);
    const moods = `/* All of them. */ /* Day */ @utility gradient-noon { background-image: none; }
/* Night */ @utility gradient-polar { background-image: none; }`;
    expect(classesOf(moods).map(({ group }) => group)).toEqual(["Day", "Night"]);
    expect(classesOf(presets).map(({ group }) => group)).toEqual(["", ""]);
  });

  it("knows what shows a class best", () => {
    const sample = (declared: string) => classesOf(`@utility x { ${declared} }`)[0]?.sample;
    expect(sample("box-shadow: 0 0 1px red;")).toBe("box");
    expect(sample("--glowyx-angle: 9deg; background-image: none;")).toBe("fill");
    expect(sample("clip-path: circle();")).toBe("shape");
    expect(sample("background-image: none; background-clip: text;")).toBe("text");
    expect(sample("animation: enter 1s;")).toBe("motion");
    expect(sample("--chart-1: red;")).toBe("chart");
    expect(sample("background-color: red; backdrop-filter: blur(8px);")).toBe("glass");
    // What it draws before itself says nothing of the element: a line round a box needs a box.
    expect(sample("&::before { mask: none; background: red; }")).toBe("box");
  });

  it("says when a class does nothing by day", () => {
    const dark = (css: string) => classesOf(css)[0]?.darkOnly;
    expect(dark(".night-dim { --glowyx-dark-card: red; --glowyx-dark-muted: red; }")).toBe(true);
    expect(dark(".dark .night-dim, .dark.night-dim { --card: red; }")).toBe(true);
    expect(dark(".night-dim:where(.dark, .dark *) { --card: red; }")).toBe(true);
    expect(dark(".brand-red { --primary: red; } .dark .brand-red { --primary: pink; }")).toBe(
      false,
    );
  });
});

describe("variablesIn", () => {
  it("gives what a mode sets by day and by night, on paper too", () => {
    const css = `@media print { :root, .dark { --card: white; } }
.contrast-more { --border: black; } .dark .contrast-more { --border: white; }
.night-dim { --glowyx-dark-muted: grey; --muted: var(--glowyx-if-light, a) var(--glowyx-if-dark, b); }`;
    expect(variablesIn(css)).toEqual([
      { name: "--card", light: "white" },
      { name: "--border", light: "black", dark: "white" },
      { name: "--muted", dark: "grey" },
    ]);
  });

  it("gives a mix of what is there in each mode, and not how much a night mixes", () => {
    const css = `.contrast-more, .contrast-more :where(.dark, .light) { --primary: color-mix(
  in oklab,
  var(--glowyx-if-light, var(--glowyx-light-primary, oklch(0.5 0.2 265)))
    var(--glowyx-if-dark, var(--glowyx-dark-primary, oklch(0.7 0.1 265))) 50%,
  var(--foreground)
); --muted-foreground: var(--foreground); }
.contrast-normal { --muted-foreground: var(
  --glowyx-if-light, grey) var(--glowyx-if-dark, silver); }
.night-dim { --glowyx-dark-night-page: 95%; }`;
    expect(variablesIn(css)).toEqual([
      {
        name: "--primary",
        light: "color-mix(in oklab, oklch(0.5 0.2 265) 50%, var(--foreground))",
        dark: "color-mix(in oklab, oklch(0.7 0.1 265) 50%, var(--foreground))",
      },
      { name: "--muted-foreground", light: "var(--foreground)" },
    ]);
  });

  it("is what a class says it sets", () => {
    expect(classesOf(presets)[0]?.sets).toEqual([["--radius", "0rem"]]);
  });

  it("gives by day what holds by day, and what holds by night only of a class for the night", () => {
    const sets = (css: string) => classesOf(css)[0]?.sets;
    expect(sets(".grays-sand { --border: tan; } .dark .grays-sand { --card: black; }")).toEqual([
      ["--border", "tan"],
    ]);
    expect(sets(".dark .night-dim { --card: black; }")).toEqual([["--card", "black"]]);
  });
});

describe("plainCss", () => {
  it("writes utilities as classes, and dark mode as the class this site has for it", () => {
    const css = plainCss(styles);
    expect(css).toContain(
      "@layer utilities{.shadow-soft-1{&.shadow-soft-1{--tw-shadow: 0 1px 2px red;",
    );
    expect(css).toContain("&:where(.dark, .dark *){box-shadow: 1px 1px 0 white;}");
    expect(css).not.toMatch(/@utility|@variant|--value/);
  });

  it("keeps the layer, the moving pictures and only the classes asked for", () => {
    expect(plainCss(presets, ["corners-square"])).toBe(
      "@layer theme{.corners-square{--radius: 0rem;}\n}\n",
    );
    const moving = `@keyframes in { from { opacity: 0; } } @utility enter-a { animation: in 1s; }`;
    expect(plainCss(moving, ["enter-a"])).toContain("@keyframes in{from{opacity: 0;}\n}");
  });

  it("leaves out what only Tailwind reads", () => {
    expect(plainCss(`@theme inline { --color-x: red; } .x { content: "}"; }`)).toBe(
      '.x{content: "}";}\n',
    );
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ThemeItem } from "../../content/item.ts";
import { items } from "../../lists/items.ts";
import { near, shownOn, themeCards, wheelOf } from "./theme-list.ts";

const item = (id: string, title = id): ThemeItem => ({
  kind: "theme",
  id,
  title,
  description: `What ${title} is.`,
  category: "themes",
  keywords: ["one", "two"],
});

const theme = (hue: number, chroma = 0.2, radius = "0rem") =>
  `:root { --radius: ${radius}; --background: oklch(1 0 0); --foreground: oklch(0.2 0 0); --primary: oklch(0.5 ${chroma} ${hue}); --primary-foreground: oklch(1 0 0); } .dark { --background: oklch(0 0 0); }`;

const files: Record<string, string> = {
  theme: theme(265),
  "theme-sea": theme(230),
  "theme-lava": theme(28),
  "theme-ash": theme(0, 0),
  "preset-density":
    ".density-normal { --space: 1; } .density-compact { --space: 0.5; } .density-touch { --space: 2; }",
  "mode-print": "@media print { :root { --card: white; } }",
  "effect-shadows": Array.from(
    { length: 9 },
    (_, at) => `@utility shadow-soft-${at + 1} { box-shadow: 0 0 ${at}px red; }`,
  ).join("\n"),
};
const cards = themeCards(
  Object.keys(files).map((id) => item(id)),
  (id) => files[id] ?? "",
);
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);

describe("themeCards", () => {
  it("sorts the pieces by what their id says they are", () => {
    expect(ids(cards.presets)).toEqual(["preset-density"]);
    expect(ids(cards.modes)).toEqual(["mode-print"]);
    expect(ids(cards.styles)).toEqual(["effect-shadows"]);
  });

  it("begins with our own theme, goes round the colour wheel and ends with the greys", () => {
    expect(ids(cards.themes)).toEqual(["theme", "theme-lava", "theme-sea", "theme-ash"]);
  });

  it("knows a theme's corners from its file", () => {
    expect(cards.themes[0]?.corner).toBe("square");
    const [round] = themeCards([item("theme-round")], () => theme(1, 0.1, "1.5rem")).themes;
    expect(round?.corner).toBe("round");
  });

  it("gives a piece whose file isn't there yet a card without classes", () => {
    const [card] = themeCards([item("preset-to-come")], () => "").presets;
    expect(card).toMatchObject({ count: 0, shown: [] });
  });
});

describe("near", () => {
  const wheel = wheelOf(
    Object.keys(files).map((id) => item(id)),
    (id) => files[id] ?? "",
  );
  const five = ["a", "b", "c", "d", "e"].map((id) => item(id));

  it("goes round the colours and leaves out what is no theme of colours", () => {
    expect(ids(wheel)).toEqual(["theme-lava", "theme-sea", "theme", "theme-ash"]);
  });

  it("gives those on both sides of a theme, and never the theme itself", () => {
    expect(ids(near(five, "c"))).toEqual(["b", "d", "e"]);
    expect(ids(near(five, "a"))).toEqual(["b", "c", "d"]);
    expect(ids(near(five, "e"))).toEqual(["b", "c", "d"]);
    expect(near(five.slice(0, 1), "a")).toEqual([]);
  });
});

describe("shownOn", () => {
  it("shows of a preset the first class that changes something", () => {
    const { count, shown } = shownOn("preset-density", files["preset-density"] ?? "");
    expect(count).toBe(3);
    expect(shown.map(({ name }) => name)).toEqual(["density-compact"]);
  });

  it("shows of no preset of ours the class that every page has already", () => {
    const names = items
      .filter(({ id }) => id.startsWith("preset-"))
      .map(({ id }) => shownOn(id, readFileSync(`packages/ui/src/themes/${id}.css`, "utf8")))
      .flatMap(({ shown }) => shown.map(({ name }) => name));
    expect(names.length).toBeGreaterThan(9);
    expect(names).toEqual(expect.arrayContaining(["fields-filled", "focus-style-double"]));
    expect(names.filter((name) => /-(?:normal|default|outline|ring)$/.test(name))).toEqual([]);
  });

  it("shows six classes of a style that has more", () => {
    const { count, shown } = shownOn("effect-shadows", files["effect-shadows"] ?? "");
    expect(count).toBe(9);
    expect(new Set(shown.map(({ name }) => name)).size).toBe(6);
  });
});

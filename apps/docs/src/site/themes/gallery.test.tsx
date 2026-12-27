// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { items } from "../../lists/items.ts";
import { keptIn, showTheme } from "../theme/apply";
import { readTheme } from "../theme-tokens";
import { ThemeGallery } from "./gallery";
import { type ThemeCard, type ThemeCards, themeCards } from "./theme-list.ts";

const theme = (id: string, title: string, more: Partial<ThemeCard> = {}): ThemeCard => ({
  id,
  title,
  description: `The colours of ${title}.`,
  words: "",
  hues: ["blue"],
  corner: "soft",
  strict: false,
  ...more,
});
const cards: ThemeCards = {
  themes: [
    theme("theme", "Glowyx theme"),
    ...Array.from({ length: 11 }, (_, at) => theme(`theme-${at}`, `Shade ${at}`)),
    theme("theme-lava", "Lava", {
      hues: ["red"],
      corner: "square",
      strict: true,
      words: "volcano",
    }),
  ],
  presets: [
    {
      id: "preset-density",
      title: "Density presets",
      description: "Four densities.",
      words: "compact",
      count: 4,
      shown: [{ name: "density-compact", sample: "box", darkOnly: false }],
    },
  ],
  modes: [{ id: "mode-print", title: "Print mode", description: "On paper.", words: "" }],
  styles: [],
};
const titles = () => screen.getAllByRole("heading", { level: 3 }).map((head) => head.textContent);

beforeEach(() => {
  window.history.replaceState(null, "", "/docs/themes/");
  act(() => showTheme(null));
});

afterEach(cleanup);

const pressed = (button: HTMLElement) => button.getAttribute("aria-pressed");

describe("ThemeGallery", () => {
  it("shows every piece in its part, each with a link to its page", () => {
    render(<ThemeGallery {...cards} />);
    expect(titles()).toHaveLength(15);
    expect(screen.getByRole("link", { name: "Lava" }).getAttribute("href")).toMatch(
      /\/docs\/themes\/theme-lava\/?$/,
    );
    const parts = screen.getByRole("navigation", { name: "On this page" });
    expect(
      within(parts)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Themes", "Presets", "Modes"]);
  });

  it("has a heading over the themes, also when there is nothing but themes", () => {
    render(<ThemeGallery themes={cards.themes.slice(0, 1)} presets={[]} modes={[]} styles={[]} />);
    screen.getByRole("heading", { level: 2, name: "Themes" });
  });

  it("finds by what people call a piece", async () => {
    render(<ThemeGallery {...cards} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "volcano" } });
    await screen.findByText("1 of 15");
    expect(titles()).toEqual(["Lava"]);
  });

  it("finds a preset and a style by what one of its classes is called", async () => {
    // Without the colour themes: some of them are purple too.
    render(<ThemeGallery {...themeCards(items, readTheme)} themes={cards.themes} />);
    const field = screen.getByRole("searchbox");
    for (const [word, title] of [
      ["purple", "Brand colour presets"],
      ["compact", "Density presets"],
      ["springy", "Motion presets"],
      ["blue hour", "Gradients"],
    ] as const) {
      fireEvent.change(field, { target: { value: word } });
      await waitFor(() => expect(titles()).toEqual([title]));
    }
  });

  it("narrows down to a colour, and says when nothing is left", async () => {
    render(<ThemeGallery {...cards} />);
    fireEvent.click(screen.getByRole("button", { name: "Red" }));
    expect(titles()).toEqual(["Lava"]);
    fireEvent.click(screen.getByRole("button", { name: "Soft" }));
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Show everything again" }));
    expect(titles()).toHaveLength(15);
  });

  it("asks for no colour, corner or contrast while there are hardly any themes", async () => {
    render(<ThemeGallery {...themeCards(items, readTheme)} themes={cards.themes.slice(0, 1)} />);
    const field = screen.getByRole("searchbox");
    for (const name of ["Blue", "Round", /contrast/])
      expect(screen.queryByRole("button", { name })).toBeNull();
    // Each word that the field gives as an example finds something.
    for (const word of (field.getAttribute("placeholder") ?? "").split(", ")) {
      fireEvent.change(field, { target: { value: word } });
      await screen.findByText(/^[1-9]\d* of \d+$/);
    }
  });

  it("has no filter for a handful of pieces", () => {
    render(<ThemeGallery {...cards} themes={cards.themes.slice(0, 1)} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("leads to the maker, and picks another theme for whoever can't choose", async () => {
    vi.stubGlobal("fetch", async () => new Response("/* Some */html:root{--primary:red}"));
    render(<ThemeGallery {...cards} />);
    expect(screen.getByRole("link", { name: "Make your own" }).getAttribute("href")).toMatch(
      /\/theme\/?$/,
    );
    const seen = new Set<string | undefined>();
    for (let press = 0; press < 5; press += 1) {
      const before = keptIn("theme")?.id ?? "theme";
      fireEvent.click(screen.getByRole("button", { name: "Surprise me" }));
      await waitFor(() => expect(keptIn("theme")?.id ?? "theme").not.toBe(before));
      seen.add(keptIn("theme")?.id);
    }
    expect(seen.size).toBeGreaterThan(1);
    vi.unstubAllGlobals();
  });

  it("puts a theme on, and takes it off with a second press", async () => {
    render(<ThemeGallery {...cards} />);
    const button = screen.getByRole("button", { name: "Use on this site: Lava" });
    const ours = screen.getByRole("button", { name: "Use on this site: Glowyx theme" });
    expect(pressed(ours)).toBe("true");
    act(() => showTheme({ id: "theme-lava", title: "Lava", css: "" }));
    expect(pressed(button)).toBe("true");
    expect(pressed(ours)).toBe("false");
    fireEvent.click(button);
    await screen.findByText("The site is back in its own theme.");
    expect(pressed(ours)).toBe("true");
  });
});

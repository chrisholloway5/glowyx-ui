// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readThemeCss } from "../../content/theme-css.ts";
import { showTheme } from "../theme/apply";
import { readTheme } from "../theme-tokens";
import { resetHomeSettings } from "./home-theme";
import { ThemePicker } from "./theme-picker";
import type { ThemeTile } from "./theme-tiles";
import { roundTheWheel, spread, TILES, themeTiles } from "./theme-tiles";

const styleText = () => document.getElementById("glowyx-custom-theme")?.textContent ?? "";
const press = (name: string) => act(async () => screen.getByRole("button", { name }).click());

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetHomeSettings();
});

it("shows eight themes, each in its own light and dark colours", () => {
  const tiles = themeTiles();
  expect(tiles).toHaveLength(TILES);
  for (const { colors } of tiles) {
    expect(colors.light["--primary"]).toBeTruthy();
    expect(colors.dark["--background"]).not.toBe(colors.light["--background"]);
  }
});

it("spreads what it shows over all there is, round the colour wheel with the greys last", () => {
  const all = ["#111111", "#0000ff", "#ff0000", "#00ff00"].map((brand) => ({ brand }));
  expect(roundTheWheel(all).map(({ brand }) => brand)).toEqual([
    "#ff0000",
    "#00ff00",
    "#0000ff",
    "#111111",
  ]);
  expect(spread([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([1, 4, 7]);
  expect(spread([1, 2], 3)).toEqual([1, 2]);
});

it("dresses the page in a finished theme with a press, with that theme's own corners", async () => {
  const tiles = themeTiles();
  const [first] = tiles;
  const title = first?.title ?? "";
  const css = readTheme(first?.from ?? "");
  vi.stubGlobal(
    "fetch",
    async (address: string) =>
      new Response(address.endsWith(".json") ? JSON.stringify(readThemeCss(css)) : css),
  );
  render(<ThemePicker tiles={tiles} />);
  await press("Square");
  await press(title);
  expect(await screen.findByText(`This page now wears ${title}.`)).toBeTruthy();
  expect(screen.getByRole("button", { name: title }).getAttribute("aria-pressed")).toBe("true");
  expect(first?.radius).toBeGreaterThan(0);
  expect(styleText().replaceAll(": ", ":")).toContain(`--radius:${first?.radius}rem;`);
});

it("dresses the page in a colour of ours, keeps the corners, and takes it off with a second press", async () => {
  const title = "Pine";
  const pine: ThemeTile = {
    title,
    from: "theme",
    brand: "#0f766e",
    radius: 1,
    colors: { light: {}, dark: {} },
  };
  render(<ThemePicker tiles={[pine]} />);
  await press("Square");
  await press(title);
  expect(screen.getByRole("button", { name: title }).getAttribute("aria-pressed")).toBe("true");
  expect(styleText()).toContain("--radius:0rem");
  expect(styleText()).toContain("--primary:");
  expect(screen.getByRole("status").textContent).toBe(`This page now wears ${title}.`);
  await press(title);
  expect(styleText()).toBe("");
  expect(screen.getByRole("status").textContent).toBe("The page is back in the theme it had.");
});

it("offers the way back only while there is one", async () => {
  render(<ThemePicker tiles={themeTiles()} />);
  expect(screen.queryByRole("button", { name: "Back to cobalt" })).toBeNull();
  await press("Soft");
  await press("Back to cobalt");
  expect(styleText()).toBe("");
  expect(screen.queryByRole("button", { name: "Back to cobalt" })).toBeNull();
});

it("goes back to a theme of the visitor's own, whose corners may be none of the three", async () => {
  showTheme({ id: "custom:c=0f766e&r=0.125", title: "Your theme", css: "html:root{--ring:teal}" });
  render(<ThemePicker tiles={themeTiles()} />);
  const corners = () =>
    within(screen.getByRole("group", { name: "Corners" })).getAllByRole("button");
  expect(corners().map((corner) => corner.getAttribute("aria-pressed"))).not.toContain("true");
  await press("Round");
  await press("Back to your theme");
  expect(styleText()).toContain("--ring:teal");
  expect(corners()).toContain(document.activeElement);
  showTheme(null);
});

it("says when a theme can't be had, and leaves the page as it is", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
  const far: ThemeTile = {
    title: "Volcano",
    from: "theme-volcano",
    brand: "#dc2626",
    radius: 0.5,
    colors: { light: {}, dark: {} },
  };
  render(<ThemePicker tiles={[far]} />);
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Volcano" })));
  expect(await screen.findByText("Volcano couldn't be loaded. Try again.")).toBeTruthy();
  expect(styleText()).toBe("");
});

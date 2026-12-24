// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { makerFonts } from "../generated/maker-fonts";
import { CssOutput } from "./css-output";
import { defaultSettings } from "./settings.ts";
import { themeCss } from "./theme-css.ts";

const lemon = { ...defaultSettings, brand: "#e6ff00" };
const font = (id: string) => makerFonts.find((each) => each.id === id);
const panel = (name: string) => {
  fireEvent.click(screen.getByRole("tab", { name }));
  return screen.getByRole("tabpanel", { name });
};

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows both pastes, letter for letter, and copies what it shows", async () => {
  const write = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: write } });
  render(<CssOutput settings={lemon} />);
  for (const [tab, route] of [
    ["Package", "package"],
    ["CLI", "copy"],
  ] as const) {
    const box = within(panel(tab)).getByRole("region", { name: `Theme CSS, ${tab}` });
    expect(box.textContent).toBe(themeCss(lemon, route));
    expect(box.tabIndex).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: `Copy Theme CSS, ${tab}` }));
    await waitFor(() => expect(write).toHaveBeenLastCalledWith(themeCss(lemon, route)));
  }
});

it("takes the whole theme along with one press, says so, and says when it couldn't", async () => {
  const write = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: write } });
  render(<CssOutput settings={lemon} />);
  const inPackage = within(panel("Package"));
  fireEvent.click(inPackage.getByRole("button", { name: "Copy the CSS" }));
  await inPackage.findByText("Copied. Now paste it into your stylesheet.");
  expect(write).toHaveBeenLastCalledWith(themeCss(lemon, "package"));
  write.mockRejectedValueOnce(new Error("not allowed"));
  fireEvent.click(inPackage.getByRole("button", { name: "Copy the CSS" }));
  await inPackage.findByText("Couldn't copy. Select the code and copy it instead.");
});

it("says which words have the least contrast, and never makes it better than it is", () => {
  render(<CssOutput settings={lemon} />);
  screen.getByText(/The closest is destructive on muted at 4\.58:1, in dark mode/);
});

it("tells of the font only when an app has to install one", () => {
  const { rerender } = render(<CssOutput settings={lemon} />);
  expect(screen.queryByText(/comes from npm/)).toBeNull();
  rerender(<CssOutput settings={lemon} font={font("font-onest")} />);
  screen.getByText(/^Onest comes from npm/);
  expect(document.body.textContent).toContain("npm install @fontsource-variable/onest");
  expect(screen.getByRole("region", { name: "Import the font" }).textContent).toBe(
    'import "@fontsource-variable/onest";',
  );
  // A font that isn't variable has a file for each weight.
  rerender(<CssOutput settings={lemon} font={font("font-pairing-classic")} />);
  expect(screen.getByRole("region", { name: "Import the font" }).textContent).toContain(
    'import "@fontsource/ibm-plex-mono/400.css";',
  );
});

it("shows where the chosen colour went", () => {
  render(<CssOutput settings={lemon} />);
  const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });
  const cells = (name: string) =>
    within(row(name))
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
  expect(cells("Buttons, links")).toEqual(["#775c00", "#e6ff00yours"]);
  expect(cells("Third glow")[0]).toBe("#e6ff00yours");
});

it("has nothing that axe finds", async () => {
  const { container } = render(<CssOutput settings={lemon} font={font("font-onest")} />);
  const { violations } = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  expect(violations.map(({ id }) => id)).toEqual([]);
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { clearVisit, showTheme } from "./theme/apply";
import { YourTheme } from "./your-theme";

beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true })));
afterEach(() => {
  act(() => clearVisit());
  cleanup();
  vi.unstubAllGlobals();
});

const wear = (id: string, title: string) =>
  act(() => void showTheme({ id, title, css: "html:root{--a:1}" }));

it("shows nothing while the site wears our own theme", () => {
  const { container } = render(<YourTheme />);
  expect(container.textContent).toBe("");
  expect(screen.queryByRole("link")).toBeNull();
});

it("leads to the page of a theme, and to the maker for one of your own", () => {
  render(<YourTheme />);
  wear("theme-volcano", "Volcano");
  const link = screen.getByRole("link", { name: "This site wears Volcano" });
  expect(link.getAttribute("href")).toMatch(/^\/docs\/themes\/theme-volcano\/?$/);
  wear("custom:c=e6ff00&r=0.5", "Your theme");
  expect(screen.getByRole("link").getAttribute("href")).toMatch(/^\/theme\/?\?c=e6ff00&r=0\.5$/);
});

it("goes back to ours, says so and keeps the place", () => {
  render(<YourTheme />);
  wear("theme-volcano", "Volcano");
  fireEvent.click(screen.getByRole("button", { name: "Back to the Glowyx theme" }));
  expect(screen.queryByRole("link")).toBeNull();
  const said = screen.getByRole("status");
  expect(said.textContent).toBe("The site wears the Glowyx theme again.");
  expect(document.activeElement?.contains(said)).toBe(true);
  expect(localStorage).toHaveLength(0);
});

it("has nothing that axe finds", async () => {
  const { container } = render(<YourTheme />);
  wear("theme-volcano", "Volcano");
  expect((await axe.run(container, { rules: { region: { enabled: false } } })).violations).toEqual(
    [],
  );
});

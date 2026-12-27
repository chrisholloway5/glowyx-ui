// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showTheme } from "../theme/apply";
import type { VariableGroup } from "./rows.ts";
import { VariableFinder } from "./variable-finder";
import { VariableParts } from "./variable-table";

const { variables } = vi.hoisted(() => ({
  variables: [
    {
      id: "colors",
      title: "Colours",
      lead: "",
      parts: [
        {
          id: "",
          title: "",
          rows: [
            [
              "primary",
              "color",
              "The main colour.",
              "oklch(0.5 0.2 265)",
              "blue",
              "grey",
              "silver",
            ],
            ["border", "color", "Lines that divide.", "red"],
          ],
        },
      ],
    },
    {
      id: "shape",
      title: "Shape",
      lead: "",
      parts: [
        { id: "", title: "", rows: [["radius", "radius", "The corners.", "1rem", "", "0rem"]] },
      ],
    },
  ],
}));
vi.mock("../../generated/variables", () => ({ variables }));
const all = variables as unknown as readonly VariableGroup[];

const draw = () =>
  render(
    <VariableFinder
      current="colors"
      groups={[
        { id: "colors", title: "Colours", count: 2 },
        { id: "shape", title: "Shape", count: 1 },
      ]}
    >
      <VariableParts title="Colours" parts={all[0]?.parts ?? []} />
    </VariableFinder>,
  );

beforeEach(() => history.replaceState(null, "", "/docs/variables/colors/"));
afterEach(() => {
  act(() => showTheme(null));
  document.documentElement.removeAttribute("style");
  cleanup();
});

describe("the page of a group of variables", () => {
  it("has a row for each variable, with its value in each mode", () => {
    draw();
    const row = screen.getByRole("row", { name: /--primary|primary/ });
    expect(row.id).toBe("primary");
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["oklch(0.5 0.2 265)", "blue", "greysilver"]);
    expect(
      within(document.getElementById("border") as HTMLElement).getAllByText("same"),
    ).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Colours/ }).getAttribute("aria-current")).toBe("page");
  });

  it("marks the group that it is a part of, and no page", () => {
    const groups = [{ id: "components", title: "Components", count: 2 }];
    render(
      <VariableFinder within="components" groups={groups}>
        {null}
      </VariableFinder>,
    );
    const link = screen.getByRole("link", { name: /Components/ });
    expect(link.getAttribute("aria-current")).toBe("true");
  });

  it("looks through all groups, and says how many it found", async () => {
    draw();
    const field = screen.getByRole("searchbox", { name: "Find a variable" });
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "corners" } });
    expect(await screen.findByText("1 of 3")).toBeDefined();
    expect(screen.getByRole("heading", { name: "Shape" })).toBeDefined();
    expect(document.getElementById("found-radius")).not.toBeNull();
    fireEvent.change(field, { target: { value: "corners of cheese" } });
    fireEvent.click(await screen.findByRole("button", { name: "Show them all again" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Shape" })).toBeNull());
  });

  it("finds what the address asks for", async () => {
    history.replaceState(null, "", "/docs/variables/?q=--radius");
    draw();
    expect(await screen.findByText("1 of 3")).toBeDefined();
  });

  it("tells the value that a theme of the visitor's gives a variable here", async () => {
    draw();
    expect(screen.queryByText(/Here now/)).toBeNull();
    // Minified, ours is the same value.
    document.documentElement.style.setProperty("--primary", "oklch(.5 .2 265)");
    document.documentElement.style.setProperty("--border", "green");
    act(() => showTheme({ id: "theme-forest", title: "Forest", css: "" }));
    await waitFor(() => expect(screen.getAllByText(/Here now/)).toHaveLength(1));
    expect(screen.getByText("green")).toBeDefined();
  });
});

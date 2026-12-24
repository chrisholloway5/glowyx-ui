// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import type { VariableRow } from "./rows.ts";
import { VariableTiles } from "./variable-tiles";

afterEach(cleanup);

it("shows a fill with the text on it as they are while nobody sets them", () => {
  const rows: VariableRow[] = [
    ["selection", "color", "Behind marked text.", "var(--primary)"],
    ["selection-foreground", "color", "Marked text.", "var(--primary-foreground)"],
    ["placeholder", "color", "In an empty field.", "var(--muted-foreground)"],
  ];
  const group = { id: "roles", title: "Roles", lead: "", parts: [{ id: "", title: "", rows }] };
  render(<VariableTiles group={group} />);

  const links = screen.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href")?.split("#")[1])).toEqual([
    "selection",
    "placeholder",
  ]);
  const [selection, placeholder] = links.map((link) => link.firstElementChild);
  expect(selection?.textContent).toBe("Aa");
  expect(selection?.getAttribute("style")?.replaceAll(/\s/g, "")).toBe(
    "background:var(--selection,var(--primary));color:var(--selection-foreground,var(--primary-foreground));",
  );
  expect(placeholder?.textContent).toBe("");
});

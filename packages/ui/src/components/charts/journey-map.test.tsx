import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { JourneyMap, type JourneyMapProps } from "./journey-map.js";

const stages = [
  { id: "find", label: "Find", detail: "One evening" },
  { id: "book", label: "Book" },
  { id: "go", label: "Go" },
];
const lanes = [
  {
    id: "does",
    label: "Does",
    cells: { find: "Reads reviews", book: ["Fills in the form", "Pays"] },
  },
  { id: "thinks", label: "Thinks", cells: { find: " ", go: [] } },
  {
    id: "problems",
    label: "Problems",
    tone: "error" as const,
    cells: { book: "The form was lost" },
  },
];
const mood = {
  points: [
    { stage: "find", value: 1 },
    { stage: "book", value: -1, note: "the form was lost" },
    { stage: "book", value: 0 },
    { stage: "go", value: 1.6 },
  ],
};
const map = (props: Partial<JourneyMapProps> = {}) => (
  <JourneyMap stages={stages} lanes={lanes} label="Booking a trip" layout="table" {...props} />
);
const slots = (name: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="journey-map-${name}"]`));
/** What a screen reader gets of an element. */
const read = (element: Element) => {
  const copy = element.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return copy.textContent;
};

describe("JourneyMap", () => {
  it("is a table with stages as column headers and lanes as row headers", () => {
    render(map());
    expect(screen.getByRole("figure", { name: "Booking a trip" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Booking a trip" });
    const heads = (role: "columnheader" | "rowheader") =>
      within(table)
        .getAllByRole(role)
        .map((head) => read(head));
    expect(heads("columnheader")).toEqual(["FindOne evening", "Book", "Go"]);
    // A lane that says nothing is left out.
    expect(heads("rowheader")).toEqual(["Does", "Problems"]);
  });

  it("makes a list of several entries, and leaves an empty cell empty", () => {
    render(map());
    const [, does] = screen.getAllByRole("row");
    const [find, book, go] = within(does as HTMLElement).getAllByRole("cell");
    expect(within(find as HTMLElement).queryByRole("list")).toBeNull();
    expect(
      within(book as HTMLElement)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Fills in the form", "Pays"]);
    expect(go).toBeEmptyDOMElement();
  });

  it("says the mood in words, and hides the line", () => {
    render(map({ mood }));
    const row = screen.getByRole("row", { name: /^Feels/ });
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => read(cell)),
    ).toEqual(["Good", "Bad: the form was lostNeutral", "Very good"]);
    for (const plot of slots("plot")) expect(plot).toHaveAttribute("aria-hidden", "true");
    expect(slots("point")).toHaveLength(4);
    expect(slots("point")[1]?.style.insetInlineStart).toBe("25%");
  });

  it("puts the mood above all lanes, or below the one it names", () => {
    const names = () => screen.getAllByRole("rowheader").map((head) => head.textContent);
    const { rerender } = render(map({ mood }));
    expect(names()).toEqual(["Feels", "Does", "Problems"]);
    rerender(map({ mood: { ...mood, after: "does", label: "Mood" } }));
    expect(names()).toEqual(["Does", "Mood", "Problems"]);
    // Below the lanes before it, when the one it names has nothing to say.
    rerender(map({ mood: { ...mood, after: "thinks" } }));
    expect(names()).toEqual(["Does", "Feels", "Problems"]);
    rerender(map({ mood: { points: [{ stage: "nowhere", value: 1 }] } }));
    expect(names()).toEqual(["Does", "Problems"]);
  });

  it("speaks another language", () => {
    const moodLabels = ["Miserabel", "Schlecht", "Mittel", "Gut", "Großartig"] as const;
    render(map({ mood, moodLabels }));
    expect(slots("word").map((word) => word.textContent)).toEqual([
      "Gut",
      "Schlecht",
      "Mittel",
      "Großartig",
    ]);
  });

  it("becomes a section with a heading for each stage", () => {
    render(map({ mood, layout: "stages", headingLevel: 4, headTitle: "Ines, on her own" }));
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Ines, on her own")).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent),
    ).toEqual(["FindOne evening", "Book", "Go"]);
    // Lanes without a word at a stage aren't there.
    const lanesAt = slots("stage").map((stage) =>
      slots("lane-label", stage).map((label) => label.textContent),
    );
    expect(lanesAt).toEqual([["Feels", "Does"], ["Feels", "Does", "Problems"], ["Feels"]]);
  });

  it("has both in the page by itself, since a server knows no width", () => {
    const html = renderToString(map({ layout: "auto" }));
    expect(html).toContain("<table");
    expect(html).toContain("<h3");
  });

  it("picks a stage and lets go of it, by itself or as it is told", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(map({ onValueChange }));
    const book = () => screen.getByRole("button", { name: "Book" });
    expect(book()).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(book());
    expect(book()).toHaveAttribute("aria-pressed", "true");
    // The header and the cells below it.
    expect(document.querySelectorAll("[data-selected]")).toHaveLength(3);
    await userEvent.click(book());
    expect(onValueChange.mock.calls).toEqual([["book"], [null]]);
    rerender(map({ onValueChange, value: "go" }));
    await userEvent.click(book());
    expect(book()).toHaveAttribute("aria-pressed", "false");
    rerender(map({ value: "go", layout: "stages" }));
    expect(slots("stage")[2]).toHaveAttribute("data-selected");
  });

  it("has nothing to press when nothing can be picked", () => {
    render(map());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("prints four stages on a sheet, each with the names of the lanes", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, label: `Stage ${i}` }));
    const cells = Object.fromEntries(many.map(({ id }) => [id, `At ${id}`]));
    render(map({ stages: many, lanes: [{ id: "does", label: "Does", cells }] }));
    expect(screen.getAllByRole("table")).toHaveLength(1);
    act(() => void window.dispatchEvent(new Event("beforeprint")));
    const sheets = screen.getAllByRole("table");
    expect(sheets.map((sheet) => within(sheet).getAllByRole("columnheader").length)).toEqual([
      4, 2,
    ]);
    expect(screen.getAllByRole("rowheader", { name: "Does" })).toHaveLength(2);
    act(() => void window.dispatchEvent(new Event("afterprint")));
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("says that there is nothing, or that it loads", () => {
    const { rerender } = render(map({ stages: [], emptyLabel: "No stages yet" }));
    expect(screen.getByText("No stages yet")).toBeInTheDocument();
    rerender(map({ stages: [], loading: true }));
    expect(screen.getByText("Loading")).toBeInTheDocument();
  });
});

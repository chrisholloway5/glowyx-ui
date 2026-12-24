import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CauseDiagram, type CauseDiagramProps, type CauseGroup } from "./cause-diagram.js";

const causes: CauseGroup[] = [
  {
    id: "people",
    label: "People",
    items: ["New packers", { label: "Sick leave", items: ["Flu"] }],
  },
  { id: "stock", label: "Stock", items: [{ label: "Wrong counts", mark: "ruled-out" }] },
  { id: "carrier", label: "Carrier", items: [] },
];
const diagram = (props: Partial<CauseDiagramProps> = {}) => (
  <CauseDiagram problem="Orders arrive late" causes={causes} {...props} />
);
const groups = () => [...document.querySelectorAll<HTMLElement>("[data-slot=cause-diagram-group]")];
const places = () =>
  groups().map((group) => group.style.getPropertyValue("--glowyx-cause-diagram-place"));
const body = () =>
  document.querySelector<HTMLElement>("[data-slot=cause-diagram-body]") as HTMLElement;
const many = (count: number, items: CauseGroup["items"] = ["One"]) =>
  Array.from({ length: count }, (_, i) => ({ id: `${i}`, label: `Group ${i}`, items }));

describe("CauseDiagram", () => {
  it("is a figure named by its problem, with one nested list that is read once", () => {
    render(diagram());
    const figure = screen.getByRole("figure", { name: "Orders arrive late" });
    expect(figure.textContent).toBe(
      "Orders arrive latePeopleNew packersSick leaveFluStockWrong countsRuled outCarrier",
    );
    const [outer] = within(figure).getAllByRole("list");
    expect(outer?.children).toHaveLength(3);
    expect(screen.getByText("Flu").closest("ul")?.closest("li")).toHaveTextContent("Sick leave");
  });

  it("keeps a group without causes, and makes no empty list of it", () => {
    render(diagram());
    expect(groups()[2]).toHaveTextContent("Carrier");
    expect(groups()[2]?.querySelector("ul")).toBeNull();
  });

  it("puts groups above and below by turns, and more than six on a second spine", () => {
    const { rerender } = render(diagram({ causes: many(5) }));
    expect(places()).toEqual(["1 / 1", "2 / 1", "1 / 2", "2 / 2", "1 / 3"]);
    expect(document.querySelector("[data-slot=cause-diagram-trunk]")).toBeNull();
    rerender(diagram({ causes: many(8) }));
    // Four and four, not six and two.
    expect(places()).toEqual([
      "1 / 1",
      "2 / 1",
      "1 / 2",
      "2 / 2",
      "3 / 1",
      "4 / 1",
      "3 / 2",
      "4 / 2",
    ]);
    expect(document.querySelector("[data-slot=cause-diagram-trunk]")).toBeInTheDocument();
  });

  it("shares groups out evenly, and sets a short spine beside the problem, which it has to reach", () => {
    const { rerender } = render(diagram({ causes: many(9) }));
    const nine = places();
    expect(nine.slice(0, 5)).toEqual(["1 / 1", "2 / 1", "1 / 2", "2 / 2", "1 / 3"]);
    // Two columns under three: they are the second and the third.
    expect(nine.slice(5)).toEqual(["3 / 2", "4 / 2", "3 / 3", "4 / 3"]);
    rerender(diagram({ causes: many(9), side: "start" }));
    expect(places().slice(5)).toEqual(["3 / 1", "4 / 1", "3 / 2", "4 / 2"]);
    rerender(diagram({ causes: many(13) }));
    expect(places().map((place) => Math.ceil(Number(place[0]) / 2))).toEqual([
      1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3,
    ]);
  });

  it("leans less where a group is high, so that it doesn't reach far out", () => {
    const lean = () =>
      Number.parseFloat(body().style.getPropertyValue("--glowyx-cause-diagram-angle"));
    const reach = () =>
      Number.parseFloat(body().style.getPropertyValue("--glowyx-cause-diagram-reach"));
    const { rerender } = render(diagram({ causes: many(2) }));
    expect(lean()).toBeCloseTo(17.7, 1);
    rerender(diagram({ causes: many(2, Array(20).fill("A cause that takes more than one line")) }));
    expect(lean()).toBeLessThan(6);
    expect(reach()).toBeLessThanOrEqual(5);
  });

  it("draws the same markup for each layout, but for the container that asks for the spine", () => {
    const place = () => document.querySelector("[data-slot=cause-diagram-place]");
    const { rerender } = render(diagram({ layout: "list" }));
    const list = place()?.innerHTML;
    expect(place()).not.toHaveClass("@container/causes");
    rerender(diagram());
    expect(place()).toHaveClass("@container/causes");
    expect(place()?.innerHTML).toBe(list);
  });

  it("picks a cause and lets go of it, by its id or its text", async () => {
    const onValueChange = vi.fn();
    render(
      diagram({
        causes: [{ id: "a", label: "A", items: ["Rain", { id: "wind-2", label: "Wind" }] }],
        onValueChange,
      }),
    );
    const wind = screen.getByRole("button", { name: "Wind" });
    await userEvent.click(wind);
    expect(onValueChange).toHaveBeenLastCalledWith("wind-2");
    expect(wind).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Rain" }));
    expect(onValueChange).toHaveBeenLastCalledWith("Rain");
    expect(wind).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(screen.getByRole("button", { name: "Rain" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("follows a value that is held elsewhere", async () => {
    render(diagram({ value: "New packers" }));
    await userEvent.click(screen.getByRole("button", { name: "Sick leave" }));
    expect(screen.getByRole("button", { name: "New packers" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("has no buttons where nothing can be picked, and says marks in other words", () => {
    render(diagram({ markLabels: { "ruled-out": "Ausgeschlossen" } }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Ausgeschlossen")).toBeInTheDocument();
  });

  it("makes the problem a heading when asked", () => {
    render(diagram({ headingLevel: 3 }));
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Orders arrive late");
  });

  it("says that there is nothing, and is drawn whole on a server", () => {
    render(diagram({ causes: [], emptyLabel: "No causes yet" }));
    expect(screen.getByRole("figure")).toHaveTextContent("No causes yet");
    expect(renderToString(diagram())).toContain("Sick leave");
  });
});

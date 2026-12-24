import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { WaffleChart, type WaffleChartProps } from "./waffle-chart.js";

interface Source {
  source: string;
  power: number | null;
}

const sources: Source[] = [
  { source: "Wind", power: 420 },
  { source: "Solar", power: 310 },
  { source: "Gas", power: 270 },
];

function Energy(props: Partial<WaffleChartProps<Source>>) {
  return (
    <WaffleChart
      data={sources}
      index="source"
      series={{ key: "power", label: "Power" }}
      label="Energy by source"
      locale="en-US"
      {...(props as object)}
    />
  );
}

const all = (slot: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot=waffle-chart-${slot}]`));
const cellsIn = (part: Element | undefined) => part?.querySelectorAll("use").length ?? 0;
const counts = () => all("part").map(cellsIn);
const rest = () => cellsIn(all("rest")[0]);
const legend = () =>
  all("row").map((row) => Array.from(row.children, (cell) => cell.textContent).join(" "));
const words = () => all("description")[0]?.textContent;
const dimmed = () => all("part").map((part) => part.hasAttribute("data-dimmed"));
/** Puts the drawing at 0, 0 with 10px for each cell, and answers how to point at one of them. */
const measured = () => {
  const svg = all("svg")[0] as HTMLElement;
  const [, , width = 0, height = 0] = (svg.getAttribute("viewBox") ?? "").split(" ").map(Number);
  svg.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
  return {
    svg,
    at: (column: number, row: number) => ({
      clientX: column * 10 + 5,
      clientY: height - row * 10 - 5,
    }),
  };
};

describe("WaffleChart", () => {
  it("gives out a hundred squares, and lists each part", () => {
    render(<Energy />);
    expect(counts()).toEqual([42, 31, 27]);
    expect(rest()).toBe(0);
    expect(legend()).toEqual(["Wind 420 42%", "Solar 310 31%", "Gas 270 27%"]);
    expect(words()).toBe("Wind is the largest part: 420, 42%.");
  });

  it("draws every square from one symbol", () => {
    render(<Energy cells={400} columns={20} />);
    expect(document.querySelectorAll("symbol")).toHaveLength(1);
    const uses = Array.from(document.querySelectorAll("use"));
    expect(uses).toHaveLength(400);
    const id = document.querySelector("symbol")?.id;
    expect(id).toMatch(/^[\w-]+$/);
    expect(new Set(uses.map((use) => use.getAttribute("href")))).toEqual(new Set([`#${id}`]));
  });

  it("shows a tiny part as one square and says that it is less", () => {
    render(
      <Energy
        data={[
          { source: "Wind", power: 9990 },
          { source: "Solar", power: 2 },
        ]}
      />,
    );
    expect(counts()).toEqual([99, 1]);
    expect(legend()[1]).toBe("Solar 2 <1%");
  });

  it("mutes the rest of a total", () => {
    render(<Energy data={[{ source: "Raised", power: 31 }]} total={100} />);
    expect(counts()).toEqual([31]);
    expect(rest()).toBe(69);
    expect(words()).toBe("31 of 100");
    expect(legend()).toEqual(["Raised 31 31%"]);
  });

  it("fills every square past the total and tells the true figures", () => {
    render(<Energy data={[{ source: "Raised", power: 130 }]} total={100} />);
    expect(counts()).toEqual([100]);
    expect(rest()).toBe(0);
    expect(words()).toBe("130 of 100");
    expect(legend()).toEqual(["Raised 130 130%"]);
  });

  it("fills from the bottom row up, or column by column", () => {
    const places = () =>
      Array.from(document.querySelectorAll("use"), (use) => [
        Math.floor(Number(use.getAttribute("x")) / 10),
        Math.floor(Number(use.getAttribute("y")) / 10),
      ]);
    const { rerender } = render(<Energy cells={40} />);
    expect(places().slice(0, 2)).toEqual([
      [0, 3],
      [1, 3],
    ]);
    expect(places()[10]).toEqual([0, 2]);
    rerender(<Energy cells={40} direction="columns" />);
    expect(places().slice(0, 5)).toEqual([
      [0, 3],
      [0, 2],
      [0, 1],
      [0, 0],
      [1, 3],
    ]);
  });

  it("leaves no empty column when columns fill unevenly", () => {
    render(<Energy cells={12} columns={5} direction="columns" />);
    expect(all("svg")[0]).toHaveAttribute("viewBox", "0 0 40 30");
    expect(document.querySelectorAll("use")).toHaveLength(12);
  });

  it("draws circles, or an icon", () => {
    const { rerender } = render(<Energy mark="circle" />);
    expect(all("shape")[0]?.style.getPropertyValue("rx")).toBe("5px");
    rerender(<Energy mark={<svg data-testid="person" />} cells={10} />);
    expect(screen.getAllByTestId("person")).toHaveLength(1);
    expect(all("shape")).toHaveLength(0);
    expect(counts()).toEqual([4, 3, 3]);
  });

  it.runIf(hasServerComponents)("draws an icon from a server component", async () => {
    render(<Energy mark={await fromServer(<svg data-testid="person" />)} cells={10} />);
    expect(screen.getByTestId("person")).toHaveAttribute("width", "100%");
  });

  it("merges the smallest of more than eight parts", () => {
    render(
      <Energy
        data={Array.from({ length: 10 }, (_, i) => ({ source: `S${i}`, power: 100 - i }))}
        otherLabel="The others"
      />,
    );
    expect(all("part")).toHaveLength(9);
    expect(legend().at(-1)).toBe("The others 183 19%");
    const colours = all("part").map((part) => part.style.getPropertyValue("--chart-color"));
    expect(new Set(colours).size).toBe(9);
  });

  it("lists what has no square: zero, negative and missing values", () => {
    render(
      <Energy
        data={[
          { source: "Wind", power: 10 },
          { source: "Solar", power: 0 },
          { source: "Gas", power: -4 },
          { source: "Coal", power: null },
        ]}
      />,
    );
    expect(counts()).toEqual([100]);
    expect(legend()).toEqual(["Wind 10 100%", "Solar 0 ", "Gas -4 ", "Coal No data "]);
  });

  it("is all muted when nothing is there yet, and says so without any value", () => {
    const { rerender } = render(<Energy data={[{ source: "Raised", power: 0 }]} total={50} />);
    expect(rest()).toBe(100);
    rerender(<Energy data={[]} emptyLabel="Nothing yet" />);
    expect(document.querySelector("svg")).toBeNull();
    expect(screen.getByRole("figure")).toHaveTextContent("Nothing yet");
  });

  it("keeps odd numbers of cells and columns in order", () => {
    render(<Energy cells={0} columns={-3} />);
    expect(document.querySelectorAll("use")).toHaveLength(1);
  });

  it("says what a square stands for", () => {
    render(<Energy unitLabel="Each square is 1%" />);
    expect(screen.getByText("Each square is 1%")).toBeVisible();
  });

  it("has a table for screen readers without the legend", () => {
    render(<Energy legend="none" />);
    const table = screen.getByRole("table", { name: "Energy by source" });
    expect(table).toHaveTextContent("Solar31031%");
    expect(table).toHaveTextContent("Total1,000");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the part that is pointed at, across the gaps", () => {
    render(<Energy />);
    const { svg, at } = measured();
    fireEvent.pointerMove(svg, at(2, 4));
    expect(dimmed()).toEqual([true, false, true]);
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent("Solar");
    fireEvent.pointerLeave(svg);
    expect(dimmed()).toEqual([false, false, false]);
    expect(document.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });

  it("has nothing to say of the rest", () => {
    render(<Energy total={2000} />);
    const { svg, at } = measured();
    fireEvent.pointerMove(svg, at(9, 9));
    expect(document.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });

  it("picks a part by its name or its squares, and lets go of it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Energy onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Solar" }));
    expect(onValueChange).toHaveBeenLastCalledWith("Solar");
    expect(screen.getByRole("button", { name: "Solar" })).toHaveAttribute("aria-pressed", "true");
    const { svg, at } = measured();
    fireEvent.click(svg, at(0, 0));
    expect(onValueChange).toHaveBeenLastCalledWith("Wind");
    fireEvent.click(svg, at(0, 0));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("shows a value that it is given, without buttons", () => {
    render(<Energy value="Gas" />);
    expect(dimmed()).toEqual([true, true, false]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("passes on its ref and its props", () => {
    const ref = createRef<HTMLElement>();
    render(
      <WaffleChart
        ref={ref}
        className="mine"
        id="energy"
        data={sources}
        index="source"
        series={{ key: "power", label: "Power" }}
        label="Energy by source"
      />,
    );
    expect(ref.current).toBe(screen.getByRole("figure", { name: "Energy by source" }));
    expect(ref.current).toHaveClass("mine");
    expect(ref.current).toHaveAttribute("id", "energy");
  });

  it("is finished on the server", () => {
    const html = renderToString(<Energy />);
    expect(html.match(/<use /g)).toHaveLength(100);
    expect(html).toContain("42%");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Energy defaultValue="Wind" unitLabel="Each square is 1%" />
        <Energy label="Alone" legend="none" />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { chartColors } from "../../lib/chart-utils.js";
import { DonutChart, type DonutChartProps } from "./donut-chart.js";

interface Source {
  source: string;
  visits: number | null;
}

const sources: Source[] = [
  { source: "Search", visits: 4200 },
  { source: "Direct", visits: 2600 },
  { source: "Social", visits: 1500 },
  { source: "Email", visits: 700 },
];

function Sources(props: Partial<DonutChartProps<Source>>) {
  return (
    <DonutChart
      data={sources}
      index="source"
      series={{ key: "visits", label: "Visits" }}
      label="Traffic sources"
      locale="en-US"
      {...props}
    />
  );
}

/** Rows named A, B, C… with these values. */
const rowsOf = (values: (number | null)[]): Source[] =>
  values.map((visits, i) => ({ source: String.fromCharCode(65 + i), visits }));

/** Eight rows out of order: the five largest are A, C, D, E and F, and the rest add up to 12. */
const eight = rowsOf([30, 5, 25, 10, 8, 15, 4, 3]);

const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`));
const centre = () => document.querySelector("[data-slot=donut-chart-center]") as HTMLElement;
/** Each legend row as it reads: name, value and share. */
const legend = () =>
  all("donut-chart-row").map((row) => Array.from(row.children, (cell) => cell.textContent));
const legendRow = (name: string) =>
  screen.getByRole("rowheader", { name }).closest("tr") as HTMLElement;
const coloursOf = (slot: string) =>
  all(slot).map((mark) => mark.style.getPropertyValue("--chart-color"));
const dimmed = () => all("donut-chart-segment").map((mark) => mark.hasAttribute("data-dimmed"));
const slotsOf = (root: Element) =>
  Array.from(root.querySelectorAll("[data-slot]")).map((el) => el.getAttribute("data-slot"));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DonutChart", () => {
  it("is a figure whose legend is a table of every value and share", () => {
    render(<Sources />);
    const figure = screen.getByRole("figure", { name: "Traffic sources" });
    const table = within(figure).getByRole("table", { name: "Traffic sources" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["source", "Visits", "Share"]);
    for (const header of within(table).getAllByRole("columnheader"))
      expect(header, header.textContent ?? "").toHaveAttribute("scope", "col");
    for (const { source } of sources) {
      expect(within(table).getByRole("rowheader", { name: source })).toHaveAttribute(
        "scope",
        "row",
      );
    }
    expect(legend()).toEqual([
      ["Search", "4,200", "47%"],
      ["Direct", "2,600", "29%"],
      ["Social", "1,500", "16%"],
      ["Email", "700", "8%"],
    ]);
    // The footer gives the total that the centre shows.
    const footer = within(table).getByRole("rowheader", { name: "Total" }).closest("tr");
    expect(within(footer as HTMLElement).getAllByRole("cell")[0]).toHaveTextContent("9,000");
  });

  it("reads its header and footer rows without showing them, and keeps them rows", () => {
    render(<Sources />);
    const table = screen.getByRole<HTMLTableElement>("table");
    for (const row of [table.querySelector("thead tr"), table.querySelector("tfoot tr")]) {
      expect(row).not.toHaveClass("sr-only");
      for (const cell of Array.from(row?.children ?? [])) {
        expect(cell).toHaveClass("p-0");
        if (cell.textContent) expect(cell.firstElementChild).toHaveClass("sr-only");
      }
    }
    for (const part of [table, table.tHead, table.tFoot]) expect(part).not.toHaveClass("sr-only");
  });

  it("is named by aria-labelledby when the caller gives one", () => {
    render(
      <>
        <h2 id="t">Where visits come from</h2>
        <Sources aria-labelledby="t" />
      </>,
    );
    expect(screen.getByRole("figure", { name: "Where visits come from" })).toBeInTheDocument();
  });

  it("describes the figure only when there is a description and data", () => {
    const { rerender } = render(<Sources />);
    const figure = () => screen.getByRole("figure", { name: "Traffic sources" });
    expect(figure()).not.toHaveAttribute("aria-describedby");
    rerender(<Sources description="Search brings almost half of all visits." />);
    expect(figure()).toHaveAccessibleDescription("Search brings almost half of all visits.");
    rerender(<Sources description="Search brings almost half of all visits." data={[]} />);
    expect(figure()).not.toHaveAttribute("aria-describedby");
    expect(all("donut-chart-description")).toHaveLength(0);
  });

  it("hides the ring, its centre and the swatches from assistive tech", () => {
    render(<Sources />);
    for (const mark of [
      ...all("donut-chart-svg"),
      ...all("donut-chart-center"),
      ...all("donut-chart-swatch"),
    ]) {
      expect(mark).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("rounds shares to add up to 100%", () => {
    render(<Sources data={rowsOf([1, 1, 1])} />);
    expect(legend().map((row) => row[2])).toEqual(["34%", "33%", "33%"]);
  });

  it("draws the segments end to end in the legend's order, a unit apart", () => {
    render(<Sources data={rowsOf([1, 1, 2])} />);
    // 2π × 41 is 257.611 units round, so the arcs are 64.403, 64.403 and 128.805, each less its gap.
    const expected = [
      { length: 63.403, offset: 0 },
      { length: 63.403, offset: -64.403 },
      { length: 127.805, offset: -128.805 },
    ];
    const segments = all("donut-chart-segment");
    expect(segments).toHaveLength(3);
    for (const [i, segment] of segments.entries()) {
      const { length, offset } = expected[i] as (typeof expected)[number];
      expect(segment).toHaveAttribute("r", "41");
      expect(segment).toHaveAttribute("stroke-width", "18");
      const [dash, rest] = segment.style
        .getPropertyValue("stroke-dasharray")
        .split(" ")
        .map(Number) as [number, number];
      expect(dash).toBeCloseTo(length, 2);
      // One dash a turn: the dash and the space after it go once round the ring.
      expect(dash + rest).toBeCloseTo(257.611, 2);
      expect(Number(segment.style.getPropertyValue("stroke-dashoffset"))).toBeCloseTo(offset, 2);
    }
  });

  it("draws every positive value, however small its share", () => {
    // The last two are 0.38% and 0.29% of the total: arcs of 0.98 and 0.75 units, no longer than the gap after them.
    for (const values of [
      [98420, 910, 380, 290],
      [1e12, 1, 1, 1e-6],
    ]) {
      const { unmount } = render(<Sources data={rowsOf(values)} />);
      const arcs = all("donut-chart-segment").map((segment) => ({
        length: Number.parseFloat(segment.style.getPropertyValue("stroke-dasharray")),
        start: -Number(segment.style.getPropertyValue("stroke-dashoffset")),
      }));
      expect(arcs).toHaveLength(4);
      for (const [i, { length, start }] of arcs.entries()) {
        // Close to a unit, as long as the gap. The segments still run end to end, a unit apart.
        expect(length).toBeGreaterThan(0.95);
        expect(start + length + 1).toBeCloseTo(arcs[i + 1]?.start ?? 2 * Math.PI * 41, 1);
      }
      // The smallest is drawn no larger than that, and its share is still the true one.
      expect(arcs.at(-1)?.length).toBeLessThan(1.05);
      expect(legend().at(-1)?.[2]).toBe("0%");
      unmount();
    }
  });

  it("draws every one of more segments than the ring has gaps for", () => {
    const data = Array.from({ length: 258 }, (_, i) => ({ source: `Source ${i}`, visits: 1 }));
    render(
      <DonutChart
        data={data}
        index="source"
        series={{ key: "visits", label: "Visits" }}
        label="Traffic"
        maxSegments={258}
      />,
    );
    const lengths = Array.from(
      document.querySelectorAll<SVGCircleElement>("[data-slot=donut-chart-segment]"),
      (segment) => Number.parseFloat(segment.style.strokeDasharray),
    );
    expect(lengths).toHaveLength(258);
    expect(Math.min(...lengths)).toBeGreaterThan(0.4);
  });

  it("colours the segments in order, each like its swatch", () => {
    const { rerender } = render(<Sources />);
    expect(coloursOf("donut-chart-segment")).toEqual([
      "var(--chart-1, oklch(0.5 0.22 265))",
      "var(--chart-2, oklch(0.59 0.17 38))",
      "var(--chart-3, oklch(0.65 0.13 82))",
      "var(--chart-4, oklch(0.6 0.09 195))",
    ]);
    expect(coloursOf("donut-chart-swatch")).toEqual(coloursOf("donut-chart-segment"));

    // An empty list is no list at all.
    rerender(<Sources colors={[]} />);
    expect(coloursOf("donut-chart-segment")[0]).toBe("var(--chart-1, oklch(0.5 0.22 265))");
  });

  it("keeps each row's colour when another row isn't drawn", () => {
    // A colour for each status: the failed tests stay red on a day when none passed.
    const colors = ["green", "red", "grey"];
    const { rerender } = render(<Sources colors={colors} data={rowsOf([12, 3, 1])} />);
    expect(coloursOf("donut-chart-segment")).toEqual(["green", "red", "grey"]);
    for (const passed of [0, -12, null]) {
      rerender(<Sources colors={colors} data={rowsOf([passed, 3, 1])} />);
      expect(coloursOf("donut-chart-segment")).toEqual(["red", "grey"]);
      expect(coloursOf("donut-chart-swatch")).toEqual(["", "red", "grey"]);
    }
    // The default colours do the same while there is one for every row.
    rerender(<Sources data={rowsOf([4200, 0, 1500, 700])} />);
    expect(coloursOf("donut-chart-segment")).toEqual([
      chartColors[0],
      chartColors[2],
      chartColors[3],
    ]);
    // So do rows left on the ring when the others merge.
    const each = ["a", "b", "c", "d", "e", "f", "g", "h"];
    rerender(<Sources data={eight} colors={each} />);
    expect(coloursOf("donut-chart-segment")).toEqual([
      "a",
      "c",
      "d",
      "e",
      "f",
      "var(--muted-foreground)",
    ]);
  });

  it("never draws two neighbours in one colour when the list starts again", () => {
    const { rerender } = render(<Sources colors={["red", "var(--brand)", "blue"]} />);
    // The fourth segment meets the first one, so it takes the second colour.
    expect(coloursOf("donut-chart-segment")).toEqual([
      "red",
      "var(--brand)",
      "blue",
      "var(--brand)",
    ]);
    expect(coloursOf("donut-chart-swatch")).toEqual(coloursOf("donut-chart-segment"));
    for (let count = 2; count <= 16; count++) {
      rerender(<Sources data={rowsOf(Array(count).fill(1))} maxSegments={count} />);
      const colours = coloursOf("donut-chart-segment");
      expect(colours).toHaveLength(count);
      expect(colours.filter((colour, i) => colour === colours.at(i - 1))).toEqual([]);
    }
    // Other lies between the last colour and the first, so there the list just starts again.
    rerender(<Sources data={rowsOf([9, 8, 7, 6, 5, 4, 1, 1])} maxSegments={6} />);
    expect(coloursOf("donut-chart-segment")).toEqual([
      ...chartColors,
      chartColors[0],
      "var(--muted-foreground)",
    ]);
  });

  it("gives a list of colours shorter than the data to the segments as drawn", () => {
    // Five colours for the five of eight rows that are drawn: none is used twice.
    const { rerender } = render(<Sources data={eight} colors={["a", "b", "c", "d", "e"]} />);
    expect(coloursOf("donut-chart-segment")).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "var(--muted-foreground)",
    ]);

    // A segment on its own has no neighbour to differ from.
    rerender(<Sources data={rowsOf([0, 5, null])} colors={["a", "b"]} />);
    expect(coloursOf("donut-chart-segment")).toEqual(["a"]);
  });

  it("merges the smallest segments into Other past maxSegments", () => {
    const { rerender } = render(<Sources data={eight} />);
    expect(legend()).toEqual([
      ["A", "30", "30%"],
      ["C", "25", "25%"],
      ["D", "10", "10%"],
      ["E", "8", "8%"],
      ["F", "15", "15%"],
      ["Other", "12", "12%"],
    ]);
    expect(coloursOf("donut-chart-segment")).toHaveLength(6);
    expect(coloursOf("donut-chart-segment").at(-1)).toBe("var(--muted-foreground)");
    expect(coloursOf("donut-chart-swatch").at(-1)).toBe("var(--muted-foreground)");
    expect(centre()).toHaveTextContent("100");

    rerender(<Sources data={eight} otherLabel="Everything else" />);
    expect(legend().at(-1)?.[0]).toBe("Everything else");

    rerender(<Sources data={eight} maxSegments={8} />);
    expect(legend().map((row) => row[0])).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);
    expect(coloursOf("donut-chart-segment")).not.toContain("var(--muted-foreground)");
  });

  it("keeps the earlier of two equal rows, and puts Other after the rows that aren't drawn", () => {
    const { rerender } = render(<Sources data={rowsOf([5, 5, 5, 0])} maxSegments={2} />);
    expect(legend().map((row) => row[0])).toEqual(["A", "B", "D", "C"]);
    rerender(<Sources data={rowsOf([5, 5, 5, 0, 5])} maxSegments={2} />);
    expect(legend().map((row) => row[0])).toEqual(["A", "B", "D", "Other"]);
    // With nothing kept, everything is Other: one full ring.
    for (const maxSegments of [0, -1]) {
      rerender(<Sources data={rowsOf([5, 5, 5])} maxSegments={maxSegments} />);
      expect(legend()).toEqual([["Other", "15", "100%"]]);
    }
  });

  it("names a single row over maxSegments, because Other would hide it", () => {
    const data = rowsOf([30, 3, 25, 10, 8, 15]);
    const { rerender } = render(<Sources data={data} />);
    expect(legend().map((row) => row[0])).toEqual(["A", "C", "D", "E", "F", "B"]);
    expect(legend().at(-1)).toEqual(["B", "3", "3%"]);
    // The five default colours have none left for it.
    expect(coloursOf("donut-chart-segment")).toEqual([...chartColors, "var(--muted-foreground)"]);
    // A colour of its own it keeps.
    rerender(<Sources data={data} colors={["a", "b", "c", "d", "e", "f"]} />);
    expect(coloursOf("donut-chart-segment")).toEqual(["a", "c", "d", "e", "f", "b"]);
  });

  it("lists a zero, negative or missing value without drawing it", () => {
    const data = rowsOf([0, 10, -5, null, 30]);
    const { rerender } = render(<Sources data={data} />);
    expect(legend()).toEqual([
      ["A", "0", ""],
      ["B", "10", "25%"],
      ["C", "-5", ""],
      ["D", "No data", ""],
      ["E", "30", "75%"],
    ]);
    // Two segments, in their rows' colours; a row with no segment has no colour to match.
    const [, second, , , fifth] = chartColors;
    expect(coloursOf("donut-chart-segment")).toEqual([second, fifth]);
    expect(coloursOf("donut-chart-swatch")).toEqual(["", second, "", "", fifth]);
    // In forced colours a swatch is only its border, so one with no segment to match isn't drawn at all.
    expect(all("donut-chart-swatch").map((mark) => mark.classList.contains("invisible"))).toEqual([
      true,
      false,
      true,
      true,
      false,
    ]);
    // The total is what the ring draws.
    expect(centre()).toHaveTextContent("40");
    rerender(<Sources data={data} noValueLabel="Not counted" />);
    expect(legend()[3]).toEqual(["D", "Not counted", ""]);
  });

  it("lists values that are all zero, with an empty ring and a total of 0", () => {
    render(<Sources data={rowsOf([0, 0])} />);
    expect(legend()).toEqual([
      ["A", "0", ""],
      ["B", "0", ""],
    ]);
    expect(all("donut-chart-segment")).toHaveLength(0);
    expect(centre()).toHaveTextContent("0Total");
  });

  it("shows the total in the centre", () => {
    const { rerender } = render(<Sources />);
    expect(centre()).toHaveTextContent("9,000");
    expect(centre()).toHaveTextContent("Total");
    rerender(<Sources totalLabel="All visits" />);
    expect(centre()).toHaveTextContent("All visits");
    expect(screen.getByRole("rowheader", { name: "All visits" })).toBeInTheDocument();
  });

  it("shows a hovered row's label and share in the centre, and dims the others", () => {
    render(<Sources />);
    expect(dimmed()).toEqual([false, false, false, false]);
    fireEvent.pointerEnter(legendRow("Social"));
    expect(centre()).toHaveTextContent("Social");
    expect(centre()).toHaveTextContent("16%");
    expect(centre()).not.toHaveTextContent("9,000");
    expect(dimmed()).toEqual([true, true, false, true]);
    fireEvent.pointerLeave(legendRow("Social"));
    expect(centre()).toHaveTextContent("9,000");
    expect(centre()).toHaveTextContent("Total");
    expect(dimmed()).toEqual([false, false, false, false]);
  });

  it("does the same for a hovered segment, Other included", () => {
    render(<Sources data={eight} />);
    const other = all("donut-chart-segment").at(-1) as HTMLElement;
    fireEvent.pointerEnter(other);
    expect(centre()).toHaveTextContent("Other");
    expect(centre()).toHaveTextContent("12%");
    expect(dimmed()).toEqual([true, true, true, true, true, false]);
    fireEvent.pointerLeave(other);
    expect(centre()).toHaveTextContent("Total");
  });

  it("keeps the total in the centre over a row that isn't drawn", () => {
    render(<Sources data={rowsOf([10, 0, 30])} />);
    fireEvent.pointerEnter(legendRow("B"));
    expect(centre()).toHaveTextContent("40");
    expect(centre()).toHaveTextContent("Total");
    expect(dimmed()).toEqual([false, false]);
  });

  it("goes back to the total when the hovered row leaves the data, and stays there when it returns", () => {
    const { rerender } = render(<Sources />);
    fireEvent.pointerEnter(legendRow("Email"));
    // A new copy of the same rows, as an inline array is on every render, changes nothing.
    rerender(<Sources data={[...sources]} />);
    expect(centre()).toHaveTextContent("Email");
    // A removed row fires no pointerleave.
    rerender(<Sources data={sources.slice(0, 2)} />);
    expect(centre()).toHaveTextContent("6,800");
    expect(centre()).toHaveTextContent("Total");
    expect(dimmed()).toEqual([false, false]);
    rerender(<Sources />);
    expect(centre()).toHaveTextContent("9,000");
    expect(dimmed()).toEqual([false, false, false, false]);
  });

  it("draws a full ring for one row, and emptyLabel for none", () => {
    const { rerender } = render(<Sources data={rowsOf([7])} />);
    const segments = all("donut-chart-segment");
    expect(segments).toHaveLength(1);
    expect(
      Number.parseFloat(segments[0]?.style.getPropertyValue("stroke-dasharray") ?? ""),
    ).toBeCloseTo(2 * Math.PI * 41, 2);
    expect(legend()).toEqual([["A", "7", "100%"]]);

    // No rows, and rows with no value at all, are both no data.
    for (const data of [[], rowsOf([null, null])]) {
      rerender(<Sources data={data} />);
      expect(screen.getByRole("figure", { name: "Traffic sources" })).toHaveTextContent(
        /^No data$/,
      );
      expect(screen.queryByRole("table")).toBeNull();
      expect(all("donut-chart-ring")).toHaveLength(0);
    }
    rerender(<Sources data={[]} emptyLabel="Nothing yet" />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("renames the headers of its legend", () => {
    render(<Sources indexLabel="Source" shareLabel="Part" />);
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Source",
      "Visits",
      "Part",
    ]);
  });

  it("formats values and shares in the given format and locale", () => {
    render(
      <Sources
        locale="de-DE"
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />,
    );
    expect(legendRow("Search")).toHaveTextContent("4.200 €");
    expect(legendRow("Search")).toHaveTextContent("47 %");
    expect(centre()).toHaveTextContent("9.000 €");
  });

  it("only takes a number field as its series key", () => {
    render(
      <DonutChart
        data={[{ source: "Search", visits: 3 }]}
        index="source"
        // @ts-expect-error "source" holds strings
        series={{ key: "source", label: "Source" }}
        label="x"
      />,
    );
  });

  it("only takes a text or number field as its index, and leaves a missing name empty", () => {
    const data: { at: Date; source?: string; visits: number }[] = [{ at: new Date(0), visits: 3 }];
    const props = { data, series: { key: "visits", label: "Visits" } as const, label: "x" };
    const { container } = render(<DonutChart {...props} index="source" />);
    expect(container).not.toHaveTextContent("undefined");
    // @ts-expect-error "at" holds dates
    render(<DonutChart {...props} index="at" />);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <DonutChart
        ref={ref}
        className="min-w-40"
        data={sources}
        index="source"
        series={{ key: "visits", label: "Visits" }}
        label="Traffic sources"
      />,
    );
    const figure = screen.getByRole("figure", { name: "Traffic sources" });
    expect(figure).toHaveClass("relative", "@container", "min-w-40");
    expect(figure).not.toHaveClass("min-w-0");
    expect(ref.current).toBe(figure);
  });

  it("puts data-slot on every part", () => {
    const { container, rerender } = render(<Sources description="Mostly search." />);
    const row = [
      "donut-chart-row",
      "donut-chart-row-header",
      "donut-chart-name",
      "donut-chart-swatch",
      "donut-chart-label",
      "donut-chart-value",
      "donut-chart-value-text",
      "donut-chart-share",
    ];
    expect(slotsOf(container)).toEqual([
      "donut-chart",
      "donut-chart-body",
      "donut-chart-ring",
      "donut-chart-svg",
      "donut-chart-segment",
      "donut-chart-segment",
      "donut-chart-segment",
      "donut-chart-segment",
      "donut-chart-center",
      "donut-chart-center-value",
      "donut-chart-center-label",
      "donut-chart-legend",
      "donut-chart-caption",
      ...Array(3).fill(["donut-chart-head", "donut-chart-head-text"]).flat(),
      ...row,
      ...row,
      ...row,
      ...row,
      ...Array(2).fill(["donut-chart-foot", "donut-chart-foot-text"]).flat(),
      "donut-chart-foot",
      "donut-chart-description",
    ]);
    rerender(<Sources description="Mostly search." data={[]} />);
    expect(slotsOf(container)).toEqual(["donut-chart", "donut-chart-body"]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Sources locale={undefined} />);
    expect(html).toContain("<figure");
    expect(html).toContain("<table");
    for (const text of ["Search", "4,200", "47%", "9,000"]) expect(html).toContain(text);
    expect(html.match(/data-slot="donut-chart-segment"/g)).toHaveLength(4);
    expect(() => renderToString(<Sources data={[]} />)).not.toThrow();
  });

  it("hydrates without a mismatch in another locale", async () => {
    const chart = <Sources locale={undefined} />;
    const html = renderToString(chart);
    expect(html).toContain("9,000");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    // Even if this test fails: the axe test reads the whole body.
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser might.
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, chart, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("9.000");
    expect(container).toHaveTextContent("47 %");
  });

  it("has no axe violations", async () => {
    const { rerender } = render(<Sources description="Search brings almost half." />);
    await expectNoA11yViolations(document.body);
    fireEvent.pointerEnter(legendRow("Social"));
    await expectNoA11yViolations(document.body);
    rerender(<Sources data={rowsOf([0, 10, null])} />);
    await expectNoA11yViolations(document.body);
    rerender(<Sources data={rowsOf([7])} />);
    await expectNoA11yViolations(document.body);
    rerender(<Sources data={[]} />);
    await expectNoA11yViolations(document.body);
  });
});

describe("DonutChart's shapes and picking", () => {
  const svg = () => document.querySelector("[data-slot=donut-chart-svg]") as SVGElement;
  const pressed = () =>
    screen
      .getAllByRole("button")
      .flatMap((name) => (name.getAttribute("aria-pressed") === "true" ? [name.textContent] : []));

  it("draws a half ring in half the height, from end to end", () => {
    const { rerender } = render(<Sources data={rowsOf([1, 1])} shape="half" />);
    expect(svg()).toHaveAttribute("viewBox", "0 0 100 50");
    expect(centre()).toHaveClass("justify-end");
    const ends = all("donut-chart-segment").map((segment) => {
      expect(segment).toHaveAttribute("transform", "rotate(180 50 50)");
      return (
        Number.parseFloat(segment.style.strokeDasharray) - Number(segment.style.strokeDashoffset)
      );
    });
    // Half of 2π × 41, with a gap in the middle and none after the last.
    expect(ends[1]).toBeCloseTo(Math.PI * 41, 2);
    rerender(<Sources data={rowsOf([7])} shape="half" />);
    expect(
      Number.parseFloat(all("donut-chart-segment")[0]?.style.strokeDasharray ?? ""),
    ).toBeCloseTo(Math.PI * 41, 2);
  });

  it("keeps the ring's outer edge at any thickness", () => {
    const { rerender } = render(<Sources thickness="thin" />);
    for (const [thickness, width] of [
      ["thin", 8],
      ["thick", 28],
    ] as const) {
      rerender(<Sources thickness={thickness} />);
      const segment = all("donut-chart-segment")[0] as HTMLElement;
      expect(segment).toHaveAttribute("stroke-width", String(width));
      expect(Number(segment.getAttribute("r")) + width / 2).toBe(50);
    }
  });

  it("keeps the texts inside the small hole of a thick ring", () => {
    const sizeOf = () => {
      const value = document.querySelector("[data-slot=donut-chart-center-value]") as HTMLElement;
      return Number(/([\d.]+)cqi/.exec(value.style.fontSize)?.[1]);
    };
    const label = () => document.querySelector("[data-slot=donut-chart-center-label]");
    const { rerender } = render(<Sources value="Social" />);
    expect(sizeOf()).toBeGreaterThan(25);
    expect(label()).toHaveClass("line-clamp-2");
    rerender(<Sources value="Social" thickness="thick" />);
    // The hole is 44% of the ring, and two lines have to stand in it.
    expect(sizeOf()).toBeLessThanOrEqual(14);
    expect(label()).toHaveClass("line-clamp-1");
  });

  it("draws round ends and patterns as paths, one for each part", () => {
    const { rerender } = render(<Sources corner="round" />);
    const paths = () => all("donut-chart-segment").map((mark) => mark.getAttribute("d"));
    expect(paths()).toHaveLength(4);
    for (const path of paths()) expect(path).toMatch(/^M/);
    // No defs without patterns.
    expect(document.querySelector("pattern")).toBeNull();
    rerender(<Sources patterns />);
    expect(document.querySelectorAll("pattern")).toHaveLength(4);
    expect(all("donut-chart-swatch")[1]?.innerHTML).toContain("--chart-pattern");
  });

  it("keeps the table for screen readers without a legend, and is as wide as its ring", () => {
    const { rerender } = render(<Sources legend="none" size="sm" />);
    expect(
      screen.getByRole("table", { name: "Traffic sources" }).closest(".sr-only"),
    ).not.toBeNull();
    expect(screen.getByRole("figure")).toHaveClass("w-(--glowyx-donut-chart-width,--spacing(32))");
    rerender(<Sources legend="bottom" />);
    expect(screen.getByRole("table").closest(".sr-only")).toBeNull();
    expect(screen.getByRole("figure")).not.toHaveClass(
      "w-(--glowyx-donut-chart-width,--spacing(48))",
    );
  });

  it("shows the largest, nothing, or your own content in the middle", () => {
    const { rerender } = render(<Sources center="largest" />);
    expect(centre()).toHaveTextContent("47%Search");
    expect(dimmed()).toEqual([false, false, false, false]);
    rerender(<Sources center="none" />);
    expect(centre()).toBeNull();
    fireEvent.pointerEnter(legendRow("Social"));
    expect(dimmed()).toEqual([true, true, false, true]);
    rerender(<Sources>Mostly search</Sources>);
    expect(centre()).toHaveTextContent(/^Mostly search$/);
    expect(centre()).not.toHaveAttribute("aria-hidden");
  });

  it("picks a segment by its name and by itself, and lets go of it", () => {
    const onValueChange = vi.fn();
    render(<Sources onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Social" }));
    expect(onValueChange).toHaveBeenLastCalledWith("Social");
    expect(pressed()).toEqual(["Social"]);
    expect(centre()).toHaveTextContent("16%Social");
    expect(dimmed()).toEqual([true, true, false, true]);

    // Pointing at another shows that one until the pointer leaves.
    fireEvent.pointerEnter(legendRow("Email"));
    expect(centre()).toHaveTextContent("Email");
    fireEvent.pointerLeave(legendRow("Email"));
    expect(centre()).toHaveTextContent("Social");

    fireEvent.click(all("donut-chart-segment")[0] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith("Search");
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(centre()).toHaveTextContent("Total");
  });

  it("has no button for Other, and none without picking", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Sources data={eight} onValueChange={onValueChange} />);
    expect(screen.getAllByRole("button").map((name) => name.textContent)).toEqual([
      "A",
      "C",
      "D",
      "E",
      "F",
    ]);
    fireEvent.click(all("donut-chart-segment").at(-1) as HTMLElement);
    expect(onValueChange).not.toHaveBeenCalled();
    // A value alone only shows which one is picked.
    rerender(<Sources data={eight} value="D" onValueChange={undefined} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(centre()).toHaveTextContent("10%D");
  });

  it("draws nothing picked while the value isn't in the data, and leaves the value alone", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Sources value="Radio" onValueChange={onValueChange} />);
    expect(pressed()).toEqual([]);
    expect(dimmed()).toEqual([false, false, false, false]);
    expect(centre()).toHaveTextContent("Total");
    rerender(
      <Sources
        value="Radio"
        onValueChange={onValueChange}
        data={[...sources, { source: "Radio", visits: 900 }]}
      />,
    );
    expect(pressed()).toEqual(["Radio"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("tells rows of one name apart by idKey", () => {
    const data = [
      { id: "a", name: "Smith", sales: 3 },
      { id: "b", name: "Smith", sales: 5 },
    ];
    render(
      <DonutChart
        data={data}
        index="name"
        idKey="id"
        series={{ key: "sales", label: "Sales" }}
        label="Sales"
        defaultValue="b"
      />,
    );
    expect(dimmed()).toEqual([true, false]);
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLElement);
    expect(dimmed()).toEqual([false, true]);
  });

  it("doesn't let people pick from a legend that isn't there", () => {
    const onValueChange = vi.fn();
    render(<Sources legend="none" onValueChange={onValueChange} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    fireEvent.click(all("donut-chart-segment")[0] as HTMLElement);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows a hand over the segments that can be picked", () => {
    const hands = () =>
      all("donut-chart-segment").map((mark) => defaultClasses(mark).includes("cursor-pointer"));
    const { rerender } = render(<Sources data={eight} />);
    expect(hands()).toEqual([false, false, false, false, false, false]);
    rerender(<Sources data={eight} onValueChange={() => {}} />);
    expect(hands()).toEqual([true, true, true, true, true, false]);
  });

  it("has props that people can wrap and extend", () => {
    interface Mine extends DonutChartProps<Source> {
      heading: string;
    }
    const wrap = ({ heading, ...props }: Omit<Mine, "label">) => (
      <DonutChart {...props} label={heading} />
    );
    render(
      wrap({
        heading: "Mine",
        data: sources,
        index: "source",
        series: { key: "visits", label: "Visits" },
      }),
    );
    expect(screen.getByRole("figure", { name: "Mine" })).toBeInTheDocument();
  });

  it("has no axe violations with names to press", async () => {
    render(<Sources data={eight} defaultValue="C" patterns shape="half" corner="round" />);
    await expectNoA11yViolations(document.body);
  });
});

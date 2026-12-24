import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LollipopChart, type LollipopChartProps } from "./lollipop-chart.js";

const rows = [
  { city: "Lisbon", country: "Portugal", score: 92, target: 90 },
  { city: "Porto", country: "Portugal", score: 88, target: 88 },
  { city: "Madrid", country: "Spain", score: 96, target: 100 },
];
interface Row {
  city: string;
  country: string;
  score: number | null;
  target: number;
}

const chart = (props: Partial<LollipopChartProps<Row>> = {}) => (
  <LollipopChart<Row>
    data={rows}
    index="city"
    valueKey="score"
    valueLabel="Score"
    label="Scores"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="lollipop-chart-${name}"]`));
const marks = (name: string) =>
  slots(name).filter((mark) => !mark.closest('[data-slot$="-active"]'));
const slider = () => screen.getByRole("slider", { name: "Scores" });
const ticks = () => slots("value-label").map((tick) => tick.textContent);
const said = () => slider().getAttribute("aria-valuetext");
const chosen = (row: number) => {
  fireEvent.change(slider(), { target: { value: String(row) } });
  return said();
};

describe("LollipopChart", () => {
  it("holds the axis at zero for stems, whatever is asked", () => {
    render(chart({ baseline: "data" }));
    expect(ticks()).toContain("0");
    expect(marks("stem")).toHaveLength(3);
  });

  it("lets the axis of dots alone fit the data, and only when asked", () => {
    const { rerender } = render(chart({ stem: false }));
    expect(ticks()).toContain("0");
    rerender(chart({ stem: false, baseline: "data" }));
    expect(ticks()).not.toContain("0");
    expect(marks("stem")).toHaveLength(0);
    expect(marks("dot")).toHaveLength(3);
  });

  it("ends a stem at the edge of its dot, and none has a length below nothing", () => {
    render(chart({ from: 88 }));
    const [first, second] = marks("stem");
    expect(first?.style.width).toMatch(/^max\(0px, .*% - 7px\)$/);
    // Porto is where the stems begin.
    expect(second?.style.width).toMatch(/^max\(0px, 0% /);
  });

  it("grows with its rows", () => {
    const height = () => Number.parseFloat(slots("stage")[0]?.style.flexBasis ?? "");
    const many = Array.from({ length: 40 }, (_, i) => ({ ...rows[0], city: `City ${i}` }) as Row);
    const { rerender } = render(chart());
    const few = height();
    rerender(chart({ data: many }));
    expect(height()).toBeGreaterThan(few * 8);
    expect(marks("dot")).toHaveLength(40);
  });

  it("writes the number into the dot, and then not beside it", () => {
    render(chart({ dot: "value", data: [{ ...rows[0], score: 12_345 } as Row] }));
    expect(marks("dot")[0]).toHaveTextContent("12,345");
    expect(slots("value")).toHaveLength(0);
  });

  it("says the difference from the start, with its sign", () => {
    render(chart({ from: 90, fromLabel: "Average" }));
    expect(said()).toBe("Madrid: Score 96, Difference +6");
    expect(chosen(1)).toBe("Porto: Score 88, Difference -2");
    expect(screen.getByRole("columnheader", { name: "Difference" })).toBeInTheDocument();
    expect(screen.getByRole("figure")).toHaveTextContent("Average");
  });

  it("takes a start for each row, and draws no stem where it is missing", () => {
    const data = rows.map((row, i) => ({ ...row, target: i === 0 ? null : row.target }));
    render(chart({ data: data as unknown as Row[], fromKey: "target", differenceLabel: "Gap" }));
    expect(said()).toBe("Madrid: Score 96, Gap -4");
    expect(chosen(0)).toBe("Lisbon: Score 92");
    expect(marks("stem")[0]?.style.width).toMatch(/^max\(0px, 0% /);
  });

  it("keeps the row of a missing value and says so", () => {
    render(chart({ data: [rows[0] as Row, { ...(rows[1] as Row), score: null }] }));
    expect(marks("dot")).toHaveLength(1);
    expect(slots("missing")[0]).toHaveTextContent("No data");
    expect(said()).toBe("Porto: Score No data");
  });

  it("leads no dotted line through the words for a missing value", () => {
    const data = [rows[0] as Row, { ...(rows[1] as Row), score: null }];
    render(chart({ stem: false, data }));
    expect(slots("missing")).toHaveLength(1);
    expect(slots("hairline")).toHaveLength(1);
  });

  it("puts groups under headings on one axis, and never stops at a heading", () => {
    render(chart({ groupKey: "country", groupLabel: "Country" }));
    expect(slots("heading").map((heading) => heading.textContent)).toEqual(["Portugal", "Spain"]);
    expect(slider()).toHaveAttribute("max", "2");
    expect(said()).toBe("Madrid: Score 96, Country Spain");
    expect(chosen(1)).toBe("Porto: Score 88, Country Portugal");
    expect(chosen(0)).toBe("Lisbon: Score 92, Country Portugal");
    expect(slots("active")).toHaveLength(1);
    // The dots share the axis: the same distance for each point, in both groups.
    const [lisbon, porto, madrid] = marks("dot").map((dot) => Number.parseFloat(dot.style.left));
    const point = ((lisbon as number) - (porto as number)) / 4;
    expect((madrid as number) - (lisbon as number)).toBeCloseTo(point * 4, 1);
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });

  it("gathers the rows of a group that lie apart", () => {
    render(
      chart({
        data: [rows[0], rows[2], rows[1]] as Row[],
        groupKey: "country",
        orientation: "vertical",
      }),
    );
    expect(chosen(1)).toBe("Porto: Score 88, country Portugal");
  });

  it("greys all but the highlighted rows", () => {
    render(chart({ highlight: ["Porto"] }));
    const lit = slots("row").map((row) => row.hasAttribute("data-highlighted"));
    expect(lit).toEqual([false, true, false]);
    const colors = slots("row").map((row) => row.style.getPropertyValue("--chart-color"));
    expect(colors[0]).toBe(colors[2]);
    expect(colors[1]).not.toBe(colors[0]);
  });

  it("has a colour for above and one for below the start", () => {
    render(chart({ from: 90, colorBy: "sign" }));
    const colors = slots("row").map((row) => row.style.getPropertyValue("--chart-color"));
    expect(colors[0]).toBe(colors[2]);
    expect(colors[1]).not.toBe(colors[0]);
  });

  it("picks a row, in groups too", async () => {
    const onValueChange = vi.fn();
    render(chart({ groupKey: "country", onValueChange }));
    slider().focus();
    fireEvent.change(slider(), { target: { value: "0" } });
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("Lisbon");
    expect(slots("selected")).toHaveLength(1);
  });

  it("describes a ranking by its highest and lowest", () => {
    render(chart({ groupKey: "country" }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Score: highest 96 at Madrid, lowest 88 at Porto.",
    );
  });

  it("renders on the server, empty too", () => {
    expect(renderToString(chart())).toContain("Lisbon");
    expect(renderToString(chart({ data: [], groupKey: "country" }))).toContain("No data");
  });
});

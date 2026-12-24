import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MirrorBarChart, type MirrorBarChartProps } from "./mirror-bar-chart.js";

const rows = [
  { age: "0 to 14", women: 60, men: 80, womenThen: 100, menThen: 90 },
  { age: "15 to 64", women: 40, men: 20, womenThen: 50, menThen: 60 },
  { age: "65 and over", women: 0, men: -5, womenThen: 10, menThen: 5 },
];
type Row = (typeof rows)[number];
const sides = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
] as const;
const chart = (props: Partial<MirrorBarChartProps<Row>> = {}) => (
  <MirrorBarChart
    data={rows}
    index="age"
    sides={sides}
    label="People"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string, within: ParentNode = document) =>
  Array.from(within.querySelectorAll<HTMLElement>(`[data-slot="mirror-bar-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "People" });
const names = () => slots("name").map((name) => name.textContent);

describe("MirrorBarChart", () => {
  it("has one scale for both sides, each from the middle outwards", () => {
    render(chart());
    const [left, right] = slots("half").map((half) => slots("bar", half));
    expect(left?.map((bar) => [bar.dataset.series, bar.style.right, bar.style.width])).toEqual([
      ["women", "0%", "60%"],
      ["women", "0%", "40%"],
      ["women", "", "0%"],
    ]);
    // The number below zero is missing.
    expect(right?.map((bar) => [bar.dataset.series, bar.style.left, bar.style.width])).toEqual([
      ["men", "0%", "80%"],
      ["men", "0%", "20%"],
    ]);
  });

  it("writes no minus sign anywhere", () => {
    const { container, rerender } = render(chart({ labels: "values" }));
    const written = () => `${container.textContent}${slider().getAttribute("aria-valuetext")}`;
    expect(written()).not.toMatch(/[-\u2212]/);
    expect(slots("side-value-label").map((label) => label.textContent)).toEqual([
      ...["100", "50", "0"],
      // The right side is its mirror image, turned round.
      ...["100", "50", "0"],
    ]);
    rerender(chart({ orientation: "vertical", axisFormat: { maximumFractionDigits: 0 } }));
    expect(slots("tick").length).toBeGreaterThan(2);
    expect(written()).not.toMatch(/[-\u2212]/);
  });

  it("says both sides, and has them in the table", () => {
    render(chart());
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "0 to 14: Women 60, Men 80");
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "65 and over: Women 0, Men No data");
    expect(screen.getByRole("table")).toHaveTextContent("0 to 146080");
  });

  it("makes shares of all rows and both sides, and keeps the numbers", () => {
    render(chart({ measure: "percent" }));
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "0 to 14: Women 30% 60, Men 40% 80");
    const cells = screen.getAllByRole("cell").map((cell) => cell.textContent ?? "");
    const parts = cells.flatMap((cell) => /^([\d.]+)%/.exec(cell)?.[1] ?? []).map(Number);
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(100);
  });

  it("draws what it is compared with in the same scale, and names it", () => {
    render(chart({ compare: { sides: ["womenThen", "menThen"], label: "1995" } }));
    const [left] = slots("half");
    const outlines = slots("bar", slots("compare", left)[0]);
    expect(outlines.map((bar) => bar.style.width)).toEqual(["100%", "50%", "10%"]);
    expect(slots("compare-label")[0]).toHaveTextContent("1995");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "0 to 14: Women 60, Men 80, Women, 1995 100, Men, 1995 90",
    );
  });

  it("draws no outline for a comparison of zero", () => {
    const data = [
      { age: "Jan", women: 60, men: 80, womenThen: 0, menThen: 90 },
      { age: "Feb", women: 40, men: 20, womenThen: 50, menThen: 0 },
    ];
    render(chart({ data, compare: { sides: ["womenThen", "menThen"], label: "1995" } }));
    const outlines = slots("compare").flatMap((part) => slots("bar", part));
    expect(outlines.map((bar) => bar.dataset.series)).toEqual(["compare 0", "compare 1"]);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider().getAttribute("aria-valuetext")).toContain("Women, 1995 0, Men, 1995 90");
  });

  it("writes a zero of the upper side above the line, not on the lower side's bar", () => {
    const data = [{ age: "Jan", women: 0, men: 30, womenThen: 0, menThen: 0 }];
    render(chart({ data, orientation: "vertical", labels: "values" }));
    const labels = slots("bar-label").map((label) => [label.textContent, label.style.top]);
    expect(labels).toHaveLength(2);
    // Up by its own height, from the middle of the plot.
    expect(labels.find(([text]) => text === "0")?.[1]).toMatch(/50% - 2px - 1rem/);
  });

  it("ends both sides at the same value, also with a target beyond the bars", () => {
    render(
      chart({
        names: "start",
        annotations: [{ type: "line", axis: "value", at: 250, label: "Target" }],
      }),
    );
    const texts = slots("side-value-label").map((label) => label.textContent);
    expect(texts.at(-1)).toBe("0");
    expect(texts.slice(0, texts.length / 2)).toEqual(texts.slice(texts.length / 2));
    expect(Number(texts[0])).toBeGreaterThanOrEqual(250);
  });

  it("stands upright with the first side up and the names below the plot", () => {
    render(chart({ orientation: "vertical" }));
    expect(slots("name")).toHaveLength(0);
    expect(slots("index-label").map((label) => label.textContent)).toContain("0 to 14");
    const signs = slots("bar").map((bar) => `${bar.dataset.series} ${bar.dataset.sign}`);
    expect(signs).toContain("women positive");
    expect(signs).toContain("men negative");
  });

  it("puts the names before both sides, or turns the rows round", () => {
    const { rerender } = render(chart({ order: "reversed" }));
    expect(names()).toEqual(["65 and over", "15 to 64", "0 to 14"]);
    expect(slots("index-label")).toHaveLength(0);
    rerender(chart({ names: "start" }));
    expect(names()).toEqual([]);
    expect(slots("index-label").map((label) => label.textContent)).toEqual(
      rows.map(({ age }) => age),
    );
  });

  it("names every fifth of ninety joined rows, with the first and the last", () => {
    const data = Array.from({ length: 90 }, (_, age) => ({ ...(rows[0] as Row), age: `${age}` }));
    const { rerender } = render(chart({ data, joined: true }));
    expect(names().slice(0, 3)).toEqual(["0", "5", "10"]);
    expect(names().slice(-2)).toEqual(["85", "89"]);
    rerender(chart({ data, joined: true, names: "start" }));
    expect(slots("index-label").at(-1)).toHaveTextContent("89");
    expect(slots("index-label")).toHaveLength(19);
    // Of one row more, the ninetieth would lie on the last.
    rerender(chart({ data: [...data, { ...(rows[0] as Row), age: "90" }], joined: true }));
    expect(names().slice(-2)).toEqual(["85", "90"]);
  });

  it("leaves out a line whose place would be on the wrong side", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      chart({
        annotations: [
          { type: "average" },
          { type: "line", axis: "value", at: 50, label: "Half" },
          { type: "line", axis: "index", at: "15 to 64", label: "Work" },
        ],
      }),
    );
    expect(slots("annotations")[0]?.textContent).toBe("15 to 64: Work");
    warn.mockRestore();
  });

  it("is whole in the server's page, with one row and with none", () => {
    expect(renderToString(chart({ data: rows.slice(0, 1) }))).toContain("0 to 14");
    render(chart({ data: [] }));
    expect(screen.getByText("No data")).toBeVisible();
  });
});

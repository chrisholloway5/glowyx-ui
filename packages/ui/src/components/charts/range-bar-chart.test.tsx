import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { RangeBarChart, type RangeBarChartProps } from "./range-bar-chart.js";

interface Role {
  role: string;
  from: number | null;
  to: number | null;
  median: number | null;
}
const roles: Role[] = [
  { role: "Support", from: 34, to: 46, median: 39 },
  { role: "Designer", from: 48, to: 71, median: 80 },
  { role: "Engineer", from: 56, to: 92, median: null },
];

function Chart(props: Partial<RangeBarChartProps<Role, "linear">>) {
  const all = { data: roles, index: "role", label: "Pay", locale: "en-US", ...props };
  return (
    <RangeBarChart
      {...({
        ...(props.ranges ? {} : { lowKey: "from", highKey: "to" }),
        ...all,
      } as RangeBarChartProps<Role, "linear">)}
    />
  );
}

const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=range-bar-chart-${slot}]`));
const slider = () => screen.getByRole("slider");
const said = () => slider().getAttribute("aria-valuetext");
const table = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .map((row) => Array.from(row.children).map((cell) => cell.textContent));
const texts = (slot: string) => all(slot).map((element) => element.textContent);

describe("bars", () => {
  it("float between their two ends on one axis", () => {
    render(<Chart min={0} max={100} />);
    expect(all("bar").map(({ style }) => [style.left, style.width])).toEqual([
      ["34%", "12%"],
      ["48%", "23%"],
      ["56%", "36%"],
    ]);
    expect(texts("end-label")).toEqual(["34", "46", "48", "71", "56", "92"]);
  });

  it("run up in an upright chart, and swap ends that are the wrong way round", () => {
    render(
      <Chart
        orientation="vertical"
        data={[{ role: "Support", from: 46, to: 34, median: null }]}
        min={0}
        max={100}
      />,
    );
    const [bar] = all("bar");
    expect([bar?.style.top, bar?.style.height]).toEqual(["54%", "12%"]);
  });

  it("are a dot where both ends are equal", () => {
    const data = [...roles, { role: "Intern", from: 30, to: 30, median: null }];
    const { rerender } = render(<Chart data={data} />);
    const dot = () => all("bar")[3];
    expect(dot()).toHaveAttribute("data-equal");
    expect(dot()).toHaveClass("rounded-full");
    expect(dot()?.style.aspectRatio).toMatch(/^1/);
    expect(texts("end-label").slice(6)).toEqual(["30"]);
    rerender(<Chart data={data} shape="line" />);
    expect(dot()).toHaveClass("size-2.5", "rounded-full");
    // Three lines have a dot at both ends.
    expect(all("end")).toHaveLength(6);
  });

  it("keep the row of a missing end, and say so", () => {
    render(
      <Chart
        data={[...roles, { role: "Intern", from: 30, to: null, median: 32 }]}
        marker={{ key: "median", label: "Median" }}
        noValueLabel="Not set"
      />,
    );
    expect(all("bar")).toHaveLength(3);
    expect(texts("missing")).toEqual(["Not set"]);
    expect(all("index-label").map((label) => label.textContent)).toContain("Intern");
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(said()).toBe("Intern: Range Not set, Median 32");
    expect(table()[4]).toEqual(["Intern", "30", "Not set", "Not set", "32"]);
  });

  it("aren't drawn where an axis of powers has no place for an end", () => {
    const data = [
      { role: "Zero", from: 0, to: 100, median: null },
      { role: "Ten", from: 10, to: 100, median: null },
    ];
    render(<Chart data={data} valueScale={"log" as never} />);
    expect(all("bar")).toHaveLength(1);
    expect(texts("end-label")).toEqual(["10", "100"]);
    // The values are there, so nothing says that they aren't.
    expect(texts("missing")).toEqual([]);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(said()).toBe("Zero: Range 0 to 100");
  });

  it("draw a marker as a tick within, and as a dot outside", () => {
    render(<Chart marker={{ key: "median", label: "Median" }} />);
    expect(all("marker").map((marker) => marker.hasAttribute("data-outside"))).toEqual([
      false,
      true,
    ]);
    expect(texts("marker-name")).toEqual(["Median"]);
  });

  it("have their ends in them, or none", () => {
    const { rerender } = render(<Chart labels="none" />);
    expect(texts("end-label")).toEqual([]);
    rerender(<Chart labels="inside" />);
    expect(texts("bar-label")).toEqual(["34", "46", "48", "71", "56", "92"]);
    // A line has no room for them.
    rerender(<Chart labels="inside" shape="line" />);
    expect(texts("bar-label")).toEqual([]);
    expect(texts("end-label")).toHaveLength(6);
  });
});

it("sorts the drawing and the table alike", () => {
  const { rerender } = render(<Chart sort="span" />);
  const order = () => [
    all("index-label").map((label) => label.textContent),
    table()
      .slice(1)
      .map(([name]) => name),
  ];
  expect(order()).toEqual(Array(2).fill(["Engineer", "Designer", "Support"]));
  rerender(<Chart sort="low" />);
  expect(order()).toEqual(Array(2).fill(["Support", "Designer", "Engineer"]));
});

it("says both ends and the marker, and has the length in the table and a summary", () => {
  render(<Chart marker={{ key: "median", label: "Median" }} rangeLabel="Pay" />);
  act(() => slider().focus());
  fireEvent.change(slider(), { target: { value: "0" } });
  expect(said()).toBe("Support: Pay 34 to 46, Median 39");
  expect(table().slice(0, 2)).toEqual([
    ["role", "Low", "High", "Span", "Median"],
    ["Support", "34", "46", "12", "39"],
  ]);
  expect(
    screen.getByText("Pay: from 34 at Support to 92 at Engineer, widest at Engineer."),
  ).toBeInTheDocument();
});

it("draws a span over midnight as one bar with two dates", () => {
  render(
    <RangeBarChart
      data={[
        { who: "Amara", start: "2026-12-07T06:00", end: new Date("2026-12-07T14:30Z") },
        { who: "Tomasz", start: "2026-12-07T22:00", end: new Date("2026-12-08T06:30Z") },
      ]}
      index="who"
      lowKey="start"
      highKey="end"
      valueScale="time"
      label="Shifts"
      locale="en-US"
    />,
  );
  expect(all("bar")).toHaveLength(2);
  expect(texts("end-label").slice(2)).toEqual(["10:00 PM", "6:30 AM"]);
  fireEvent.change(slider(), { target: { value: "1" } });
  expect(said()).toMatch(/Dec 7, 2026, 10:00 PM to Dec 8, 2026, 6:30 AM$/);
  expect(table()[2]?.[3]).toBe("8.5 hours");
});

describe("several ranges", () => {
  const ranges = [
    { key: "now", label: "Now", low: "from", high: "to" },
    {
      key: "before",
      label: "Before",
      low: "median",
      high: "to",
      marker: { key: "from", label: "Start" },
    },
  ] as const;

  it("stand beside each other, with a legend and columns of their own", () => {
    render(<Chart ranges={ranges} legend="toggle" />);
    expect(all("bar")).toHaveLength(5);
    expect(new Set(all("bar").map(({ style }) => style.top)).size).toBe(5);
    expect(table()[0]).toEqual([
      "role",
      "Now: Low",
      "Now: High",
      "Now: Span",
      "Before: Low",
      "Before: High",
      "Before: Span",
      "Before: Start",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(new Set(all("bar").map((bar) => bar.dataset.series))).toEqual(new Set(["before"]));
    expect(said()).not.toContain("Now");
  });
});

it("says once that an upright row has none of its ranges, and nothing where one is there", () => {
  const data = [
    { role: "None", from: null, to: null, median: null },
    { role: "Some", from: 1, to: null, median: 2 },
    { role: "Full", from: 1, to: 3, median: 2 },
  ];
  render(
    <Chart
      data={data}
      orientation="vertical"
      ranges={[
        { key: "a", label: "A", low: "from", high: "to" },
        { key: "b", label: "B", low: "from", high: "median" },
      ]}
    />,
  );
  expect(texts("missing")).toEqual(["No data"]);
  expect(all("bar")).toHaveLength(3);
});

it("picks a row by its name in a sorted chart too", () => {
  const onValueChange = vi.fn();
  render(<Chart sort="span" onValueChange={onValueChange} />);
  fireEvent.change(slider(), { target: { value: "0" } });
  fireEvent.keyDown(slider(), { key: "Enter" });
  expect(onValueChange).toHaveBeenCalledWith("Engineer");
});

it("takes fields of numbers only, and a time with an axis of times", () => {
  const data = [{ name: "a", at: new Date(0), size: 1 }];
  render(
    <>
      {/* @ts-expect-error "at" holds dates */}
      <RangeBarChart data={data} index="name" lowKey="at" highKey="size" label="x" />
      {/* @ts-expect-error a chart needs a range */}
      <RangeBarChart data={data} index="name" label="y" />
    </>,
  );
  expect(all("bar")).toHaveLength(0);
});

it("says that it has nothing, and draws on a server", () => {
  render(<Chart data={[]} />);
  expect(screen.getByText("No data")).toBeInTheDocument();
  expect(renderToString(<Chart />)).toContain("range-bar-chart-end-label");
});

it("has no axe violations", async () => {
  render(<Chart marker={{ key: "median", label: "Median" }} />);
  act(() => slider().focus());
  await expectNoA11yViolations(document.body);
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChartFrame, ChartPlot } from "../components/charts/chart-frame.js";
import {
  type ChartFrameView,
  drawnRows,
  shownSeries,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "./chart-context.js";

const data = [
  { month: "Jan", a: 4 },
  { month: "Feb", a: 2 },
  { month: "Mar", a: 6 },
];

interface Seen {
  seen: (value: number | null) => void;
}
function Marks({ seen }: Seen) {
  seen(useChartFrame("Marks").visible.length);
  return null;
}
function Follower({ seen }: Seen) {
  seen(useChartActive("Follower").row);
  return null;
}
const Lost = () => <>{useChartFrame("Lost").label}</>;
function Box({ given, onChange }: { given?: number; onChange: (value: number) => void }) {
  const [value, setValue] = useOwnState(given, 1, onChange);
  return (
    <button type="button" onClick={() => setValue(value + 1)}>
      {value}
    </button>
  );
}

describe("chart context", () => {
  it("renders the tooltip and not the marks when the pointer moves", () => {
    const marks = vi.fn();
    const active = vi.fn();

    render(
      <ChartFrame
        data={data}
        index="month"
        series={[{ key: "a", label: "A" }]}
        label="Sales"
        locale="en-US"
      >
        <ChartPlot>
          <Marks seen={marks} />
          <Follower seen={active} />
        </ChartPlot>
      </ChartFrame>,
    );
    const before = marks.mock.calls.length;
    const slider = screen.getByRole("slider", { name: "Sales" });
    act(() => slider.focus());
    fireEvent.change(slider, { target: { value: "0" } });
    fireEvent.change(slider, { target: { value: "1" } });
    expect(active).toHaveBeenLastCalledWith(1);
    expect(marks).toHaveBeenCalledTimes(before);
  });

  it("names the part and ChartFrame in the error outside of a frame", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Lost />)).toThrow(/Lost has to stand inside a ChartFrame/);
    quiet.mockRestore();
  });

  it("draws nothing for an unknown key, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const frame = {
      label: "Sales",
      series: [
        { key: "a", hidden: false },
        { key: "b", hidden: true },
      ],
    } as unknown as ChartFrameView;
    expect(shownSeries(frame, ["b", "nope", "a"], "Marks").map(({ key }) => key)).toEqual(["a"]);
    shownSeries(frame, ["nope"], "Marks");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      'Marks: "nope" is no series of the chart "Sales". It has a, b.',
    );
    expect(shownSeries(frame, undefined, "Marks")).toHaveLength(1);
    warn.mockRestore();
  });

  it("goes on with a line to the next row beyond what is in sight", () => {
    const rows = (order: number[], visible: number[]) =>
      drawnRows({ order, visible } as unknown as ChartFrameView);
    expect(rows([3, 1, 0, 2], [1, 0])).toEqual([3, 1, 0, 2]);
    expect(rows([0, 1, 2, 3, 4], [0, 1])).toEqual([0, 1, 2]);
    expect(rows([0, 1, 2], [])).toEqual([]);
  });

  it("leaves a value to the caller who holds it", () => {
    const changed = vi.fn();
    render(
      <>
        <Box onChange={changed} />
        <Box given={5} onChange={changed} />
      </>,
    );
    for (const button of screen.getAllByRole("button")) fireEvent.click(button);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["2", "5"]);
    expect(changed.mock.calls).toEqual([[2], [6]]);
  });
});

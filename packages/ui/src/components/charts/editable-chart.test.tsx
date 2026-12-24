import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditableChart, type EditableChartProps } from "./editable-chart.js";

const rows = [
  { month: "Jan", plan: 40, last: 30 },
  { month: "Feb", plan: 60, last: 70 },
  { month: "Mar", plan: 20, last: null },
  { month: "Apr", plan: 80, last: 80 },
];
type Row = { month: string; plan: number | null; last: number | null };

const chart = (props: Partial<EditableChartProps<Row>> = {}) => (
  <EditableChart
    data={rows as readonly Row[]}
    index="month"
    valueKey="plan"
    max={100}
    label="Plan"
    locale="en-US"
    animate="none"
    {...props}
  />
);
// The frame has one of its own, which a class leaves out. There are no styles here.
const sliders = () => within(screen.getByRole("group", { name: "Plan" })).getAllByRole("slider");
const slider = (name: string) => screen.getByRole<HTMLInputElement>("slider", { name });
const values = () => sliders().map((one) => one.getAttribute("aria-valuetext"));
const area = () => document.querySelector('[data-slot="editable-chart-handles"]') as HTMLElement;
const grab = (row: number) =>
  document.querySelectorAll('[data-slot="editable-chart-grab"]')[row] as HTMLElement;
const field = () => document.querySelector<HTMLInputElement>('[data-slot="editable-chart-field"]');

/** The plot is 400 by 200 pixels: each row has 100, and a value of 1 has 2. */
const spot = (row: number, value: number) => ({
  clientX: 50 + row * 100,
  clientY: 200 - value * 2,
});
const mouse = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1 };
const finger = { ...mouse, pointerType: "touch" };
const press = (at: object, target: Element = area(), pointer = mouse) =>
  fireEvent.pointerDown(target, { ...pointer, ...at });
const move = (at: object, pointer = mouse) => fireEvent.pointerMove(window, { ...pointer, ...at });
const lift = (at: object, pointer = mouse) =>
  fireEvent.pointerUp(window, { ...pointer, buttons: 0, ...at });

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 400, 200),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("EditableChart", () => {
  it("is a group of sliders named by their rows, and nothing else that is one", () => {
    render(chart());
    const group = screen.getByRole("group", { name: "Plan" });
    expect(within(group).getAllByRole("slider")).toHaveLength(4);
    expect(values()).toEqual(["40", "60", "20", "80"]);
    expect(slider("Feb")).toHaveAttribute("aria-orientation", "vertical");
    expect(slider("Feb")).toHaveAttribute("max", "100");
  });

  it("changes only the row a drag began on, however far it strays", () => {
    const [change, commit] = [vi.fn(), vi.fn()];
    render(chart({ onValueChange: change, onValueCommitted: commit }));
    press(spot(1, 60));
    move(spot(1, 70));
    move(spot(3, 50));
    expect(values()).toEqual(["40", "50", "20", "80"]);
    expect(commit).not.toHaveBeenCalled();
    lift(spot(3, 50));
    expect(change.mock.calls).toEqual([
      [[40, 70, 20, 80], { row: 1 }],
      [[40, 50, 20, 80], { row: 1 }],
    ]);
    expect(commit.mock.calls).toEqual([[[40, 50, 20, 80], { row: 1 }]]);
    expect(slider("Feb")).toHaveFocus();
  });

  it("brings the value to a press elsewhere in the column", () => {
    render(chart({ step: 5 }));
    press(spot(2, 71));
    lift(spot(2, 71));
    expect(values()).toEqual(["40", "60", "70", "80"]);
  });

  it("puts everything back on Escape, and saves nothing", () => {
    const [change, commit] = [vi.fn(), vi.fn()];
    render(chart({ keepTotal: true, onValueChange: change, onValueCommitted: commit }));
    press(spot(0, 40));
    move(spot(0, 90));
    expect(values()).not.toEqual(["40", "60", "20", "80"]);
    fireEvent.keyDown(slider("Jan"), { key: "Escape" });
    move(spot(0, 10));
    expect(values()).toEqual(["40", "60", "20", "80"]);
    expect(change).toHaveBeenLastCalledWith([40, 60, 20, 80], { row: 0 });
    expect(commit).not.toHaveBeenCalled();
  });

  it("holds the axis still during a drag, and lets it grow after", () => {
    render(chart({ max: undefined }));
    const ticks = () =>
      Array.from(document.querySelectorAll('[data-slot="editable-chart-tick"]')).map(
        (tick) => tick.textContent,
      );
    const before = ticks();
    expect(before).not.toHaveLength(0);
    press({ clientX: 350, clientY: 0 });
    expect(slider("Apr")).toHaveAttribute("aria-valuetext", before.at(-1) as string);
    expect(ticks()).toEqual(before);
    lift({ clientX: 350, clientY: 0 });
    expect(Number(ticks().at(-1))).toBeGreaterThan(Number(before.at(-1)));
  });

  it("begins a line's axis at min, so that small steps can be seen, and that of bars at zero", () => {
    const pressure = {
      data: [
        { month: "Jan", plan: 1000, last: null },
        { month: "Feb", plan: 1010, last: null },
      ],
      min: 1000,
      max: 1020,
    };
    const { rerender } = render(chart(pressure));
    expect([grab(0).style.top, grab(1).style.top]).toEqual(["100%", "50%"]);
    const ticks = Array.from(
      document.querySelectorAll('[data-slot="editable-chart-tick"]'),
      (tick) => tick.textContent,
    );
    expect(ticks).toContain("1,010");
    expect(new Set(ticks).size).toBe(ticks.length);
    rerender(chart({ ...pressure, variant: "bar" }));
    expect(Number.parseFloat(grab(0).style.top)).toBeLessThan(5);
  });

  it("has room above zero to drag to when all values are below it", () => {
    render(chart({ data: [{ month: "Jan", plan: -50, last: null }], min: -100, max: undefined }));
    press({ clientX: 200, clientY: 0 });
    lift({ clientX: 200, clientY: 0 });
    expect(Number(values()[0])).toBeGreaterThan(0);
  });

  it("closes the field with one Escape, also while the pointer is over the plot", async () => {
    const outside = vi.fn();
    render(chart());
    const plot = area().parentElement as HTMLElement;
    fireEvent.pointerMove(plot, { clientX: 50, clientY: 120, pointerType: "mouse" });
    expect(document.querySelector('[data-slot="chart-tooltip"]')).not.toBeNull();
    fireEvent.keyDown(slider("Jan"), { key: "Enter" });
    document.addEventListener("keydown", outside);
    await userEvent.keyboard("{Escape}");
    document.removeEventListener("keydown", outside);
    expect(field()).toBeNull();
    expect(outside).not.toHaveBeenCalled();
    expect(slider("Jan")).toHaveFocus();
  });

  it("closes the field and keeps the value when it becomes read-only meanwhile", () => {
    const change = vi.fn();
    const { rerender } = render(chart({ onValueChange: change }));
    fireEvent.keyDown(slider("Jan"), { key: "Enter" });
    fireEvent.change(field() as HTMLInputElement, { target: { value: "7" } });
    rerender(chart({ readOnly: true, onValueChange: change }));
    expect(field()).toBeNull();
    expect(change).not.toHaveBeenCalled();
    rerender(chart({ onValueChange: change }));
    expect(field()).toBeNull();
  });

  it("lets a finger scroll, takes a handle at once and the column after a while", () => {
    vi.useFakeTimers();
    render(chart());
    press(spot(1, 10), area(), finger);
    fireEvent.pointerMove(area(), { ...finger, clientX: 150, clientY: 120 });
    act(() => void vi.advanceTimersByTime(1000));
    move(spot(1, 90), finger);
    expect(values()).toEqual(["40", "60", "20", "80"]);
    lift(spot(1, 90), finger);

    press(spot(1, 10), area(), finger);
    act(() => void vi.advanceTimersByTime(400));
    // The value moves by as much as the finger, and doesn't jump under it.
    move(spot(1, 20), finger);
    expect(values()).toEqual(["40", "70", "20", "80"]);
    lift(spot(1, 20), finger);

    press(spot(0, 40), grab(0), finger);
    move(spot(0, 45), finger);
    expect(values()[0]).toBe("45");
    lift(spot(0, 45), finger);
  });

  it("keeps the sum to the last digit, and what is locked", () => {
    const change = vi.fn();
    render(
      chart({
        data: rows.map((row) => ({ ...row, plan: (row.plan ?? 0) / 100 })),
        step: 0.01,
        max: 1,
        keepTotal: true,
        locked: ["Apr"],
        format: { style: "percent" },
        onValueChange: change,
      }),
    );
    expect(screen.getByText("Total stays 200%")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Plan" })).toHaveAccessibleDescription(
      "Total stays 200%",
    );
    fireEvent.keyDown(slider("Jan"), { key: "PageUp" });
    // Sixty and twenty give in proportion: 7.5 and 2.5, in whole steps.
    expect(change).toHaveBeenLastCalledWith([0.5, 0.52, 0.18, 0.8], { row: 0 });
    fireEvent.keyDown(slider("Jan"), { key: "End" });
    // They have no more than that to give.
    expect(change).toHaveBeenLastCalledWith([1, 0.15, 0.05, 0.8], { row: 0 });
  });

  it("never changes a locked row, and says that it is one", () => {
    const change = vi.fn();
    render(chart({ locked: ["Feb"], onValueChange: change }));
    expect(slider("Feb")).toHaveAttribute("aria-valuetext", "60, locked");
    expect(slider("Feb")).toHaveAttribute("aria-readonly", "true");
    fireEvent.keyDown(slider("Feb"), { key: "ArrowUp" });
    fireEvent.keyDown(slider("Feb"), { key: "Enter" });
    press(spot(1, 60));
    move(spot(1, 90));
    lift(spot(1, 90));
    expect(field()).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });

  it("goes by steps, tens and to the ends with the keys", async () => {
    const commit = vi.fn();
    render(chart({ step: 2, onValueCommitted: commit }));
    const user = userEvent.setup();
    act(() => slider("Jan").focus());
    await user.keyboard("{ArrowUp}{ArrowRight}{ArrowDown}{PageUp}{End}{ArrowUp}{Home}{PageDown}");
    expect(commit.mock.calls.map(([list]) => list[0])).toEqual([42, 44, 42, 62, 100, 0]);
    await user.tab();
    expect(slider("Feb")).toHaveFocus();
  });

  it("opens a field for an exact number, on Enter and on a press that moves nothing", async () => {
    const commit = vi.fn();
    render(chart({ step: 10, onValueCommitted: commit }));
    const user = userEvent.setup();
    act(() => slider("Jan").focus());
    await user.keyboard("{Enter}");
    expect(screen.getByRole("textbox", { name: "Jan" })).toHaveFocus();
    await user.keyboard("33.5{Enter}");
    expect(commit).toHaveBeenLastCalledWith([33.5, 60, 20, 80], { row: 0 });
    expect(slider("Jan")).toHaveFocus();

    press(spot(1, 62));
    lift(spot(1, 62));
    expect(field()).toHaveValue("60");
    await user.keyboard("abc{Enter}");
    expect(field()).toHaveAttribute("aria-invalid", "true");
    await user.keyboard("{Escape}");
    expect(field()).toBeNull();
    expect(commit).toHaveBeenCalledTimes(1);

    act(() => slider("Mar").focus());
    await user.keyboard("{Enter}500{Tab}");
    expect(commit).toHaveBeenLastCalledWith([33.5, 60, 100, 80], { row: 2 });
  });

  it("follows the values it is given, and changes nothing by itself", () => {
    const change = vi.fn();
    const { rerender } = render(chart({ value: [1, 2, 3, null], onValueChange: change }));
    expect(values()).toEqual(["1", "2", "3", "No data"]);
    fireEvent.keyDown(slider("Jan"), { key: "ArrowUp" });
    expect(change).toHaveBeenCalledWith([2, 2, 3, null], { row: 0 });
    expect(values()[0]).toBe("1");
    rerender(chart({ value: [9, 2, 3, null], onValueChange: change }));
    expect(values()[0]).toBe("9");
  });

  it("sends one entry for each row, and starts again with its form", async () => {
    render(
      <form data-testid="form">
        {chart({ name: "plan", data: [...rows, { month: "May", plan: null, last: null }] })}
        <button type="reset">Reset</button>
      </form>,
    );
    const sent = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll("plan");
    fireEvent.keyDown(slider("Jan"), { key: "ArrowUp" });
    expect(sent()).toEqual(["41", "60", "20", "80", ""]);
    act(() => screen.getByRole("button", { name: "Reset" }).click());
    await vi.waitFor(() => expect(sent()).toEqual(["40", "60", "20", "80", ""]));
  });

  it("is only read when it is read-only, and out of reach when it is disabled", () => {
    const change = vi.fn();
    const { rerender } = render(chart({ readOnly: true, onValueChange: change }));
    const tryAll = () => {
      fireEvent.keyDown(slider("Jan"), { key: "ArrowUp" });
      press(spot(0, 90));
      lift(spot(0, 90));
    };
    tryAll();
    expect(slider("Jan")).toBeEnabled();
    expect(slider("Jan")).toHaveAttribute("aria-readonly", "true");
    rerender(chart({ disabled: true, onValueChange: change }));
    tryAll();
    expect(slider("Jan")).toBeDisabled();
    expect(change).not.toHaveBeenCalled();
  });

  it("can be filled in from nothing", () => {
    render(chart({ data: rows.map((row) => ({ ...row, plan: null })), max: undefined }));
    expect(values()).toEqual(["No data", "No data", "No data", "No data"]);
    fireEvent.keyDown(slider("Feb"), { key: "ArrowUp" });
    expect(values()[1]).toBe("1");
  });

  it("compares with other values, and has both in the table", () => {
    render(chart({ compare: { key: "last", label: "Last year" }, valueLabel: "Plan now" }));
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Last year" })).toBeInTheDocument();
    expect(
      within(within(table).getAllByRole("row")[3] as HTMLElement)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["20", "No data"]);
  });

  it("renders on a server, with no rows too", () => {
    expect(renderToString(chart())).toContain('aria-valuetext="40"');
    expect(renderToString(chart({ data: [] }))).toContain("No data");
  });
});

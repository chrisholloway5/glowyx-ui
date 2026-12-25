import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BumpChart, type BumpChartProps } from "./bump-chart.js";
import { ChartZoom } from "./chart-zoom.js";

const rows = [
  { month: "Jan", oak: 30, birch: 20, cedar: 10, elm: 5 },
  { month: "Feb", oak: 25, birch: 25, cedar: 40, elm: null },
  { month: "Mar", oak: 10, birch: 30, cedar: 50, elm: 20 },
];
type Row = (typeof rows)[number];
const series = [
  { key: "oak", label: "Oak" },
  { key: "birch", label: "Birch" },
  { key: "cedar", label: "Cedar" },
  { key: "elm", label: "Elm" },
] as const;

const chart = (props: Partial<BumpChartProps<Row>> = {}) => (
  <BumpChart
    data={rows}
    index="month"
    series={series}
    label="League"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string, key?: string) =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      `[data-slot="bump-chart-${name}"]${key ? `[data-series="${key}"]` : ""}`,
    ),
  );
/** Each dot of a series: its number and how far down it is, in percent. */
const dots = (key: string) =>
  slots("dot", key).map((dot) => [dot.textContent, Number.parseFloat(dot.style.top)]);
/** The lines that aren't faded, or none when all are clear. */
const forward = () => {
  const clear = series.filter(({ key }) => !slots("dot", key)[0]?.classList.contains("opacity-20"));
  return clear.length === series.length ? [] : clear.map(({ key }) => key);
};
const slider = () => screen.getByRole("slider", { name: "League" });
const says = () => slider().getAttribute("aria-valuetext");
const names = (side: string) =>
  Array.from(
    document.querySelectorAll(
      `[data-slot="bump-chart-end-labels"][data-side="${side}"] [data-slot="bump-chart-end-label"]`,
    ),
  )
    .map((name) => ({
      text: name.textContent?.trim(),
      top: Number.parseFloat((name as HTMLElement).style.top),
    }))
    .sort((a, b) => a.top - b.top)
    .map(({ text }) => text);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BumpChart", () => {
  it("has the first place on top, whichever value is first", () => {
    const { rerender } = render(chart());
    expect(dots("oak")[0]).toEqual(["1", 12.5]);
    expect(dots("elm")[0]).toEqual(["4", 87.5]);
    rerender(chart({ order: "lowest" }));
    expect(dots("elm")[0]).toEqual(["1", 12.5]);
    expect(dots("oak")[0]).toEqual(["4", 87.5]);
  });

  it("shows both dots of a shared place, each with its number", () => {
    render(chart());
    expect([dots("oak")[1], dots("birch")[1]]).toEqual([
      ["2", 37.5],
      ["2", 62.5],
    ]);
  });

  it("fades a line out where it has no place, and in again", () => {
    render(chart());
    // Elm: a dot in January, none in February, one in March, and no line that joins them.
    expect(dots("elm").map(([place]) => place)).toEqual(["4", "3"]);
    const stubs = slots("line", "elm").map((path) => path.getAttribute("d") ?? "");
    expect(stubs).toHaveLength(2);
    expect(stubs[0]).toMatch(/^M0 87\.5C.* 50 100$/);
    expect(stubs[1]).toMatch(/^M50 100C.* 100 62\.5$/);
    const masks = slots("fades").map((fade) => fade.style.maskImage);
    expect(masks[0]).toMatch(/\) 0%, transparent/);
    expect(masks[1]).toMatch(/transparent .*\) 100%\)$/);
  });

  it("stops at the last place it was asked for, and has all in the table", () => {
    render(chart({ top: 2 }));
    expect(slots("dot", "elm")).toHaveLength(0);
    expect(dots("cedar").map(([place]) => place)).toEqual(["1", "1"]);
    const january = within(screen.getByRole("table")).getAllByRole("row")[1] as HTMLElement;
    expect(
      within(january)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["1 (30)", "2 (20)", "3 (10)", "4 (5)"]);
  });

  it("names the lines in the order of their first and their last places", () => {
    render(chart());
    expect(names("start")).toEqual(["Oak", "Birch", "Cedar", "Elm"]);
    expect(names("end")).toEqual(["Cedar", "Birch", "Elm", "Oak"]);
  });

  it("doesn't name a line that has left at the period where it isn't", () => {
    render(chart({ data: rows.slice(0, 2) }));
    expect(names("end")).toEqual(["Cedar", "Oak", "Birch"]);
  });

  it("speaks the first five places, and follows one line with Up and Down", async () => {
    const seven = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`t${n}`, 10 - n]));
    const { unmount } = render(
      <BumpChart
        data={[{ week: "W1", ...seven } as Record<string, string | number>]}
        index="week"
        series={Object.keys(seven).map((key) => ({ key: key as never, label: key }))}
        label="League"
        locale="en-US"
      />,
    );
    expect(says()).toBe("W1: 1 t1, 2 t2, 3 t3, 4 t4, 5 t5, and 2 more");
    unmount();

    render(chart());
    const user = userEvent.setup();
    await user.tab();
    expect(says()).toBe("Mar: 1 Cedar, 2 Birch, 3 Elm, 4 Oak");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(says()).toBe("Mar, Birch: place 2, no change");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(says()).toBe("Mar, Oak: place 4, down 2");
    expect(slots("dot", "cedar")[0]).toHaveClass("opacity-20");
    expect(slots("dot", "oak")[0]).not.toHaveClass("opacity-20");
    // After the last come all of them again.
    await user.keyboard("{ArrowDown}");
    expect(says()).toBe("Mar: 1 Cedar, 2 Birch, 3 Elm, 4 Oak");
  });

  it("takes the places themselves, without a value to show", () => {
    render(
      chart({ values: "rank", data: [{ month: "Jan", oak: 2, birch: 1, cedar: 0, elm: null }] }),
    );
    expect(says()).toBe("Jan: 1 Birch, 2 Oak");
    expect(screen.getByRole("table")).not.toHaveTextContent("(");
  });

  it("counts up and down from the period before in time, whatever the order of the rows", async () => {
    render(
      <BumpChart
        data={[
          { day: "2026-03-01", oak: 9, birch: 1 },
          { day: "2026-02-01", oak: 1, birch: 9 },
        ]}
        index="day"
        indexScale="time"
        series={series.slice(0, 2) as never}
        label="League"
        locale="en-US"
      />,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(says()).toMatch(/^March 2026, Oak: place 1, up 1$|^Mar 1, 2026, Oak: place 1, up 1$/);
  });

  it("brings the line under a pointer forward, also between two periods, and lets go of it", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      ...{ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 },
      toJSON: () => ({}),
    });
    render(chart());
    const plot = slots("view")[0] as HTMLElement;
    // Halfway from the first place in January to the second in February.
    fireEvent.pointerMove(plot, { clientX: 100, clientY: 50, pointerType: "mouse" });
    expect(slots("dot", "oak")[0]).not.toHaveClass("opacity-20");
    expect(slots("dot", "cedar")[0]).toHaveClass("opacity-20");
    fireEvent.pointerOut(plot, { pointerType: "mouse" });
    fireEvent.pointerLeave(plot, { pointerType: "mouse" });
    expect(slots("dot").some((dot) => dot.classList.contains("opacity-20"))).toBe(false);
  });

  describe("with a legend", () => {
    const at = (clientY: number) => ({ clientX: 2, clientY, pointerType: "mouse" });
    const [oak, cedar] = [at(25), at(125)];
    const plot = () => slots("view")[0] as HTMLElement;
    const name = (label: string) => screen.getByRole("button", { name: new RegExp(label) });
    beforeEach(() => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 400, 200),
      );
      render(chart({ legend: "toggle" }));
    });

    it.each([
      ["another line", oak, "oak"],
      ["the same line", cedar, "cedar"],
    ])("goes from the arrow keys to a mouse on %s with its first move", (_, line, key) => {
      act(() => slider().focus());
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(forward()).toEqual(["cedar"]);
      fireEvent.pointerMove(plot(), line);
      expect(forward()).toEqual([key]);
    });

    it("goes by the arrow keys or by the name under the mouse, whichever came last", () => {
      act(() => slider().focus());
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      fireEvent.pointerOver(name("Oak"), { pointerType: "mouse" });
      expect(forward()).toEqual(["oak"]);
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(forward()).toEqual(["birch"]);
      fireEvent.pointerOut(name("Oak"), { pointerType: "mouse" });
      expect(forward()).toEqual(["birch"]);
      // The keys let go of their own line only.
      fireEvent.pointerOver(name("Oak"), { pointerType: "mouse" });
      act(() => slider().blur());
      expect(forward()).toEqual(["oak"]);
    });

    it("goes with a quick mouse from a line to a name in the legend", () => {
      fireEvent.pointerMove(plot(), oak);
      expect(forward()).toEqual(["oak"]);
      // One event, which React turns into leaving the plot and entering the name.
      fireEvent.pointerOut(plot(), { ...oak, relatedTarget: name("Birch") });
      expect(forward()).toEqual(["birch"]);
      fireEvent.pointerOut(name("Birch"), { pointerType: "mouse" });
      expect(forward()).toEqual([]);
    });

    it("goes with a quick mouse from a name in the legend to its own line", () => {
      fireEvent.pointerOver(name("Oak"), { pointerType: "mouse" });
      expect(forward()).toEqual(["oak"]);
      act(() => {
        fireEvent.pointerOut(name("Oak"), { pointerType: "mouse", relatedTarget: plot() });
        fireEvent.pointerMove(plot(), oak);
      });
      expect(forward()).toEqual(["oak"]);
    });

    it("goes with a quick mouse to another line and back", () => {
      fireEvent.pointerMove(plot(), oak);
      act(() => {
        fireEvent.pointerMove(plot(), cedar);
        fireEvent.pointerMove(plot(), oak);
      });
      expect(forward()).toEqual(["oak"]);
    });
  });

  it("keeps the line under a finger that is lifted, and picks it with a tap", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    const plot = slots("view")[0] as HTMLElement;
    const finger = { clientX: 2, clientY: 25, pointerType: "touch" };
    // The first tap shows the line, and the second picks it.
    for (const picked of [0, 1]) {
      fireEvent.pointerDown(plot, finger);
      fireEvent.pointerOut(plot, finger);
      fireEvent.click(plot, finger);
      expect(forward()).toEqual(["oak"]);
      expect(onValueChange).toHaveBeenCalledTimes(picked);
    }
    expect(onValueChange).toHaveBeenLastCalledWith("oak");
  });

  it("keeps the line under a pointer forward while a ChartZoom zooms and is dragged", () => {
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    const data = Array.from({ length: 21 }, (_, i) => ({ ...rows[0], month: `M${i}` }) as Row);
    render(chart({ data, children: <ChartZoom /> }));
    const plot = slots("view")[0] as HTMLElement;
    const mouse = { clientX: 200, clientY: 25, pointerType: "mouse", pointerId: 1, button: 0 };
    const frame = () => act(() => vi.advanceTimersByTime(20));
    fireEvent.pointerMove(plot, { ...mouse, buttons: 0 });
    expect(forward()).toEqual(["oak"]);
    fireEvent.wheel(plot, { ...mouse, deltaY: -100, ctrlKey: true });
    frame();
    expect(forward()).toEqual(["oak"]);
    fireEvent.pointerDown(plot, { ...mouse, buttons: 1 });
    fireEvent.pointerMove(plot, { ...mouse, buttons: 1, clientX: 190 });
    frame();
    expect(forward()).toEqual(["oak"]);
  });

  it("picks the line that is followed, by keyboard and by its button", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    const user = userEvent.setup();
    expect(screen.getByText("Point at a line to select it")).toBeInTheDocument();
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("cedar");
    expect(says()).toBe("Mar, Cedar: place 1, no change, selected");
    await user.click(screen.getByRole("button", { name: "Deselect Cedar" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("keeps the colour of what is highlighted, and of eight series at most", () => {
    const { unmount } = render(chart({ highlight: "cedar" }));
    const color = (key: string) => slots("dot", key)[0]?.style.getPropertyValue("--chart-color");
    expect(color("cedar")).toContain("--chart-3");
    expect(color("oak")).toContain("--muted-foreground");
    // In front of the others.
    expect(slots("front")[0]).toContainElement(slots("dot", "cedar")[0] as HTMLElement);
    unmount();
    const nine = Array.from({ length: 9 }, (_, i) => ({ key: `t${i}`, label: `Team ${i}` }));
    render(
      <BumpChart
        data={[Object.fromEntries(nine.map(({ key }, i) => [key, i]))] as never}
        index={"week" as never}
        series={nine as never}
        label="League"
      />,
    );
    expect(color("t7")).toContain("--chart-8");
    expect(color("t8")).toContain("--muted-foreground");
  });

  it("leaves the others their colours when the picked series isn't there", () => {
    render(chart({ value: "gone", highlight: ["gone", "too"] }));
    expect(slots("dot", "oak")[0]?.style.getPropertyValue("--chart-color")).toContain("--chart-1");
  });

  it("has lines without dots where those would touch, but for a place that stands alone", () => {
    const days = Array.from({ length: 90 }, (_, day) => ({
      month: `Day ${day}`,
      oak: 2,
      birch: 1,
      cedar: day === 40 ? 3 : null,
      elm: null,
    }));
    render(chart({ data: days as never }));
    expect(slots("dot").map((dot) => dot.dataset.series)).toEqual(["cedar"]);
    expect(slots("line", "oak")).toHaveLength(1);
  });

  it("names a single period once", () => {
    render(chart({ data: rows.slice(0, 1) }));
    expect(names("start")).toEqual([]);
    expect(names("end")).toEqual(["Oak", "Birch", "Cedar", "Elm"]);
  });

  it("draws ribbons as thick as their values, and a single period as columns", () => {
    const { rerender } = render(chart({ variant: "ribbon", data: rows.slice(0, 1) }));
    const height = (key: string) => Number.parseFloat(slots("column", key)[0]?.style.height ?? "");
    expect(height("oak") / height("cedar")).toBeCloseTo(3, 1);
    expect(slots("dot")).toHaveLength(0);
    rerender(chart({ variant: "ribbon" }));
    expect(slots("column")).toHaveLength(0);
    expect(slots("ribbon", "cedar")).toHaveLength(1);
  });

  it("has a legend in place of names, and an empty text without rows", () => {
    const { rerender } = render(chart({ labels: "none" }));
    expect(slots("end-label")).toHaveLength(0);
    expect(
      slots("legend").length + document.querySelectorAll('[data-slot^="chart-legend"]').length,
    ).toBeGreaterThan(0);
    rerender(chart({ data: [] }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
  });

  it("draws the finished chart on a server", () => {
    const html = renderToString(chart());
    expect(html.match(/data-slot="bump-chart-dot"/g)).toHaveLength(11);
  });
});

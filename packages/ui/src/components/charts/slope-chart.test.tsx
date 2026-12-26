import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SlopeChart, type SlopeChartProps } from "./slope-chart.js";

const rows = [
  { land: "Norway", before: 34, middle: 40, after: 51 },
  { land: "Peru", before: 45, middle: null, after: 30 },
  { land: "Japan", before: 40, middle: 42, after: 40 },
  { land: "Chad", before: 20, middle: 25, after: null },
];
type Row = (typeof rows)[number];
const two = [
  { key: "before", label: "2015" },
  { key: "after", label: "2025" },
] as const;
const three = [two[0], { key: "middle", label: "2020" }, two[1]] as const;

const chart = (props: Partial<SlopeChartProps<Row>> = {}) => (
  <SlopeChart
    data={rows}
    index="land"
    columns={two}
    label="Lands"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string, line?: string) =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      `[data-slot="slope-chart-${name}"]${line ? `[data-series="${line}"]` : ""}`,
    ),
  );
const labels = (side: "start" | "end") =>
  Array.from(
    document.querySelectorAll<HTMLElement>(`[data-side="${side}"] [data-slot="slope-chart-label"]`),
  )
    .filter((label) => !label.classList.contains("invisible"))
    .map((label) => ({
      text: Array.from(label.querySelectorAll("bdi, [data-slot=slope-chart-name]"))
        .map((part) => part.textContent)
        .join(" "),
      top: Number.parseFloat(label.style.top),
    }))
    .sort((a, b) => a.top - b.top);
const slider = () => screen.getByRole("slider", { name: "Lands" });
const says = () => slider().getAttribute("aria-valuetext");
const colorOfLine = (line: string) =>
  slots("back")[0]
    ?.querySelector<SVGElement>(`path[data-series="${line}"]`)
    ?.style.getPropertyValue("--chart-color");

afterEach(() => vi.restoreAllMocks());

describe("SlopeChart", () => {
  it("has names and values at both ends, in the order of the values", () => {
    render(chart());
    expect(labels("start").map(({ text }) => text)).toEqual([
      "Peru 45",
      "Japan 40",
      "Norway 34",
      "Chad 20",
    ]);
    expect(labels("end").map(({ text }) => text)).toEqual(["51 Norway", "40 Japan", "30 Peru"]);
  });

  it("leaves the names to the last axis, or out", () => {
    const { rerender } = render(chart({ labels: "end" }));
    expect(labels("start").map(({ text }) => text)).toEqual(["45", "40", "34", "20"]);
    expect(labels("end")[0]?.text).toBe("51 Norway");
    rerender(chart({ labels: "values" }));
    expect(labels("end").map(({ text }) => text)).toEqual(["51", "40", "30"]);
    expect(slots("stopped")).toHaveLength(0);
  });

  it("names a line that stops early beside its last dot", () => {
    render(chart({ columns: three }));
    expect(slots("stopped").map((name) => [name.textContent, name.style.left])).toEqual([
      ["Chad", "50%"],
    ]);
  });

  it("keeps the names of lines that stop close together apart, and those that changed most", () => {
    const gone = Array.from({ length: 20 }, (_, i) => ({
      land: `Land ${i}`,
      before: 50,
      middle: 50 + i / 10,
      after: i === 0 ? 0 : null,
    }));
    render(chart({ data: gone, columns: three, size: "sm" }));
    const all = slots("stopped").filter((name) => !name.classList.contains("invisible"));
    // 124px of plot for names of 16px.
    expect(all.map(({ textContent }) => textContent)).toEqual(
      [13, 14, 15, 16, 17, 18, 19].map((i) => `Land ${i}`),
    );
    for (const place of ["under", "beside"]) {
      const tops = all
        .map((name) => name.style.getPropertyValue(`--glowyx-slope-chart-${place}`))
        .map((top) => (Number.parseFloat(top) / 100) * 124)
        .sort((a, b) => a - b);
      tops.slice(1).forEach((top, i) => {
        expect(top - (tops[i] as number)).toBeGreaterThan(15.9);
      });
    }
  });

  it("passes dashed over a column without a value", () => {
    render(chart({ columns: three }));
    const paths = (line: string) =>
      slots("line", line).map((path) => [
        path.hasAttribute("data-gap"),
        path
          .getAttribute("d")
          ?.match(/[ML]\d+/g)
          ?.join(""),
      ]);
    expect(paths("Peru")).toEqual([[true, "M0L100"]]);
    expect(paths("Norway")).toEqual([[false, "M0L50M50L100"]]);
    expect(paths("Chad")).toEqual([[false, "M0L50"]]);
  });

  it("colours the way that a line went, and none that stayed", () => {
    const { rerender } = render(chart());
    const [up, down, same] = ["Norway", "Peru", "Japan"].map(colorOfLine);
    expect(up).toContain("--chart-up");
    expect(down).toContain("--chart-down");
    expect(same).toContain("--muted-foreground");
    rerender(chart({ goodWhen: "down" }));
    expect(colorOfLine("Norway")).toBe(down);
    expect(colorOfLine("Peru")).toBe(up);
    expect(colorOfLine("Japan")).toBe(same);
  });

  it("greys all but the highlighted lines, and none for a name that isn't there", () => {
    const { rerender } = render(chart({ highlight: ["Peru"] }));
    expect(colorOfLine("Peru")).toContain("--chart-down");
    expect(colorOfLine("Norway")).toContain("22%");
    // The highlighted one is drawn last, so that none covers it.
    expect(slots("line").at(-1)?.dataset.series).toBe("Peru");
    rerender(chart({ highlight: "Atlantis" }));
    expect(colorOfLine("Norway")).toContain("--chart-up");
    // The picked line has left the data: the highlighted one is in front again.
    rerender(chart({ highlight: "Peru", value: "Atlantis" }));
    expect(colorOfLine("Norway")).toContain("22%");
  });

  it("says every column and the change, in the order of the data", async () => {
    render(chart({ columns: three }));
    expect(says()).toBe("Norway: 2015 34, 2020 40, 2025 51, up 17");
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(says()).toBe("Peru: 2015 45, 2020 No data, 2025 30, down 15");
    await user.keyboard("{ArrowRight}");
    expect(says()).toBe("Japan: 2015 40, 2020 42, 2025 40, no change");
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(says()).toMatch(/^Norway/);
  });

  it("goes up and down by where the lines end", async () => {
    render(chart());
    const user = userEvent.setup();
    await user.tab();
    const names: (string | undefined)[] = [];
    for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp"]) {
      await user.keyboard(`{${key}}`);
      names.push(says()?.split(":")[0]);
    }
    // 51 Norway, 40 Japan, 30 Peru, and Chad, which stopped at 20.
    expect(names).toEqual(["Japan", "Peru", "Chad", "Chad", "Peru"]);
  });

  it("means the line that is nearest to the pointer, also far from its ends", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    render(chart({ data: rows.slice(0, 2) }));
    const view = slots("view")[0] as HTMLElement;
    const [from, to] = slots("dot", "Norway").map((dot) => Number.parseFloat(dot.style.top) * 2);
    fireEvent.pointerMove(view, {
      clientX: 100,
      clientY: (from as number) * 0.75 + (to as number) * 0.25 + 3,
      pointerType: "mouse",
    });
    expect(
      screen.getByText("Norway", { selector: "[data-slot=chart-tooltip-title]" }),
    ).toBeVisible();
    expect(slots("active")[0]?.querySelector("path")?.getAttribute("data-series")).toBe("Norway");
    fireEvent.pointerMove(view, { clientX: 200, clientY: 1, pointerType: "mouse" });
    expect(slots("active")).toHaveLength(0);
  });

  it("shows a line while the mouse is on its name, and picks it by a press there", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    const name = document.querySelector('[data-side="end"] [data-series="Peru"]') as HTMLElement;
    const user = userEvent.setup();
    await user.hover(name);
    expect(slots("active")[0]?.querySelector("path")?.getAttribute("data-series")).toBe("Peru");
    await user.click(name);
    expect(onValueChange).toHaveBeenLastCalledWith("Peru");
    expect(colorOfLine("Norway")).toContain("22%");
    await user.unhover(name);
    expect(slots("active")).toHaveLength(0);
  });

  it("picks by Enter and by the button, and lets go again", async () => {
    render(chart({ defaultValue: "Japan" }));
    expect(says()).toBe("Japan: 2015 40, 2025 40, no change, selected");
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowLeft}{Enter}");
    expect(says()).toMatch(/^Peru.*selected$/);
    await user.click(screen.getByRole("button", { name: "Deselect Peru" }));
    expect(says()).not.toContain("selected");
    expect(colorOfLine("Japan")).toContain("--muted-foreground");
  });

  it("keeps the labels of thirty lines apart, those that moved most and the highlighted one first", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      land: `Land ${i}`,
      before: 50 + i / 10,
      middle: null,
      after: 50 + i / 5,
    }));
    render(chart({ data: many, size: "lg", highlight: "Land 0" }));
    const all = labels("end");
    // 348px of plot for labels of 16px.
    expect(all.length).toBeGreaterThan(19);
    expect(all.length).toBeLessThan(30);
    all.forEach(({ top }, i) => {
      if (i > 0) expect(((top - (all[i - 1]?.top ?? 0)) / 100) * 348).toBeGreaterThan(15.9);
    });
    const shown = all.map(({ text }) => Number(text.split("Land ")[1]));
    expect(shown).toEqual([...shown].sort((a, b) => b - a));
    expect(shown).toContain(0);
    expect(shown).toContain(29);
    expect(shown).not.toContain(1);
    expect(slots("lead").length).toBeGreaterThan(0);
  });

  it("ranks: the first on top, shared places on two lines, and the value beside the place", () => {
    const { rerender } = render(chart({ rank: true }));
    expect(labels("start").map(({ text }) => text)).toEqual([
      "Peru 1",
      "Japan 2",
      "Norway 3",
      "Chad 4",
    ]);
    expect(says()).toBe("Norway: 2015 3 (34), 2025 1 (51), up 2");
    rerender(chart({ rank: true, goodWhen: "down" }));
    expect(labels("end").map(({ text }) => text)).toEqual(["1 Peru", "2 Japan", "3 Norway"]);
    // Up in a ranking is always the good way.
    expect(colorOfLine("Peru")).toContain("--chart-up");
    rerender(
      chart({ rank: true, data: rows.map((row) => ({ ...row, after: 7 })), colorBy: "row" }),
    );
    expect(labels("end").map(({ text }) => text.split(" ")[0])).toEqual(["1", "1", "1", "1"]);
    expect(new Set(labels("end").map(({ top }) => top)).size).toBe(4);
  });

  it("calls the way between two percentages points", () => {
    render(
      chart({
        data: [{ land: "Norway", before: 0.34, middle: null, after: 0.51 }],
        format: { style: "percent" },
      }),
    );
    expect(says()).toBe("Norway: 2015 34%, 2025 51%, up 17 points");
  });

  it("has a table in the order of the data, with the change", () => {
    render(chart());
    const table = within(screen.getByRole("table"));
    expect(table.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
      "land",
      "2015",
      "2025",
      "Change",
    ]);
    expect(table.getAllByRole("row").map((row) => row.textContent)).toEqual([
      "land20152025Change",
      "Norway3451up 17",
      "Peru4530down 15",
      "Japan4040no change",
      "Chad20No dataNo data",
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "4 lines from 2015 to 2025: 1 up, 1 down, 1 unchanged. The largest change is Norway, up 17.",
    );
  });

  it("keeps two lines of one name apart, and takes the ids of a field", async () => {
    const onValueChange = vi.fn();
    const twins = [
      { land: "Georgia", code: "GE", before: 1, middle: null, after: 5 },
      { land: "Georgia", code: "US", before: 4, middle: null, after: 2 },
    ];
    const { rerender } = render(chart({ data: twins }));
    expect(slots("label")).toHaveLength(4);
    rerender(
      <SlopeChart
        data={twins}
        index="land"
        idKey="code"
        columns={two}
        label="Lands"
        locale="en-US"
        onValueChange={onValueChange}
      />,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("US");
  });

  it("has a right picture for nothing, one line, one column, and values without a logarithm", () => {
    const { rerender } = render(chart({ data: [] }));
    expect(screen.getByText("No data")).toBeVisible();
    rerender(chart({ data: rows.slice(0, 1), columns: [two[0]] }));
    expect(says()).toBe("Norway: 2015 34");
    expect(labels("end").map(({ text }) => text)).toEqual(["34 Norway"]);
    rerender(
      chart({
        valueScale: "log",
        data: [{ land: "Norway", before: 0, middle: null, after: 5 }, ...rows.slice(1)],
      }),
    );
    expect(says()).toBe("Norway: 2015 No data, 2025 5");
    expect(document.body.innerHTML).not.toContain("NaN");
  });

  it("draws the finished chart on a server", () => {
    const html = renderToString(chart());
    expect(html).toContain("slope-chart-label");
    expect(html).toContain("M0 ");
  });
});

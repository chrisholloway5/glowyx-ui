import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { addDays } from "../../lib/date-utils.js";
import { usualRange, usualStanding } from "../../lib/usual-range-math.js";
import { UsualRangeChart, type UsualRangeChartProps } from "./usual-range-chart.js";

/** The first ten days of May of the years from 2014 to 2024: each year is worth itself less 2000. */
const years = (from: number, to: number, value: (year: number, day: number) => number | null) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).flatMap((year) =>
    Array.from({ length: 10 }, (_, d) => ({
      date: `${year}-05-${String(d + 1).padStart(2, "0")}`,
      value: value(year, d + 1),
    })),
  );
const may = years(2014, 2024, (year) => year - 2000);
const on = (rows: ReturnType<typeof usualRange>, day: string) =>
  rows.find((row) => row.day.endsWith(day));

describe("usualRange", () => {
  it("lays the latest year over the usual range of the ten before", () => {
    const rows = usualRange(may, { smooth: 1 });
    expect(rows).toHaveLength(365);
    expect(on(rows, "-05-03")).toEqual({
      day: "2024-05-03",
      now: 24,
      low: 14.9,
      middle: 18.5,
      high: 22.1,
      min: 14,
      max: 23,
      years: 10,
      rank: 10,
      above: 0,
    });
    expect(on(rows, "-04-30")).toMatchObject({
      now: null,
      low: null,
      max: null,
      years: 0,
      rank: null,
      above: null,
    });
  });

  it("takes the year, the years and the edges that it is given", () => {
    const rows = usualRange(may, {
      smooth: 1,
      year: 2022,
      history: [2014, 2015, 2022, 2023, 2024],
      band: [1, 0],
    });
    expect(on(rows, "-05-01")).toMatchObject({ now: 22, min: 14, max: 24 });
    const turned = usualRange(may, {
      smooth: 1,
      history: [2014, 2015, 2016, 2017, 2018],
      band: [1, 0],
    });
    expect(on(turned, "-05-01")).toMatchObject({ low: 14, high: 18, years: 5 });
    expect(on(rows, "-05-01")).toMatchObject({ years: 4, rank: 2, above: 2, low: null });
    // Without a history of one's own only the years before count.
    expect(on(usualRange(may, { smooth: 1, year: 2016 }), "-05-01")).toMatchObject({
      years: 2,
      min: 14,
      max: 15,
    });
  });

  it("takes a smoothing that is no number as none, and a day that is none as the 1st of January", () => {
    expect(on(usualRange(may, { smooth: Number.NaN }), "-05-03")?.now).toBe(24);
    for (const yearStart of ["13-40", "7-1", "soon"]) {
      expect(usualRange(may, { yearStart })[0]?.day).toBe("2024-01-01");
    }
  });

  it("makes no band of fewer than five years", () => {
    const rows = usualRange(
      years(2021, 2024, (year) => year),
      { smooth: 1 },
    );
    expect(on(rows, "-05-01")).toMatchObject({
      years: 3,
      low: null,
      middle: null,
      high: null,
      min: 2021,
      max: 2023,
    });
  });

  it("puts 29 February with the 28th", () => {
    const rows = usualRange(
      [
        { date: "2024-02-28", value: 10 },
        { date: "2024-02-29", value: 20 },
        { date: "2024-03-01", value: 7 },
      ],
      { smooth: 1 },
    );
    expect(on(rows, "-02-28")?.now).toBe(15);
    expect(on(rows, "-02-29")).toBeUndefined();
    expect(on(rows, "-03-01")?.now).toBe(7);
  });

  it("begins a year where it is told to", () => {
    const rows = usualRange(
      [
        { date: "2024-06-30", value: 1 },
        { date: "2024-07-01", value: 2 },
        { date: "2025-06-30", value: 3 },
      ],
      { smooth: 1, yearStart: "07-01" },
    );
    expect(rows[0]).toMatchObject({ day: "2024-07-01", now: 2 });
    expect(rows[364]).toMatchObject({ day: "2025-06-30", now: 3, max: 1 });
    for (const yearStart of ["7-1", "02-29", "13-01", ""]) {
      expect(usualRange(may, { yearStart })[0]?.day).toBe("2024-01-01");
    }
  });

  it("averages a day with those before it, over the new year and February, and keeps gaps", () => {
    const around = [
      { date: "2023-12-31", value: 3 },
      { date: "2024-01-01", value: 6 },
      { date: "2024-01-02", value: 12 },
      { date: "2024-02-27", value: 1 },
      { date: "2024-02-28", value: 3 },
      { date: "2024-02-29", value: 5 },
      { date: "2024-03-01", value: 10 },
      { date: "2024-01-04", value: 100 },
      { date: "2024-01-05", value: null },
    ];
    const rows = usualRange(around, { smooth: 3, year: 2024 });
    expect(rows[0]?.now).toBe(4.5);
    expect(rows[1]?.now).toBe(7);
    expect(on(rows, "-01-03")?.now).toBeNull();
    // The 3rd isn't there, and the average is of the two that are.
    expect(on(rows, "-01-04")?.now).toBe(56);
    expect(on(rows, "-01-05")?.now).toBeNull();
    // 29 February is in the 28th, and takes no place among the three.
    expect(on(rows, "-02-28")?.now).toBe(2.5);
    expect(on(rows, "-03-01")?.now).toBe(5);
    expect(usualRange(around, { smooth: 0, year: 2024 })[0]?.now).toBe(6);
  });

  it("knows of a jump on its day, and not before it", () => {
    const data = years(2014, 2024, (year, day) =>
      year < 2024 ? year - 2000 : day < 6 ? 18 : 1000,
    );
    const rows = usualRange(data, { smooth: 7 });
    expect(usualStanding(rows)).toMatchObject({ side: "above", since: "2024-05-06" });
  });

  it("takes seven times 0.1 for as much as four times 0.1", () => {
    // Four days this year, and seven in the years before: their sums differ in the 17th digit.
    const data = years(2014, 2024, (year, day) => (year === 2024 && day < 7 ? null : 0.1));
    const rows = usualRange(data, { smooth: 7 });
    expect(on(rows, "-05-10")).toMatchObject({ now: 0.1, low: 0.1, high: 0.1, rank: 0, above: 0 });
    expect(usualStanding(rows)?.side).toBe("inside");
  });

  it("leaves out what is no day or no number, and takes the mean of two rows of a day", () => {
    const rows = usualRange(
      [
        { date: "2024-02-30", value: 1 },
        { date: "2024-05-01", value: Number.NaN },
        { date: "2024-05-02", value: 2 },
        { date: "2024-05-02", value: 4 },
      ],
      { smooth: 1 },
    );
    expect(on(rows, "-05-01")?.now).toBeNull();
    expect(on(rows, "-05-02")?.now).toBe(3);
    expect(usualRange([{ date: "x", value: 1 }])).toEqual([]);
  });

  it("finds since when this year is outside, without a gap", () => {
    const data = years(2014, 2024, (year, day) =>
      year < 2024 ? year - 2000 : ([0, 20, 0, null, 0, 0, 0, 30, 30, 30][day - 1] ?? null),
    );
    const at = (until: number) =>
      usualStanding(
        usualRange(
          data.filter((point) => point.date <= addDays("2024-05-01", until - 1)),
          { smooth: 1, year: 2024 },
        ),
      );
    expect(at(2)).toMatchObject({ side: "inside", at: "2024-05-02", since: "2024-05-02" });
    expect(at(3)).toMatchObject({ side: "below", since: "2024-05-03", above: 10, rank: 0 });
    // The gap on the 4th ends the stretch: nobody knows what it was.
    expect(at(7)).toMatchObject({ side: "below", since: "2024-05-05", at: "2024-05-07" });
    expect(at(10)).toMatchObject({ side: "above", since: "2024-05-08", rank: 10 });
    expect(usualStanding([])).toBeNull();
  });
});

const chart = (props: Partial<UsualRangeChartProps> = {}) => (
  <UsualRangeChart
    data={may}
    label="Orders"
    valueLabel="Orders"
    locale="en-US"
    smooth={1}
    {...props}
  />
);
const summary = () =>
  document.getElementById(screen.getByRole("slider").getAttribute("aria-describedby") ?? "");
const standing = () => document.querySelector('[data-slot="usual-range-chart-standing"]');
const cells = (day: string) =>
  [
    ...(screen.getByRole("rowheader", { name: day }).closest("tr")?.querySelectorAll("td") ?? []),
  ].map((td) => td.textContent);

describe("UsualRangeChart", () => {
  it("says out of the ordinary with the day in words, once, and writes the table", () => {
    render(chart());
    const sentence =
      "Orders. Out of the ordinary since May 1, higher than in 10 of 10 years on May 10.";
    expect(standing()?.textContent).toBe(sentence);
    expect(standing()).toHaveAttribute("aria-hidden", "true");
    expect(summary()?.textContent).toBe(sentence);
    expect(cells("May 3")).toEqual([
      "24",
      "usual 14.9 to 22.1",
      "18.5",
      "14",
      "23",
      "higher than in 10 of 10 years",
    ]);
    expect(cells("April 30")).toEqual([
      "No data",
      "No data",
      "No data",
      "No data",
      "No data",
      "No data",
    ]);
  });

  it("lets the sentence be read where the app has words of its own for the summary", () => {
    render(chart({ description: "Orders a day." }));
    expect(standing()).not.toHaveAttribute("aria-hidden");
  });

  it("says each day with the usual range and the years", () => {
    render(chart());
    const slider = screen.getByRole<HTMLInputElement>("slider");
    fireEvent.change(slider, { target: { value: "122" } });
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "May 3: 24, usual 14.9 to 22.1, higher than in 10 of 10 years",
    );
  });

  it("says one day, within the range, and too few years", () => {
    const { rerender } = render(
      chart({
        data: years(2014, 2024, (year, day) => (year < 2024 ? year - 2000 : day < 10 ? 18 : 1)),
      }),
    );
    expect(standing()).toHaveTextContent(
      "Out of the ordinary on May 10, lower than in 10 of 10 years.",
    );
    rerender(chart({ data: years(2014, 2024, (year) => (year < 2024 ? year - 2000 : 18)) }));
    expect(standing()).toHaveTextContent("Within the usual range on May 10.");
    rerender(chart({ data: years(2021, 2024, (year) => year) }));
    expect(standing()).toHaveTextContent(
      "Too few earlier years for a usual range: 3, and 5 are needed.",
    );
    expect(document.querySelector('[data-series="band"]')).toBeNull();
  });

  it("says that the latest day has too few years, where the others have enough", () => {
    render(
      chart({
        data: years(2014, 2024, (year, day) =>
          day === 10 && year > 2016 && year < 2024 ? null : 1,
        ),
      }),
    );
    expect(standing()).toHaveTextContent(
      "Orders. Too few earlier years with a value on May 10: 3, and 5 are needed.",
    );
  });

  it("says as in all years where none differs, and never lower than in 0 of 10", () => {
    render(chart({ data: years(2014, 2024, () => 0) }));
    expect(cells("May 3").at(-1)).toBe("as in 10 of 10 years");
  });

  it("compares on the side it is out of, also with a narrow range", () => {
    // Above the range, though lower than in more years than not.
    render(
      chart({
        data: years(2014, 2024, (year) => (year < 2024 ? year : 2017.5)),
        band: [0.2, 0.3],
      }),
    );
    expect(standing()).toHaveTextContent("Out of the ordinary since May 1, higher than in 4 of 10");
    expect(cells("May 3").at(-1)).toBe("higher than in 4 of 10 years");
  });

  it("compares with the side it is said to be on, also below a range of the upper years", () => {
    const at = (value: number, band: [number, number]) => {
      const data = years(2014, 2024, (year) => (year === 2024 ? value : year - 2000));
      const { unmount } = render(chart({ data, band }));
      const compared = cells("May 3").at(-1);
      const sentence = standing()?.textContent;
      unmount();
      return [compared, sentence?.includes("Out of the ordinary")];
    };
    // Higher than six, and still below the range.
    expect(at(19.5, [0.8, 0.9])).toEqual(["lower than in 4 of 10 years", true]);
    expect(at(19.5, [0.1, 0.9])).toEqual(["higher than in 6 of 10 years", false]);
    expect(at(16.5, [0.1, 0.9])).toEqual(["lower than in 7 of 10 years", false]);
  });

  it("names only what it draws, and gives the band its place on the axis", () => {
    const { rerender } = render(chart({ data: may.filter(({ date }) => date > "2021") }));
    const legend = () =>
      [...document.querySelectorAll('[data-slot="chart-legend-row"]')].map(
        (row) => row.textContent,
      );
    // Three years before: their lowest and highest, but no usual range.
    expect(legend()).toEqual(["2024", "Lowest before", "Highest before"]);
    rerender(chart({ data: may.filter(({ date }) => date > "2024") }));
    expect(legend()).toEqual([]);
    rerender(chart({ show: ["band"] }));
    expect(legend()).toEqual(["2024", "Usual range"]);
    const area = document.querySelector('[data-slot="usual-range-chart-path-area"]');
    const heights = [...(area?.getAttribute("d") ?? "").matchAll(/[ML ][\d.-]+[ ,]([\d.-]+)/g)].map(
      ([, y]) => Number(y),
    );
    expect(heights.length).toBeGreaterThan(10);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...heights)).toBeLessThanOrEqual(100);
  });

  it("speaks of no usual range on a day that has none, in words and in the tooltip", () => {
    const walk = () => {
      const slider = screen.getByRole("slider");
      act(() => slider.focus());
      fireEvent.change(slider, { target: { value: "122" } });
      return [
        slider.getAttribute("aria-valuetext"),
        document.querySelector('[data-slot="chart-tooltip"]')?.textContent ?? "",
      ];
    };
    const { unmount } = render(chart({ data: may.filter(({ date }) => date > "2021") }));
    const [few, fewTip] = walk();
    expect(few).toBe("May 3: 24, higher than in 3 of 3 years");
    expect(fewTip).toContain("higher than in 3 of 3 years");
    expect(fewTip).not.toMatch(/usual/i);
    unmount();
    const alone = render(chart({ data: may.filter(({ date }) => date > "2024") }));
    const [one, oneTip] = walk();
    expect(one).toBe("May 3: 24");
    expect(oneTip).toContain("24");
    expect(oneTip).not.toContain("Compared");
    alone.unmount();
    render(chart());
    expect(walk()[1]).toMatch(/Usual range.*14\.9.*Compared/);
  });

  it("names a season after both its years", () => {
    render(chart({ yearStart: "03-01" }));
    expect(document.querySelector('[data-slot="chart-legend"]')).toHaveTextContent("2024–2025");
  });

  it("draws this year's line whole and in front of the others", () => {
    render(chart());
    const drawn = [...document.querySelectorAll('[data-slot="usual-range-chart-line"]')];
    expect(drawn.map((one) => one.getAttribute("data-series"))).toEqual([
      "min",
      "max",
      "middle",
      "now",
    ]);
    expect(drawn.at(-1)).not.toHaveAttribute("stroke-dasharray");
    // The thin grey lines are grey in the legend as well.
    expect(drawn.at(0)?.getAttribute("style")).toContain("--muted-foreground");
  });

  it("draws what it is asked for, and breaks the line at gaps", () => {
    const gaps = years(2014, 2024, (year, day) =>
      year === 2024 && day === 5 ? null : year - 2000,
    );
    const { rerender } = render(chart({ data: gaps }));
    const line = () =>
      document.querySelector('[data-slot="usual-range-chart-line"][data-series="now"]');
    expect(line()?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="usual-range-chart-path-area"]')).toHaveLength(1);
    expect(document.querySelector('[data-series="max"]')).not.toBeNull();
    rerender(chart({ data: gaps, show: [] }));
    expect(document.querySelector('[data-series="max"]')).toBeNull();
    expect(document.querySelector('[data-series="middle"]')).toBeNull();
    expect(document.querySelector('[data-series="band"]')).toBeNull();
  });

  it("names the average, and writes numbers in the reader's digits and words", () => {
    const { rerender } = render(chart({ smooth: 7 }));
    expect(summary()).toHaveTextContent("Orders, 7-day average.");
    // Whoever sees the chart reads it too: the numbers are not those of the day.
    expect(standing()).toHaveTextContent("Orders, 7-day average.");
    expect(
      screen.getByRole("columnheader", { name: "Orders (7-day average)" }),
    ).toBeInTheDocument();
    rerender(chart({ locale: "ar-EG" }));
    expect(standing()?.textContent).toContain("١٠");
  });

  it("never reads a value beside the range as its edge", () => {
    const data = years(2014, 2024, (year) => (year < 2024 ? 48 : 47.9996));
    render(chart({ data, format: { maximumFractionDigits: 0 } }));
    expect(cells("May 3")[0]).toBe("47.9996");
  });

  it("leaves out days after now, on the clock of the chart", () => {
    render(chart({ now: "2024-05-04T23:00:00Z", timeZone: "Asia/Tokyo" }));
    expect(standing()).toHaveTextContent("on May 5.");
  });

  it("draws this year alone, and the years before alone", () => {
    const { rerender } = render(chart({ data: may.filter(({ date }) => date > "2024") }));
    expect(cells("May 3")[0]).toBe("24");
    // Not "as in 0 of 0 years".
    expect(cells("May 3").slice(1)).toEqual(Array(5).fill("No data"));
    rerender(chart({ data: may, year: 2025 }));
    expect(cells("May 3").slice(0, 2)).toEqual(["No data", "usual 15 to 23"]);
    rerender(chart({ data: may, year: 1990 }));
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("says one year as one, and doesn't draw the band where it has a gap", () => {
    const { rerender } = render(chart({ data: may.filter(({ date }) => date > "2023") }));
    expect(cells("May 3").at(-1)).toBe("higher than in 1 of 1 year");
    rerender(
      chart({
        data: may.map((row) => (row.date.endsWith("-05-05") ? { ...row, value: null } : row)),
      }),
    );
    const paths = [...document.querySelectorAll("path")].map((path) => path.getAttribute("d"));
    expect(paths.length).toBeGreaterThan(3);
    expect(paths.join()).not.toMatch(/NaN|undefined/);
    const band = document.querySelector('[data-slot="usual-range-chart-path-area"]');
    expect(band?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
  });

  it("keeps the height that the app gives it, and else has the height of other charts", () => {
    const { container, rerender } = render(chart({ size: "sm" }));
    const own = () => container.querySelector("figure")?.className.split(" ") ?? [];
    const usual = "min-h-(--glowyx-chart-frame-height,--spacing(40))";
    expect(own()).toEqual(expect.arrayContaining(["h-auto", usual]));
    rerender(chart({ size: "sm", className: "h-24 w-80" }));
    expect(own()).toEqual(expect.arrayContaining(["h-24", "w-80", "min-h-min"]));
    expect(own()).not.toContain(usual);
    expect(own()).not.toContain("h-auto");
  });

  it("keeps the root's class and ref, and shows no data as no data", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(chart({ ref, className: "opacity-50" } as never));
    expect(ref.current).toHaveClass("opacity-50");
    rerender(chart({ data: [] }));
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders on a server and has no axe violations", async () => {
    expect(renderToString(chart())).toContain("Out of the ordinary");
    render(chart());
    await expectNoA11yViolations(document.body);
  });
});

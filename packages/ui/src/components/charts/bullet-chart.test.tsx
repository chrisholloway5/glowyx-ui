import { act, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { BulletChart, type BulletChartProps } from "./bullet-chart.js";

interface Row {
  name: string;
  now: number | null;
  goal?: number | undefined;
  last?: number | undefined;
  fewer?: boolean | undefined;
  unit?: Intl.NumberFormatOptions | undefined;
}
const rows: Row[] = [
  {
    name: "Revenue",
    now: 270,
    goal: 250,
    last: 210,
    unit: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
  },
  { name: "Complaints", now: 12, goal: 10, fewer: true },
  { name: "Visits", now: null },
];
const chart = (props: Partial<BulletChartProps<Row>> = {}) => (
  <BulletChart<Row>
    label="Targets"
    data={rows}
    index="name"
    valueKey="now"
    targetKey="goal"
    lowerIsBetterKey="fewer"
    formatKey="unit"
    bands={[100, 200, 300]}
    locale="en-US"
    {...props}
  />
);
const row = (name: string) => screen.getByRole("row", { name: new RegExp(`^${name}`) });
const parts = (name: string, part: string) =>
  Array.from(row(name).querySelectorAll<HTMLElement>(`[data-slot=bullet-chart-${part}]`));

describe("BulletChart", () => {
  it("is a table with name, figure, target and range in words", () => {
    render(chart({ indexLabel: "Measure" }));
    const table = screen.getByRole("table", { name: "Targets" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Measure", "Actual", "Target", "Range"]);
    expect(row("Revenue")).toHaveTextContent("Revenue$270$250Good");
  });

  it("turns the ranges round where less is better, and says so", () => {
    render(chart());
    expect(row("Complaints")).toHaveTextContent("lower is better1210Good");
    const shades = parts("Complaints", "band").map(
      (band) => /foreground\/(\d+)/.exec(band.className)?.[1],
    );
    expect(shades).toEqual(["14", "28", "45"]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("1 of 2 reach their target.");
  });

  it("draws no mark for what is missing", () => {
    render(chart());
    expect(row("Visits")).toHaveTextContent("VisitsNo dataNo dataNo data");
    expect(parts("Visits", "value")).toHaveLength(0);
    expect(parts("Visits", "target")).toHaveLength(0);
  });

  it("gives each row its own scale, longer for a value past the last range", () => {
    render(chart({ data: [{ name: "Far", now: 600, goal: 150 }] }));
    expect(parts("Far", "value")[0]?.style.width).toBe("100%");
    expect(parts("Far", "target")[0]?.style.insetInlineStart).toBe("25%");
    expect(parts("Far", "band")[2]?.style.width).toBe("66.667%");
  });

  it("begins a negative value at zero inside one shared scale", () => {
    render(
      chart({
        scale: "shared",
        bands: undefined,
        data: [
          { name: "Gain", now: 75 },
          { name: "Loss", now: -25 },
        ],
      }),
    );
    expect(parts("Loss", "value")[0]?.style.insetInlineStart).toBe("0%");
    expect(parts("Loss", "value")[0]?.style.width).toBe("25%");
    expect(parts("Gain", "value")[0]?.style.insetInlineStart).toBe("25%");
    expect(parts("Gain", "value")[0]?.style.width).toBe("75%");
  });

  it("draws the second figure thin, and names it", () => {
    render(chart({ compareKey: "last", labels: { compare: "Last year" } }));
    expect(parts("Revenue", "compare")).toHaveLength(1);
    expect(parts("Complaints", "compare")).toHaveLength(0);
    expect(row("Revenue")).toHaveTextContent("$210");
    expect(screen.getByRole("columnheader", { name: "Last year" })).toBeInTheDocument();
  });

  it("stands upright for the eye and stays a table for a screen reader", () => {
    const { container } = render(chart({ orientation: "vertical" }));
    expect(container.querySelectorAll("[data-slot=bullet-chart-column]")).toHaveLength(3);
    expect(container.querySelector("[data-slot=bullet-chart-rows]")).toHaveClass("sr-only");
    expect(row("Revenue")).toHaveTextContent("$270");
    expect(parts("Revenue", "drawing")).toHaveLength(0);
  });

  it("holds forty rows", () => {
    render(chart({ data: Array.from({ length: 40 }, (_, i) => ({ name: `Row ${i}`, now: i })) }));
    expect(screen.getAllByRole("row")).toHaveLength(41);
  });

  it("merges className last, forwards ref, and renders on a server", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(chart({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(renderToString(chart())).toContain("Revenue");
  });

  it("writes for a German reader once the page has hydrated, without a complaint", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const chart = (
      <BulletChart label="Sales" data={[{ n: "a", v: 1234.5 }]} index="n" valueKey="v" />
    );
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser would.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super(locales ?? "de-DE", options);
        }
      },
    );
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, chart);
    });
    expect(complaint).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("1.234,5");
    vi.restoreAllMocks();
    container.remove();
  });

  const slot = (name: string) => document.querySelectorAll(`[data-slot=bullet-chart-${name}]`);
  const heads = () => screen.getAllByRole("columnheader").map((h) => h.textContent);

  it("reads ranges from a field, and leaves out what isn't a number", () => {
    const data = [{ name: "A", now: 5, ends: [10, "x", 20] as unknown as number[] }];
    render(<BulletChart label="Own" data={data} index="name" valueKey="now" bandsKey="ends" />);
    expect(slot("band")).toHaveLength(2);
  });

  it("has no column, key or sentence for what nobody asked for", () => {
    render(chart({ targetKey: undefined, bands: undefined, lowerIsBetterKey: undefined }));
    expect(heads()).toEqual(["name", "Actual"]);
    expect(slot("key")).toHaveLength(0);
    expect(slot("detail")).toHaveLength(0);
    expect(slot("band")).toHaveLength(3);
    expect(screen.getByRole("figure")).not.toHaveAccessibleDescription();
  });

  it("keys the marks that are there, and writes a line under a name", () => {
    const data = [{ name: "A", now: 5, last: 4, unit: "in days" }];
    const own = { label: "Own", data, index: "name", valueKey: "now" } as const;
    const { rerender } = render(<BulletChart {...own} compareKey="last" detailKey="unit" />);
    expect(slot("key-item")).toHaveLength(1);
    expect(slot("key")[0]).toHaveTextContent("Before");
    expect(slot("detail")[0]).toHaveTextContent(/^in days$/);
    rerender(<BulletChart {...own} lowerIsBetter />);
    expect(slot("detail")[0]).toHaveTextContent(/^lower is better$/);
    rerender(<BulletChart {...own} targetKey="last" />);
    expect(slot("key-item")).toHaveLength(1);
    expect(slot("key")[0]).toHaveTextContent("Target");
  });

  it("draws bars that lie, or stand from the foot up", () => {
    const style = (name: string) => (slot(name)[0] as HTMLElement).style;
    const { rerender } = render(chart({ compareKey: "last" }));
    const classes = () =>
      ["drawing", "band", "value", "compare", "target"].map((name) => slot(name)[0]?.className);
    const lying = classes();
    expect(style("value").width).toBe("90%");
    expect(style("value").height).toBe("");
    rerender(chart({ compareKey: "last", orientation: "vertical" }));
    expect(style("value").height).toBe("90%");
    expect(style("value").bottom).toBe("0%");
    expect(style("target").bottom).toBe("83.333%");
    for (const [i, name] of classes().entries()) expect(name).not.toBe(lying[i]);
    expect(screen.getAllByRole("row")[0]?.children).toHaveLength(5);
  });

  it("is one figure for all on a shared scale, and counts less as reached", () => {
    const data = [
      { name: "A", now: 8, goal: 10, fewer: true },
      { name: "B", now: 100, goal: 90 },
    ];
    render(chart({ data, scale: "shared", bands: undefined }));
    expect(parts("A", "value")[0]?.style.width).toBe("8%");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("2 of 2 reach their target.");
  });

  it("has no axe violations", async () => {
    render(chart({ compareKey: "last" }));
    await expectNoA11yViolations(document.body);
  });
});

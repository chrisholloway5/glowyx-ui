import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type ChartAnnotation, ChartAnnotations } from "./chart-annotations.js";
import { ChartFrame, ChartPlot } from "./chart-frame.js";

const rows = ["Jan", "Feb", "Mar", "Apr", "May"].map((month, i) => ({
  month,
  sales: [10, 20, 60, 30, 40][i] as number,
}));
const chart = (annotations: readonly ChartAnnotation[], own?: readonly ChartAnnotation[]) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[{ key: "sales", label: "Sales" }]}
    label="Shop"
    locale="en-US"
    animate="none"
    annotations={annotations}
  >
    <ChartPlot>{own ? <ChartAnnotations items={own} /> : null}</ChartPlot>
  </ChartFrame>
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-frame-${name}"]`));
const said = () => screen.getByRole("slider").getAttribute("aria-valuetext");
const listed = () => slots("annotations").flatMap((l) => [...l.children].map((e) => e.textContent));

describe("ChartAnnotations", () => {
  it("lists everything in words", () => {
    render(
      chart([
        { type: "line", axis: "value", at: 50, label: "Goal" },
        { type: "band", axis: "index", from: "Feb", to: "Mar", label: "Sale" },
        { type: "event", at: "Apr", label: "Launch", description: "in Chile" },
        { type: "note", at: "Mar", value: 60, text: "Record" },
        { type: "average" },
        { type: "median", label: "Middle" },
      ]),
    );
    expect(listed()).toEqual([
      "Goal: 50",
      "Feb to Mar: Sale",
      "Apr: Launch, in Chile",
      "Mar: Record",
      "Average: 32",
      "Middle: 30",
    ]);
  });

  it("neither draws nor lists a place that the data doesn't have", () => {
    render(
      chart([
        { type: "line", axis: "index", at: "June", label: "Move" },
        { type: "event", at: "2026", label: "Launch" },
      ]),
    );
    expect(listed()).toEqual([]);
    expect(slots("annotation-line")).toHaveLength(0);
    expect(slots("event")).toHaveLength(0);
  });

  it("says on its row what is there", () => {
    render(
      chart([
        { type: "event", at: "Feb", label: "Launch" },
        { type: "band", axis: "index", from: "Feb", to: "Mar", label: "Sale" },
      ]),
    );
    expect(said()).toBe("May: Sales 40");
    fireEvent.change(screen.getByRole("slider"), { target: { value: "1" } });
    expect(said()).toBe("Feb: Sales 20, Launch, Sale");
  });

  it("keeps the labels of two close limits apart", () => {
    render(
      chart([
        { type: "line", axis: "value", at: 50, label: "Goal" },
        { type: "line", axis: "value", at: 51, label: "Limit" },
      ]),
    );
    const [first, second] = slots("annotation-label").map((label) => label.getAttribute("style"));
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });

  it("joins events that come close, with a count", () => {
    const days = Array.from({ length: 100 }, (_, i) => ({ month: `D${i}`, sales: i }));
    render(
      <ChartFrame
        data={days}
        index="month"
        series={[{ key: "sales", label: "Sales" }]}
        label="Shop"
        locale="en-US"
        annotations={[
          { type: "event", at: "D10", label: "One" },
          { type: "event", at: "D11", label: "Two" },
          { type: "event", at: "D80", label: "Three" },
        ]}
      >
        <ChartPlot />
      </ChartFrame>,
    );
    expect(slots("event")).toHaveLength(2);
    expect(slots("event")[0]).toHaveTextContent("2");
    expect(listed()).toHaveLength(3);
  });

  it("names the series of an average where there are several", () => {
    const data = rows.map((row) => ({ ...row, cost: 5 }));
    render(
      <ChartFrame
        data={data}
        index="month"
        series={[
          { key: "sales", label: "Sales" },
          { key: "cost", label: "Cost" },
        ]}
        label="Shop"
        locale="en-US"
        annotations={[
          { type: "average", series: "cost" },
          { type: "median", label: "Middle of sales" },
        ]}
      >
        <ChartPlot />
      </ChartFrame>,
    );
    expect(listed()).toEqual(["Average (Cost): 5", "Middle of sales: 30"]);
  });

  it("leaves the reading to the list", () => {
    render(
      chart([
        { type: "line", axis: "value", at: 50, label: "Goal" },
        { type: "line", axis: "index", at: "Feb", label: "Move" },
        { type: "note", at: "Mar", value: 60, text: "Record" },
        { type: "event", at: "Apr", label: "Launch", icon: "number" },
      ]),
    );
    const drawn = [...slots("annotation-label"), ...slots("event")];
    expect(drawn).toHaveLength(4);
    for (const each of drawn) expect(each.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("is in the server's page", () => {
    const html = renderToString(chart([{ type: "line", axis: "value", at: 95, label: "Goal" }]));
    expect(html).toContain("chart-frame-annotation-line");
    expect(html).toContain("Goal: 95");
  });

  it("tells the chart what an add-on brings", () => {
    render(chart([], [{ type: "line", axis: "value", at: 200, label: "Goal" }]));
    expect(slots("tick").at(-1)).toHaveTextContent("200");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Goal: 200/);
  });
});

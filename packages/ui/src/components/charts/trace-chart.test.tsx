import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { TraceSpan } from "../../lib/trace-tree.js";
import { ChartZoom } from "./chart-zoom.js";
import {
  TraceChart,
  TraceChartDetails,
  type TraceChartProps,
  TraceChartToolbar,
} from "./trace-chart.js";

/** A request: it signs in, then asks two services side by side, of which the second one is slower. */
const spans: TraceSpan[] = [
  { id: "get", name: "GET /orders", start: 1000, end: 1240, group: "gateway" },
  { id: "auth", parentId: "get", name: "Check session", start: 1010, end: 1040, group: "auth" },
  { id: "list", parentId: "get", name: "List orders", start: 1050, end: 1220, group: "orders" },
  { id: "sql", parentId: "list", name: "SELECT orders", start: 1060, end: 1200, group: "database" },
  {
    id: "stock",
    parentId: "list",
    name: "Read stock",
    start: 1060,
    end: 1100,
    group: "database",
    status: "error",
    note: "Timed out",
    attributes: { retries: 2, table: "stock" },
  },
];

const Chart = (props: Partial<TraceChartProps>) => (
  <TraceChart spans={spans} label="One request" locale="en-US" {...props} />
);
const ids = () =>
  [...document.querySelectorAll<HTMLElement>("[data-id]")].map((row) => row.dataset.id);
const row = (id: string) => document.querySelector(`[data-id="${id}"]`) as HTMLElement;
const part = (id: string, name: string) =>
  row(id).querySelector<HTMLElement>(`[data-slot="trace-chart-${name}"]`);
const focused = () => (document.activeElement as HTMLElement).dataset.id;

describe("the tree", () => {
  it("is a treegrid whose rows say what they are", () => {
    render(<Chart />);
    const grid = screen.getByRole("treegrid", { name: "One request" });
    expect(grid).toHaveAccessibleDescription(
      "5 steps in 240 milliseconds. SELECT orders took the longest by itself. 1 failed.",
    );
    expect(within(grid).getAllByRole("columnheader")).toHaveLength(2);
    expect(ids()).toEqual(["get", "auth", "list", "sql", "stock"]);
    expect(row("stock")).toHaveAccessibleName(
      "Read stock, database, 40 milliseconds, starts at 60 milliseconds, Failed",
    );
    expect(row("stock")).toHaveAttribute("aria-level", "3");
    expect(row("stock")).toHaveAttribute("aria-posinset", "2");
    expect(row("stock")).toHaveAttribute("aria-setsize", "2");
    expect(row("stock")).not.toHaveAttribute("aria-expanded");
    expect(row("list")).toHaveAttribute("aria-expanded", "true");
  });

  it("goes by keys as in the pattern", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Chart onValueChange={onValueChange} />);
    await user.tab();
    // The line beside the names is a stop of its own.
    if (!focused()) await user.tab();
    expect(focused()).toBe("get");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(focused()).toBe("list");
    await user.keyboard("{ArrowLeft}");
    expect(ids()).toEqual(["get", "auth", "list"]);
    expect(focused()).toBe("list");
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("get");
    await user.keyboard("{End}{ArrowRight}");
    expect(ids()).toHaveLength(5);
    expect(focused()).toBe("list");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(focused()).toBe("sql");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("sql");
    expect(row("sql")).toHaveAttribute("aria-selected", "true");
    await user.keyboard(" ");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await user.keyboard("{Home}{ArrowUp}");
    expect(focused()).toBe("get");
    expect(document.querySelectorAll('[data-id][tabindex="0"]')).toHaveLength(1);
  });

  it("leaves the rows alone while the line beside the names is moved by keys", () => {
    const onValueChange = vi.fn();
    render(<Chart onValueChange={onValueChange} />);
    const line = screen.getByRole("separator", { name: "Width of the names" });
    line.focus();
    for (const key of ["ArrowLeft", "ArrowDown", "Enter", " "]) fireEvent.keyDown(line, { key });
    expect(line).toHaveAttribute("aria-valuenow", "230");
    expect(line).toHaveFocus();
    expect(ids()).toHaveLength(5);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("opens and closes with a press, without choosing", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(<Chart defaultExpanded={1} onExpandedChange={onExpandedChange} />);
    expect(ids()).toEqual(["get", "auth", "list"]);
    expect(part("list", "inside")).toHaveTextContent("+2");
    await user.click(screen.getByRole("button", { name: "Open List orders" }));
    expect(ids()).toHaveLength(5);
    expect(onExpandedChange).toHaveBeenLastCalledWith(["get", "list"]);
    expect(focused()).toBe("list");
    expect(row("list")).toHaveAttribute("aria-selected", "false");
  });

  it("leaves what is open to its caller", async () => {
    const onExpandedChange = vi.fn();
    render(<Chart expanded={["get"]} onExpandedChange={onExpandedChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Open List orders" }));
    expect(onExpandedChange).toHaveBeenLastCalledWith(["get", "list"]);
    expect(ids()).toHaveLength(3);
  });

  it("reads a list of open steps once, however many steps there are", () => {
    const open = ["get", "list"];
    const includes = vi.spyOn(open, "includes");
    render(<Chart expanded={open} />);
    expect(ids()).toHaveLength(5);
    expect(includes).not.toHaveBeenCalled();
  });

  it("shows the errors of a closed step on it", () => {
    render(<Chart defaultExpanded={[]} />);
    expect(ids()).toEqual(["get"]);
    expect(part("get", "errors")).toHaveTextContent("1");
    expect(row("get")).toHaveAccessibleName(/1 failed inside/);
  });
});

describe("spans that don't fit together", () => {
  it("moves a step that starts before its parent, marks it and says the time it reported", () => {
    render(
      <Chart
        defaultValue="b"
        spans={[
          { id: "a", name: "a", start: 100, end: 200 },
          { id: "b", parentId: "a", name: "b", start: 88, end: 150 },
        ]}
      >
        <TraceChartDetails />
      </Chart>,
    );
    expect(row("b")).toHaveAccessibleName(/its clock said 12 milliseconds earlier/);
    expect(part("b", "shifted")).toHaveAttribute("title", "Its clock said 12ms earlier");
    expect(part("b", "bar")).toHaveStyle({ left: "0%" });
    expect(screen.getByRole("region", { name: "Details" })).toHaveTextContent(
      "Its clock said 12ms earlier",
    );
  });

  it("ends a circle of parents", () => {
    render(
      <Chart
        spans={[
          { id: "a", parentId: "b", name: "a", start: 0, end: 10 },
          { id: "b", parentId: "a", name: "b", start: 1, end: 9 },
        ]}
      />,
    );
    expect(ids()).toEqual(["a", "b"]);
    expect(part("a", "loose")).toHaveTextContent("Loop");
  });

  it("moves a step under a parent that comes later, and keeps the choice", async () => {
    const child: TraceSpan = { id: "b", parentId: "a", name: "b", start: 5, end: 9 };
    const { rerender } = render(<Chart spans={[child]} />);
    expect(part("b", "loose")).toHaveTextContent("Missing parent");
    await userEvent.click(row("b"));
    rerender(<Chart spans={[child, { id: "a", name: "a", start: 0, end: 10 }]} />);
    expect(ids()).toEqual(["a", "b"]);
    expect(row("b")).toHaveAttribute("aria-selected", "true");
    expect(row("b")).toHaveAttribute("aria-level", "2");
    expect(part("b", "loose")).toBeNull();
  });
});

describe("the bars", () => {
  it("stand at their time, in full colour where the step worked itself", () => {
    render(<Chart />);
    expect(part("list", "bar")?.style.left).toBe("20.833%");
    const own = [...row("get").querySelectorAll<HTMLElement>('[data-slot="trace-chart-own"]')].map(
      ({ style }) => [style.left, style.width],
    );
    // 0 to 10, 40 to 50 and 220 to 240 of 240 ms.
    expect(own.map((place) => place.map((text) => Math.round(Number.parseFloat(text))))).toEqual([
      [0, 4],
      [17, 4],
      [92, 8],
    ]);
    expect(part("stock", "duration")).toHaveTextContent("40ms");
  });

  it("mark the chain that decided the length", () => {
    // By hand: from the end, the request, then its last child, then what that one waited for, and before it the session.
    render(<Chart critical />);
    expect(ids().filter((id) => part(id as string, "critical"))).toEqual([
      "get",
      "auth",
      "list",
      "sql",
    ]);
    expect(screen.getByRole("list")).toHaveTextContent("Critical path");
  });

  it("grow with the time of the caller", () => {
    const open: TraceSpan[] = [{ id: "a", name: "Answer", start: 0 }];
    const { rerender } = render(<Chart spans={open} now={1000} />);
    expect(part("a", "duration")).toHaveTextContent("1s");
    expect(part("a", "bar")).toHaveAttribute("data-running");
    rerender(<Chart spans={open} now={2500} />);
    expect(row("a")).toHaveAccessibleName(
      "Answer, 2.5 seconds so far, starts at 0 milliseconds, Running",
    );
  });

  it("have a night between them folded", () => {
    const night: TraceSpan[] = [
      { id: "a", name: "Ask", start: 0, end: 20_000 },
      { id: "b", name: "Go on", start: 28_820_000, end: 28_830_000 },
    ];
    render(<Chart spans={night} foldGaps />);
    expect(Number.parseFloat(part("a", "bar")?.style.width ?? "")).toBeCloseTo(61.7, 1);
    expect(screen.getByText("8h without work")).toBeInTheDocument();
  });

  it("stand below times that differ, however short the part that shows", () => {
    render(
      <Chart
        spans={[{ id: "a", name: "Think", start: 0, end: 600_000 }]}
        defaultRange={[299_800, 300_400]}
      >
        <TraceChartToolbar />
      </Chart>,
    );
    const ticks = [...document.querySelectorAll('[data-slot="trace-chart-tick"]')];
    expect(ticks.map(({ textContent }) => textContent)).toEqual([
      "4m 59.8s",
      "5m",
      "5m 0.2s",
      "5m 0.4s",
    ]);
    expect(screen.getByRole("group", { name: "Steps" })).toHaveTextContent("4m 59.8s to 5m 0.4s");
  });

  it("show only the part of the time in the range", () => {
    render(<Chart defaultRange={[0, 60]} />);
    expect(part("auth", "bar")?.style.left).toBe("16.667%");
    expect(part("get", "bar")?.style.width).toBe("100%");
    // It begins where the range ends, and nothing of it shows.
    expect(part("sql", "bar")?.style.width).toBe("0%");
  });
});

it("writes tokens, cost and group in columns", () => {
  render(
    <Chart
      columns={["duration", "tokens", "cost", "group"]}
      spans={[
        {
          id: "a",
          name: "Plan",
          start: 0,
          end: 900,
          group: "model",
          tokens: 12_840,
          cost: "0.0042",
        },
      ]}
    />,
  );
  expect(screen.getAllByRole("columnheader").map(({ textContent }) => textContent)).toEqual([
    "Step",
    expect.stringContaining("Time"),
    "Tokens",
    "Cost",
    "Group",
  ]);
  expect(
    within(row("a"))
      .getAllByRole("gridcell")
      .slice(2)
      .map((cell) => cell.textContent),
  ).toEqual(["12.8K", "$0.0042", "Model"]);
});

describe("the toolbar", () => {
  it("finds steps with all that is above them, and counts them", async () => {
    const user = userEvent.setup();
    render(
      <Chart defaultExpanded={[]}>
        <TraceChartToolbar />
      </Chart>,
    );
    await user.type(screen.getByRole("searchbox", { name: "Search steps" }), "timed");
    expect(ids()).toEqual(["get", "list", "stock"]);
    expect(screen.getByRole("group", { name: "Steps" })).toHaveTextContent("1 of 5 steps");
    await user.type(screen.getByRole("searchbox"), " nothing");
    await user.clear(screen.getByRole("searchbox"));
    expect(ids()).toEqual(["get"]);
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No steps match")).toBeInTheDocument();
  });

  it("shows errors only, and opens and closes all", async () => {
    const user = userEvent.setup();
    render(
      <Chart>
        <TraceChartToolbar />
      </Chart>,
    );
    await user.click(screen.getByRole("button", { name: /^Errors only/ }));
    expect(ids()).toEqual(["get", "list", "stock"]);
    await user.click(screen.getByRole("button", { name: /^Errors only/ }));
    await user.click(screen.getByRole("button", { name: "Close all" }));
    expect(ids()).toEqual(["get"]);
    await user.click(screen.getByRole("button", { name: "Open all" }));
    expect(ids()).toHaveLength(5);
  });
});

describe("the details", () => {
  it("have what is known of the chosen step", async () => {
    render(
      <Chart>
        <TraceChartDetails>{(node) => <a href="/logs">Logs of {node.id}</a>}</TraceChartDetails>
      </Chart>,
    );
    const details = screen.getByRole("region", { name: "Details" });
    expect(details).toHaveTextContent("Choose a step to see its details.");
    await userEvent.click(row("stock"));
    for (const text of ["Failed", "Timed out", "60ms", "40ms", "retries2", "tablestock"]) {
      expect(details).toHaveTextContent(text);
    }
    expect(within(details).getByRole("link", { name: "Logs of stock" })).toBeInTheDocument();
  });
});

it("zooms along time with a ChartZoom, by its buttons and by keys", async () => {
  const user = userEvent.setup();
  const onRangeChange = vi.fn();
  render(
    <Chart onRangeChange={onRangeChange}>
      <ChartZoom />
    </Chart>,
  );
  await user.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(onRangeChange).toHaveBeenLastCalledWith([60, 180]);
  fireEvent.keyDown(row("get"), { key: "ArrowRight", shiftKey: true });
  expect(onRangeChange).toHaveBeenLastCalledWith([90, 210]);
  fireEvent.keyDown(row("get"), { key: "0" });
  expect(onRangeChange).toHaveBeenLastCalledWith(null);
  expect(screen.getByRole("treegrid")).toHaveAccessibleDescription(/Plus and minus zoom/);
});

it("keeps fewer than a hundred of 5,000 rows in the page, and the one with the focus", async () => {
  const many = Array.from({ length: 5000 }, (_, i) => ({
    id: `${i}`,
    parentId: i % 50 ? `${i - (i % 50)}` : null,
    name: `Step ${i}`,
    start: i,
    end: i + 40,
  }));
  render(<Chart spans={many} />);
  expect(ids().length).toBeLessThan(100);
  expect(screen.getByRole("treegrid")).toHaveAttribute("aria-rowcount", "5001");
  fireEvent.keyDown(row("0"), { key: "End" });
  expect(focused()).toBe("4999");
  expect(ids().length).toBeLessThan(100);
});

it("points at no description when it has none", () => {
  render(<Chart summary={false} />);
  expect(screen.getByRole("treegrid")).not.toHaveAttribute("aria-describedby");
});

it("has nothing, one step or one without a length", () => {
  const { rerender } = render(<Chart spans={[]} emptyLabel="No trace yet" />);
  expect(screen.getByText("No trace yet")).toBeInTheDocument();
  rerender(<Chart spans={[{ id: "a", name: "Now", start: 5, end: 5 }]} />);
  expect(ids()).toEqual(["a"]);
  expect(part("a", "duration")).toHaveTextContent("0ms");
});

it("is drawn whole by a server", () => {
  const html = renderToString(
    <Chart critical>
      <TraceChartToolbar />
      <TraceChartDetails />
    </Chart>,
  );
  expect(html.match(/data-id=/g)).toHaveLength(5);
  expect(html).toContain("left:20.833%");
});

function Held() {
  const [search, setSearch] = useState("stock");
  return (
    <Chart search={search} onSearchChange={setSearch}>
      <TraceChartToolbar />
    </Chart>
  );
}

it("lets the caller hold the search", async () => {
  render(<Held />);
  expect(ids()).toEqual(["get", "list", "stock"]);
  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(ids()).toHaveLength(5);
});

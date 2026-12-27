import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { useDataTable } from "../../hooks/use-data-table.js";
import type { DataGridHandle } from "../../lib/data-grid-store.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataGrid } from "./data-grid.js";
import { SelectionSums, type SelectionSumsProps } from "./selection-sums.js";

interface Row {
  id: string;
  name: string;
  price: number | null;
}
const start: Row[] = [
  { id: "a", name: "Oak chair", price: 0.1 },
  { id: "b", name: "Elm table", price: 1200.2 },
  { id: "c", name: "", price: null },
  { id: "d", name: "Oak chair", price: 40 },
];
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Name" },
  { id: "price", header: "Price", edit: "number" },
];
const getRowId = ({ id }: Row) => id;
const grid = createRef<DataGridHandle<Row>>();

function Sheet({
  rows = start,
  onCellsChange,
  ...props
}: SelectionSumsProps & { rows?: Row[]; onCellsChange?: () => Promise<unknown> }) {
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <DataGrid
      table={table}
      label="Prices"
      locale="en-US"
      handleRef={grid}
      onCellsChange={onCellsChange}
    >
      <SelectionSums locale="en-US" {...props} />
    </DataGrid>
  );
}

const mark = (from: string, to: string, columns = ["name", "price"]) =>
  act(() =>
    grid.current?.select({
      from: { id: from, column: columns[0] as string },
      to: { id: to, column: columns[1] as string },
    }),
  );
const root = () => document.querySelector("[data-slot=selection-sums]") as HTMLElement;
const figures = () =>
  [...document.querySelectorAll("[data-slot=selection-sums-figure]")].map(
    ({ textContent }) => textContent,
  );
const area = () => document.querySelector("[data-slot=selection-sums-figures]");
const said = () => root().querySelector("[data-slot=announcer]")?.textContent;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("SelectionSums", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<SelectionSums ref={ref} values={[1, 2]} className="opacity-50" id="one" />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("opacity-50");
    expect(root()).toHaveAttribute("id", "one");
  });

  it("renders on a server", () => {
    expect(renderToString(<SelectionSums values={[1, 2.5]} />)).toContain("3.5");
  });

  it("has no axe violations", async () => {
    render(<Sheet />);
    mark("a", "d");
    await expectNoA11yViolations(document.body);
  });

  it("reads what is marked in the grid around it, and counts what is no number", () => {
    render(<Sheet show={["sum", "average", "count", "min", "max", "distinct"]} />);
    mark("a", "d");
    expect(screen.getByRole("group", { name: "Of the 8 marked cells" })).toBe(root());
    expect(figures()).toEqual([
      "Sum 1,240.3",
      "Average 413.43",
      "Count 6",
      "Lowest 0.1",
      "Highest 1,200.2",
      "Different 5",
    ]);
    expect(root()).toHaveTextContent("3 without a number");
    mark("a", "a", ["name", "name"]);
    expect(area()).toHaveClass("invisible");
    expect(root()).not.toHaveTextContent("without a number");
  });

  it("follows a value that changes in a marked cell", () => {
    const { rerender } = render(<Sheet />);
    mark("a", "b", ["price", "price"]);
    expect(figures()[0]).toBe("Sum 1,200.3");
    rerender(<Sheet rows={start.map((row) => (row.id === "a" ? { ...row, price: 5 } : row))} />);
    expect(figures()[0]).toBe("Sum 1,205.2");
  });

  it("adds up what the cells show while a new value is being saved", async () => {
    let refuse: () => void = () => {};
    const onCellsChange = () => new Promise((_, no) => (refuse = () => no(new Error("No."))));
    render(<Sheet onCellsChange={onCellsChange} />);
    mark("a", "b", ["price", "price"]);
    act(() => void grid.current?.change([{ id: "a", column: "price", value: 1000 }]));
    expect(figures()[0]).toBe("Sum 2,200.2");
    await act(async () => refuse());
    expect(figures()[0]).toBe("Sum 1,200.3");
  });

  it("keeps the place of the figures while too little is marked, and lets nobody press them", () => {
    render(<Sheet minimum={3} />);
    mark("a", "b", ["price", "price"]);
    expect(area()).toHaveClass("invisible");
    expect(figures()).toHaveLength(3);
    mark("a", "c", ["price", "price"]);
    expect(area()).not.toHaveClass("invisible");
  });

  it("copies the plain number with a press, says so, and shows a tick at that one", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SelectionSums values={[1000, 240.5]} locale="en-US" />);
    const button = screen.getByRole("button", { name: "Sum 1,240.5, copy" });
    await user.click(button);
    expect(await navigator.clipboard.readText()).toBe("1240.5");
    expect(document.querySelectorAll("[data-slot=copy-check-icon][data-on]")).toHaveLength(1);
    expect(button.querySelector("[data-on]")).not.toBeNull();
    await waitFor(() => expect(said()).toBe("1240.5 copied"));
    // The sign that the reader's spreadsheet expects.
    rerender(<SelectionSums values={[1000, 240.5]} locale="de-DE" />);
    await user.click(screen.getByRole("button", { name: "Sum 1.240,5, copy" }));
    expect(await navigator.clipboard.readText()).toBe("1240,5");
  });

  it("writes figures as you say, and copies them plain all the same", async () => {
    const user = userEvent.setup();
    render(
      <SelectionSums
        values={[3, 4]}
        locale="en-US"
        format={(value, kind) => (kind === "count" ? `${value}` : `€${value.toFixed(2)}`)}
      />,
    );
    expect(figures()).toEqual(["Sum €7.00", "Average €3.50", "Count 2"]);
    await user.click(screen.getByRole("button", { name: "Average €3.50, copy" }));
    expect(await navigator.clipboard.readText()).toBe("3.5");
  });

  it("has nothing to copy where there is no number", async () => {
    const user = userEvent.setup();
    render(<SelectionSums values={["one", "two"]} locale="en-US" />);
    const sum = screen.getByRole("button", { name: "Sum –" });
    expect(sum).toHaveAttribute("aria-disabled", "true");
    await user.click(sum);
    expect(sum.querySelector("[data-on]")).toBeNull();
    expect(screen.getByRole("button", { name: "Count 2, copy" })).toBeVisible();
    expect(root()).not.toHaveTextContent("without a number");
  });

  it("lets people choose the figures, in the same order always", async () => {
    const user = userEvent.setup();
    const onShowChange = vi.fn();
    render(<SelectionSums values={[1, 2]} locale="en-US" onShowChange={onShowChange} />);
    await user.click(screen.getByRole("button", { name: "Choose figures" }));
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "Highest" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Sum" }));
    expect(onShowChange).toHaveBeenLastCalledWith(["average", "count", "max"]);
    expect(figures()).toEqual(["Average 1.5", "Count 2", "Highest 2"]);
  });

  it("says the figures once the block rests, and none that a page begins with", async () => {
    vi.useFakeTimers();
    render(<Sheet />);
    mark("a", "b", ["price", "price"]);
    await passTime(300);
    mark("a", "d", ["price", "price"]);
    await passTime(400);
    expect(said()).toBe("");
    await passTime(300);
    expect(said()).toBe("Sum 1,240.3, Average 413.43, Count 3");
    render(<SelectionSums id="own" values={[1, 2]} />);
    await passTime(1000);
    expect(document.querySelector("#own [data-slot=announcer]")).toHaveTextContent("");
  });

  it("doesn't begin again for a list that is made anew with the same values", async () => {
    vi.useFakeTimers();
    const values = Array.from({ length: 9000 }, (_, at) => at);
    const { rerender } = render(<SelectionSums values={values} locale="en-US" />);
    expect(figures()[0]).toBe("Sum …");
    await passTime(90);
    rerender(<SelectionSums values={[...values]} locale="en-US" />);
    await passTime(60);
    expect(figures()[0]).toBe("Sum 40,495,500");
  });

  it("reads a hundred thousand values in pieces, between which the page has its turn", async () => {
    vi.useFakeTimers();
    let clock = 0;
    // Each look at the clock finds it 5 ms later, as on a slow computer.
    vi.spyOn(performance, "now").mockImplementation(() => {
      clock += 5;
      return clock;
    });
    let reads = 0;
    const rows = Array.from({ length: 50_000 }, (_, at) => ({
      id: String(at),
      name: "x",
      get price() {
        reads += 1;
        return at / 4;
      },
    }));
    render(<Sheet rows={rows} />);
    reads = 0;
    mark("0", "49999");
    // Nothing is read while somebody may still be dragging.
    expect(figures()[0]).toBe("Sum …");
    expect(reads).toBeLessThan(100);
    act(() => vi.advanceTimersByTime(100));
    expect(reads).toBeGreaterThan(1000);
    expect(reads).toBeLessThan(10_000);
    expect(figures()[0]).toBe("Sum …");
    await passTime(1000);
    expect(figures()[0]).toBe("Sum 312,493,750");
    expect(root()).toHaveTextContent("50,000 without a number");
  });

  it("begins with the last block when another one is marked, and reads the old one no further", async () => {
    vi.useFakeTimers();
    let reads = 0;
    const rows = Array.from({ length: 9000 }, (_, at) => ({
      id: String(at),
      name: "",
      get price() {
        reads += 1;
        return 1;
      },
    }));
    render(<Sheet rows={rows} />);
    mark("0", "8999", ["price", "price"]);
    await passTime(50);
    mark("0", "1", ["price", "price"]);
    expect(figures()[0]).toBe("Sum 2");
    reads = 0;
    await passTime(2000);
    expect(figures()[0]).toBe("Sum 2");
    expect(reads).toBeLessThan(100);
    // A figure of the block before never stands at the next one.
    mark("0", "8999", ["price", "price"]);
    await passTime(1000);
    expect(figures()[0]).toBe("Sum 9,000");
    mark("0", "7999", ["price", "price"]);
    expect(figures()[0]).toBe("Sum …");
    await passTime(1000);
    expect(figures()[0]).toBe("Sum 8,000");
  });
});

import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { DataColumn } from "../../lib/table-model.js";
import {
  ColumnList,
  type ColumnListProps,
  DataTableColumns,
  type DataTableColumnsProps,
} from "./data-table-columns.js";

interface Room {
  id: string;
}
const rows: Room[] = [];
const columns: DataColumn<Room>[] = [
  { id: "name", header: "Name", hideable: false },
  { id: "floor", header: "Floor" },
  { id: "seats", header: "Seats", sortable: true },
  { id: "price", header: "Price" },
];
const many: DataColumn<Room>[] = Array.from({ length: 12 }, (_, i) => ({
  id: `c${i + 1}`,
  header: `Column ${i + 1}`,
}));

let model: DataTableModel<Room>;
type Options = Partial<UseDataTableOptions<Room>>;

// React 18 gives a function no `ref`, so these two take that of the part as `partRef`.
function List({
  options,
  partRef,
  ...props
}: Partial<ColumnListProps<Room>> & {
  options?: Options | undefined;
  partRef?: Ref<HTMLDivElement> | undefined;
}) {
  model = useDataTable({ rows, columns, getRowId: ({ id }) => id, ...options });
  return <ColumnList ref={partRef} table={model} {...props} />;
}
function Popup({
  options,
  partRef,
  ...props
}: Partial<Omit<DataTableColumnsProps<Room>, "ref">> & {
  options?: Options | undefined;
  partRef?: Ref<HTMLElement> | undefined;
}) {
  model = useDataTable({ rows, columns, getRowId: ({ id }) => id, ...options });
  return <DataTableColumns ref={partRef} table={model} locale="en" {...props} />;
}

const box = (name: string) => screen.getByRole("checkbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
const shown = () => model.visibleColumns.map(({ id }) => id);
const listed = () => screen.getAllByRole("checkbox").map((each) => each.closest("li")?.textContent);

describe("ColumnList", () => {
  it("shows and hides columns at once", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<List partRef={ref} className="p-2" id="settings" />);
    expect(ref.current).toHaveClass("p-2");
    expect(ref.current).toHaveAttribute("id", "settings");
    await userEvent.click(box("Floor"));
    expect(box("Floor")).toHaveAttribute("aria-checked", "false");
    expect(shown()).toEqual(["name", "seats", "price"]);
    await userEvent.click(screen.getByText("Floor"));
    expect(shown()).toEqual(["name", "floor", "seats", "price"]);
    await expectNoA11yViolations(container);
  });

  it("locks a column that has to stay, and says why", () => {
    render(<List />);
    expect(box("Name")).toHaveAttribute("aria-disabled", "true");
    expect(box("Name")).toHaveAccessibleDescription("Always there");
  });

  it("keeps the last one", async () => {
    render(<List options={{ columns: columns.slice(1) }} />);
    await userEvent.click(box("Floor"));
    await userEvent.click(box("Seats"));
    expect(box("Price")).toHaveAttribute("aria-disabled", "true");
    expect(box("Price")).toHaveAccessibleDescription("The last one stays");
    await userEvent.click(box("Floor"));
    expect(box("Price")).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button("Hide all"));
    expect(shown()).toHaveLength(1);
  });

  it("marks a hidden column that the table is sorted or filtered by", () => {
    render(
      <List
        options={{
          defaultState: {
            hidden: ["seats", "price", "floor"],
            sort: [{ column: "seats", direction: "ascending" }],
            filters: [{ id: "1", field: "price", operator: "is", value: ["1"] }],
          },
        }}
      />,
    );
    expect(box("Seats")).toHaveAccessibleDescription("Still in use");
    expect(box("Price")).toHaveAccessibleDescription("Still in use");
    expect(box("Floor")).not.toHaveAccessibleDescription();
  });

  it("goes back to what the table began with, and leaves the rest alone", async () => {
    const onReset = vi.fn();
    render(
      <List
        onReset={onReset}
        options={{ defaultState: { hidden: ["price"], pinned: { start: ["name"], end: [] } } }}
      />,
    );
    const reset = button("Reset");
    expect(reset).toHaveAttribute("aria-disabled", "true");
    act(() => {
      model.setState({ search: "x", hidden: [], order: ["price", "name"] });
    });
    expect(reset).not.toHaveAttribute("aria-disabled", "true");
    await userEvent.click(reset);
    expect(model.state).toMatchObject({
      hidden: ["price"],
      order: [],
      pinned: { start: ["name"], end: [] },
      search: "x",
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(reset).toHaveFocus();
  });

  it("finds columns from ten on, and Show all and Hide all are for those found", async () => {
    render(<List options={{ columns: many }} />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Find a column" }), "COLUMN 1");
    expect(listed()).toHaveLength(4);
    await userEvent.click(button("Hide all"));
    expect(model.state.hidden).toEqual(["c1", "c10", "c11", "c12"]);
    await userEvent.click(button("Show all"));
    expect(model.state.hidden).toEqual([]);
    await userEvent.type(screen.getByRole("searchbox"), "zz");
    expect(screen.getByText("No column has that name")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("has the search when you want it, and not for a few columns", () => {
    const { rerender } = render(<List />);
    expect(screen.queryByRole("searchbox")).toBeNull();
    rerender(<List search />);
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
    rerender(<List search={false} options={{ columns: many }} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("moves a column with Alt and an arrow key", async () => {
    render(<List />);
    act(() => button("Reorder Floor").focus());
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(shown()).toEqual(["name", "seats", "floor", "price"]);
    await waitFor(() => expect(button("Reorder Floor")).toHaveFocus());
  });

  it("pins a column, and the focus follows it to its new place", async () => {
    render(<List />);
    expect(screen.queryByText("Not pinned")).toBeNull();
    await userEvent.click(button("Pin Price"));
    await userEvent.click(screen.getByRole("menuitemradio", { name: "To the start" }));
    expect(model.state.pinned).toEqual({ start: ["price"], end: [] });
    expect(shown()).toEqual(["price", "name", "floor", "seats"]);
    expect(
      within(screen.getByRole("list", { name: "Pinned to the start" })).getByRole("checkbox"),
    ).toHaveAccessibleName("Price");
    await waitFor(() => expect(button("Pin Price")).toHaveFocus());
    await userEvent.click(button("Pin Price"));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Not pinned" }));
    expect(model.state.pinned).toEqual({ start: [], end: [] });
  });

  it("puts a new column at its place among the others, whatever the old order", () => {
    render(<List options={{ defaultState: { order: ["price", "name", "seats"] } }} />);
    const ids = listed().map((text) => text?.replace(/Always there.*/, ""));
    // Floor was added to the columns after the order had been saved: it stands after Name still.
    expect(ids.indexOf("Floor")).toBe(ids.indexOf("Name") + 1);
  });

  it("names a column by those above it, too", () => {
    render(
      <List
        options={{
          columns: [
            { id: "a", header: "2025", columns: [{ id: "a1", header: "Spring" }] },
            { id: "b", header: "2026", columns: [{ id: "b1", header: "Spring" }] },
          ],
        }}
      />,
    );
    expect(box("2025 · Spring")).toBeInTheDocument();
    expect(box("2026 · Spring")).toBeInTheDocument();
  });

  it("does without order and pins, and with a choice of the rows' height", async () => {
    const change = vi.fn();
    const { container } = render(
      <List
        reorder={false}
        pinning={false}
        label="Spalten"
        labels={{ density: "Zeilenhöhe", high: "Hoch" }}
        density={{ value: "md", onValueChange: change }}
      />,
    );
    expect(screen.queryByRole("button", { name: /Reorder|Pin/ })).toBeNull();
    expect(screen.getByRole("list", { name: "Spalten" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Hoch" }));
    expect(change).toHaveBeenCalledWith("lg");
    await expectNoA11yViolations(container);
  });
});

describe("DataTableColumns", () => {
  it("is a button that says how many are hidden, and opens the list", async () => {
    const ref = createRef<HTMLElement>();
    render(
      <Popup partRef={ref} className="ms-auto" options={{ defaultState: { hidden: ["floor"] } }} />,
    );
    expect(ref.current).toBe(button("Columns, 1 hidden"));
    expect(ref.current).toHaveClass("ms-auto");
    await userEvent.click(button("Columns, 1 hidden"));
    const dialog = await screen.findByRole("dialog", { name: "Columns" });
    // It stays open: people tick several.
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Floor" }));
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Seats" }));
    expect(shown()).toEqual(["name", "floor", "price"]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(button("Columns, 1 hidden")).toHaveFocus();
    act(() => model.setHidden([]));
    expect(button("Columns")).toBe(ref.current);
  });
});

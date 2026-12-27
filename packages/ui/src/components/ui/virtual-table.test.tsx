import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataTable } from "./data-table.js";
import {
  type UseVirtualTableOptions,
  useVirtualTable,
  type VirtualTableHandle,
} from "./virtual-table.js";

// Where the rows really end up, their widths and their stripes are measured in three browsers, in
// e2e/items/virtual-table.spec.ts.

interface Reading {
  id: string;
  level: number;
}
const upTo = (length: number): Reading[] =>
  Array.from({ length }, (_, i) => ({ id: String(i), level: (i * 37) % 100 }));

const drawnCell = vi.fn();
const columns: DataColumn<Reading>[] = [
  {
    id: "id",
    header: "Reading",
    rowHeader: true,
    cell: ({ id }) => {
      drawnCell(id);
      return id;
    },
  },
  { id: "level", header: "Level", sortable: true },
];

let model: DataTableModel<Reading>;
interface ReadingsProps extends UseVirtualTableOptions {
  rows: Reading[];
  options?: Partial<UseDataTableOptions<Reading>>;
}

function Readings({ rows, options, ...feature }: ReadingsProps) {
  const virtual = useVirtualTable<Reading>(feature);
  model = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pageSize: "all" },
    ...options,
  });
  return (
    <DataTable
      table={model}
      label="Readings"
      features={[virtual]}
      containerClassName="box"
      maxHeight={400}
    />
  );
}

const rowsOfData = () => [
  ...document.querySelectorAll<HTMLTableRowElement>("tbody tr[aria-rowindex]"),
];
const drawn = () => rowsOfData().map((row) => row.cells[1]?.textContent);
const count = () => screen.getByRole("table").getAttribute("aria-rowcount");
/** The table has one of its own, too. */
const said = () =>
  [...document.querySelectorAll("[data-slot=data-table] > [data-slot=announcer]")]
    .map(({ textContent }) => textContent)
    .join("");

describe("useVirtualTable where nothing has a size, as on a server", () => {
  it("draws some of many rows, and says how many there are", () => {
    const html = renderToString(<Readings rows={upTo(1000)} />);
    expect(html).toContain('aria-rowcount="1001"');
    expect(html.match(/aria-rowindex/g)?.length).toBeLessThan(60);
  });

  it("draws up to 100 rows all, without a row of space", () => {
    render(<Readings rows={upTo(100)} />);
    expect(drawn()).toHaveLength(100);
    expect(document.querySelector("[data-slot=virtual-table-space]")).toBeNull();
    // The header is the first.
    expect(rowsOfData()[0]).toHaveAttribute("aria-rowindex", "2");
    expect(count()).toBe("101");
  });
});

describe("useVirtualTable in a box of 400px, with rows of 40px", () => {
  let scroll = 0;
  const style = document.createElement("style");
  const heightOf = (row: Element): number => {
    const space = row.querySelector<HTMLElement>("[data-slot=virtual-table-space-cell]");
    return space ? Number.parseFloat(space.style.height) : 40;
  };
  const isBox = (element: Element) => element.classList.contains("box");

  beforeEach(() => {
    scroll = 0;
    drawnCell.mockClear();
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
      return isBox(this) ? 400 : 0;
    });
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
      if (!isBox(this)) return 0;
      return [...this.querySelectorAll("tr")].reduce((sum, row) => sum + heightOf(row), 0);
    });
    vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(function (this: Element) {
      return isBox(this) ? scroll : 0;
    });
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return isBox(this) ? 400 : this.matches("tr") ? heightOf(this) : 0;
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if (isBox(this)) return new DOMRect(0, 0, 300, 400);
      const body = this.closest("tbody");
      if (!body) return new DOMRect(0, 0, 300, 40);
      // Below a header of 40px.
      let top = 40 - scroll;
      if (this === body) return new DOMRect(0, top, 300, 40);
      for (const row of body.children) {
        if (row === this || row.contains(this)) break;
        top += heightOf(row);
      }
      return new DOMRect(0, top, 300, heightOf(this));
    });
    Element.prototype.scrollTo = ((options: ScrollToOptions) => {
      scroll = Math.max(0, options.top ?? 0);
    }) as typeof Element.prototype.scrollTo;
    style.textContent = ".box { overflow: auto }";
    document.head.append(style);
  });
  afterEach(() => {
    style.remove();
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  const box = () => document.querySelector(".box") as HTMLElement;
  const scrollTo = (top: number) => {
    scroll = top;
    fireEvent.scroll(box());
  };
  /** Whether each row stands where every second one of all rows would be. */
  const isStriped = () =>
    rowsOfData().every((row) => {
      const at = [...(row.parentElement?.children ?? [])].indexOf(row);
      return at % 2 === Number(row.getAttribute("aria-rowindex")) % 2;
    });

  it("draws fewer than 60 of 100,000 rows, each with its true number", () => {
    render(<Readings rows={upTo(100_000)} />);
    expect(count()).toBe("100001");
    expect(drawn().length).toBeLessThan(60);
    expect(drawn()[0]).toBe("0");
    scrollTo(40 * 5000);
    expect(drawn().length).toBeLessThan(60);
    expect(drawn()).toContain("5000");
    expect(screen.getByText("5000").closest("tr")).toHaveAttribute("aria-rowindex", "5002");
    expect(isStriped()).toBe(true);
    scrollTo(40 * 5001);
    expect(isStriped()).toBe(true);
  });

  it("draws only the rows that come into view, and not the table", () => {
    render(<Readings rows={upTo(1000)} />);
    scrollTo(4000);
    drawnCell.mockClear();
    scrollTo(4080);
    const again = drawnCell.mock.calls.map(([id]) => id);
    expect(again.length).toBeLessThan(6);
    expect(new Set(again).size).toBe(again.length);
  });

  it("keeps the row with the focus, and those beside it", () => {
    render(<Readings rows={upTo(1000)} />);
    const checkbox = screen.getByRole("checkbox", { name: "Select 3" });
    act(() => checkbox.focus());
    scrollTo(20_000);
    expect(checkbox).toHaveFocus();
    expect(drawn().slice(0, 4)).toEqual(["2", "3", "4", drawn()[3]]);
    expect(Number(drawn()[3])).toBeGreaterThan(480);
    expect(isStriped()).toBe(true);
    act(() => checkbox.blur());
    scrollTo(20_400);
    expect(drawn()).not.toContain("3");
  });

  it("goes to a row by its id, also to one that was never drawn", () => {
    const handle = createRef<VirtualTableHandle>();
    render(<Readings rows={upTo(1000)} handleRef={handle} />);
    act(() => handle.current?.scrollToRow("700", { align: "start" }));
    fireEvent.scroll(box());
    expect(drawn()).toContain("700");
    const before = scroll;
    act(() => handle.current?.scrollToRow("nobody"));
    expect(scroll).toBe(before);
  });

  it("begins at the top when it is sorted, searched or filtered", () => {
    render(<Readings rows={upTo(1000)} />);
    scrollTo(20_000);
    act(() => model.setSort([{ column: "level", direction: "ascending" }]));
    expect(scroll).toBeLessThan(100);
    scrollTo(20_000);
    act(() => model.toggleRow("5", true));
    expect(scroll).toBe(20_000);
  });

  it("asks for more once for each length, and says how many came", () => {
    vi.useFakeTimers();
    try {
      const more = vi.fn();
      const props = { onEndReached: more, hasMore: true, locale: "en" };
      const { rerender } = render(<Readings rows={upTo(1000)} {...props} />);
      // Nobody knows how many there will be.
      expect(count()).toBe("-1");
      expect(more).not.toHaveBeenCalled();
      scrollTo(40 * 1000 - 360);
      act(() => vi.advanceTimersByTime(1));
      expect(more).toHaveBeenCalledTimes(1);
      scrollTo(40 * 1000 - 380);
      act(() => vi.advanceTimersByTime(1));
      expect(more).toHaveBeenCalledTimes(1);

      rerender(<Readings rows={upTo(1000)} {...props} loadingMore />);
      expect(document.querySelectorAll("tr[data-loading]")).toHaveLength(3);
      rerender(<Readings rows={upTo(1050)} {...props} />);
      expect(document.querySelector("tr[data-loading]")).toBeNull();
      act(() => vi.advanceTimersByTime(700));
      expect(said()).toBe("50 more rows, 1,050 in all");

      scrollTo(40 * 1050 - 360);
      act(() => vi.advanceTimersByTime(1));
      expect(more).toHaveBeenCalledTimes(2);
      rerender(<Readings rows={upTo(1050)} {...props} hasMore={false} />);
      expect(count()).toBe("1051");
    } finally {
      vi.useRealTimers();
    }
  });

  it("takes the count from the server when it is known", () => {
    render(<Readings rows={upTo(200)} hasMore options={{ mode: "server", rowCount: 5000 }} />);
    expect(count()).toBe("5001");
  });

  it("asks for more when a short list doesn't fill the box, and stops when nothing comes", async () => {
    const more = vi.fn();
    const wait = () => act(() => new Promise((done) => setTimeout(done, 5)));
    const { rerender } = render(<Readings rows={upTo(4)} hasMore onEndReached={more} />);
    await wait();
    expect(more).toHaveBeenCalledTimes(1);
    rerender(<Readings rows={upTo(4)} hasMore loadingMore onEndReached={more} />);
    rerender(<Readings rows={upTo(4)} hasMore onEndReached={more} />);
    await wait();
    expect(more).toHaveBeenCalledTimes(1);
    rerender(<Readings rows={upTo(8)} hasMore onEndReached={more} />);
    await wait();
    expect(more).toHaveBeenCalledTimes(2);
  });
});

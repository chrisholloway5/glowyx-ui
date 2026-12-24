import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
} from "./table.js";

function Example({ sort }: { sort?: "ascending" | "descending" | undefined }) {
  return (
    <Table>
      <TableCaption>Recent orders</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead sort={sort}>
            <TableSortButton>Amount</TableSortButton>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[1042, 1041, 1040, 1039].map((order) => (
          <TableRow key={order}>
            <TableCell>#{order}</TableCell>
            <TableCell>Ana Silva</TableCell>
            <TableCell>Paid</TableCell>
            <TableCell>$120.00</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell>$429.50</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Table", () => {
  it("is a table named by its caption", () => {
    render(<Example />);
    expect(screen.getByRole("table", { name: "Recent orders" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
    const footer = screen.getByText("Total").closest("tr");
    expect(footer).toHaveTextContent("$429.50");
  });

  it("announces the sorted column, and only that one", () => {
    render(<Example sort="descending" />);
    expect(screen.getByRole("columnheader", { name: "Amount" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    for (const name of ["Order", "Customer", "Status"]) {
      expect(screen.getByRole("columnheader", { name })).not.toHaveAttribute("aria-sort");
    }
  });

  it("names the sort button after its column, whatever the sort", () => {
    const { rerender } = render(<Example />);
    const states = [
      [undefined, "lucide-arrow-up-down", null],
      ["ascending", "lucide-arrow-up", "ascending"],
      ["descending", "lucide-arrow-down", "descending"],
    ] as const;
    for (const [sort, icon, dataSort] of states) {
      rerender(<Example sort={sort} />);
      const button = screen.getByRole("button", { name: "Amount" });
      const svg = button.querySelector("svg");
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveClass(icon);
      if (dataSort === null) expect(button).not.toHaveAttribute("data-sort");
      else expect(button).toHaveAttribute("data-sort", dataSort);
    }
  });

  it("marks a selected row, and drops a data-selected that is false", () => {
    render(
      <Table>
        <TableBody>
          <TableRow data-selected={true} className="data-selected:bg-accent" />
          <TableRow data-selected={false} />
          <TableRow aria-selected={false} />
          <TableRow data-state="selected" className="data-[state=selected]:bg-accent" />
          <TableRow data-state="selected" />
        </TableBody>
      </Table>,
    );
    const [selected, plain, unselected, fromShadcn, withoutClass] = screen.getAllByRole("row");
    expect(selected).toHaveAttribute("data-selected", "true");
    expect(selected).toHaveClass("data-selected:bg-accent");
    expect(selected).not.toHaveClass("data-selected:bg-primary/12");
    expect(plain).not.toHaveAttribute("data-selected");
    expect(unselected).toHaveAttribute("aria-selected", "false");
    expect(fromShadcn).toHaveClass("data-[state=selected]:bg-accent");
    expect(fromShadcn).not.toHaveClass("data-[state=selected]:bg-primary/12");
    expect(withoutClass).toHaveClass("data-[state=selected]:bg-primary/12");
  });

  it("doesn't submit a surrounding form", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Example />
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Amount" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets the keyboard reach a table wider than its container", () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    const { container } = render(<Example />);
    expect(container.querySelector("[data-slot=table-container]")).toHaveAttribute("tabindex", "0");
  });

  it("adds no tab stop to a table that fits", () => {
    const { container } = render(<Example />);
    const box = container.querySelector("[data-slot=table-container]");
    expect(box).not.toHaveAttribute("tabindex");
    expect(box).not.toHaveAttribute("role");
    expect(box).not.toHaveAttribute("aria-labelledby");
  });

  it("names the box that scrolls after its table, by a label or by the caption", async () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    const { container } = render(
      <>
        <Example />
        <Table>
          <TableCaption id="own">Own id</TableCaption>
        </Table>
        <Table aria-label="By label">
          <TableCaption>Not this</TableCaption>
        </Table>
        <h2 id="heading">By heading</h2>
        <Table aria-labelledby="heading" />
        <Table data-testid="nameless" />
      </>,
    );
    for (const name of ["Recent orders", "Own id", "By label", "By heading"]) {
      const box = screen.getByRole("group", { name });
      expect(box).toHaveAttribute("data-slot", "table-container");
      expect(box).toContainElement(screen.getByRole("table", { name }));
    }
    const nameless = screen.getByTestId("nameless").parentElement;
    expect(nameless).toHaveAttribute("role", "group");
    expect(nameless).not.toHaveAttribute("aria-labelledby");
    await expectNoA11yViolations(container);
  });

  it("takes and drops its tab stop as the table is resized", () => {
    const observers: ResizeObserverCallback[] = [];
    class RecordingObserver {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", RecordingObserver);
    let scrollWidth = 200;
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(() => scrollWidth);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    const { container } = render(<Example />);
    const box = container.querySelector("[data-slot=table-container]");
    expect(box).not.toHaveAttribute("tabindex");
    scrollWidth = 800;
    act(() => {
      for (const callback of observers) callback([], {} as ResizeObserver);
    });
    expect(box).toHaveAttribute("tabindex", "0");
    scrollWidth = 200;
    act(() => {
      for (const callback of observers) callback([], {} as ResizeObserver);
    });
    expect(box).not.toHaveAttribute("tabindex");
  });

  it("merges className last and forwards ref", () => {
    const tableRef = createRef<HTMLElement>();
    const buttonRef = createRef<HTMLElement>();
    render(
      <Table ref={tableRef} className="min-w-96 text-start text-lg">
        <TableHeader>
          <TableRow>
            <TableHead>
              <TableSortButton ref={buttonRef} className="gap-4">
                Amount
              </TableSortButton>
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(tableRef.current?.tagName).toBe("TABLE");
    expect(tableRef.current).toHaveClass("w-full", "min-w-96", "text-lg");
    expect(tableRef.current?.className.endsWith("text-lg")).toBe(true);
    expect(buttonRef.current?.tagName).toBe("BUTTON");
    expect(buttonRef.current).toHaveClass("gap-4");
    expect(buttonRef.current).not.toHaveClass("gap-1.5");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example />);
    const slots = Array.from(container.querySelectorAll("[data-slot]"), (el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual([
      "table-container",
      "table",
      "table-caption",
      "table-header",
      "table-row",
      "table-head",
      "table-head",
      "table-head",
      "table-head",
      "table-sort-button",
      "table-body",
      ...Array.from({ length: 4 }, () => [
        "table-row",
        "table-cell",
        "table-cell",
        "table-cell",
        "table-cell",
      ]).flat(),
      "table-footer",
      "table-row",
      "table-cell",
      "table-cell",
    ]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Example />);
    expect(html).toContain("Recent orders");
    expect(html).not.toContain("tabindex");
  });

  it("has no axe violations", async () => {
    const { container } = render(<Example sort="ascending" />);
    await expectNoA11yViolations(container);
  });
});

describe("Table, its looks", () => {
  const classes = (element: Element) => new Set(defaultClasses(element));

  it("draws today's table without any of the new props", () => {
    const { container } = render(<Example />);
    const head = screen.getByRole("columnheader", { name: "Order" });
    expect(classes(head)).toEqual(
      new Set([
        ..."h-10 whitespace-nowrap px-3 text-start align-middle font-medium".split(" "),
        "text-muted-foreground",
        "[&>[data-slot=checkbox]]:my-[calc((1lh-1rem)/2)]",
        "[&>[data-slot=checkbox]]:align-top",
      ]),
    );
    const cell = screen.getAllByRole("cell")[0] as HTMLElement;
    expect([...classes(cell)]).toEqual(expect.arrayContaining(["px-3", "py-2.5", "align-middle"]));
    expect(cell).not.toHaveClass("tabular-nums");
    const [row] = screen.getAllByRole("row");
    expect(defaultClasses(row)).toEqual(expect.arrayContaining(["border-b", "border-border"]));
    expect(row).not.toHaveAttribute("data-tone");
    expect(container.querySelector("thead")).toHaveAttribute("class", "");
    expect(container.querySelector("tbody")).toHaveAttribute(
      "class",
      "[&>tr:last-child]:border-b-0",
    );
    const box = container.querySelector("[data-slot=table-container]");
    expect(box).toHaveClass("overflow-x-auto", "rounded-md");
    expect(box).not.toHaveAttribute("style");
  });

  it("passes its size and lines to every cell, but not into a table inside one", () => {
    render(
      <Table size="sm" lines="grid" stripes data-testid="outer">
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell>Inner</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByTestId("outer")).toHaveAttribute("data-size", "sm");
    const head = screen.getByRole("columnheader", { name: "Order" });
    expect(defaultClasses(head)).toEqual(
      expect.arrayContaining(["h-8", "px-2", "not-last:border-e"]),
    );
    const inner = screen.getByText("Inner");
    expect([...classes(inner)]).toEqual(expect.arrayContaining(["px-3", "py-2.5"]));
    expect([...classes(inner)]).not.toContain("not-last:border-e");
    expect(inner.closest("tbody")?.className).not.toContain("nth-child(even)");
  });

  it("draws no lines with lines none", () => {
    const { container } = render(
      <Table lines="none">
        <TableBody>
          <TableRow />
        </TableBody>
        <TableFooter />
      </Table>,
    );
    expect(screen.getByRole("row")).not.toHaveClass("border-b");
    expect(container.querySelector("tfoot")).toHaveClass("border-t-0");
  });

  it("aligns the head of a numeric column with its cells", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell numeric>12</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    for (const cell of [screen.getByRole("columnheader"), screen.getByRole("cell")]) {
      expect(cell).toHaveClass("text-end", "tabular-nums");
      expect(cell).not.toHaveClass("text-start");
    }
  });

  it("keeps the class of a row's own over that of its tone", () => {
    render(
      <Table>
        <TableBody>
          <TableRow tone="warning" data-selected className="bg-accent" />
        </TableBody>
      </Table>,
    );
    const row = screen.getByRole("row");
    expect(row).toHaveAttribute("data-tone", "warning");
    expect(row).toHaveClass("bg-accent", "data-selected:bg-primary/12");
    expect(row).not.toHaveClass("bg-(--glowyx-table-fill)");
  });

  it("scrolls in a box as high as it is told, which the keyboard reaches", () => {
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(900);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(300);
    render(
      <>
        <Table aria-label="In px" maxHeight={300} stickyHeader containerClassName="my-4" />
        <Table aria-label="In rem" maxHeight="20rem" />
      </>,
    );
    const box = screen.getByRole("group", { name: "In px" });
    expect(box).toHaveStyle({ maxHeight: "300px" });
    expect(box).toHaveClass("overflow-auto", "my-4");
    expect(box).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("group", { name: "In rem" }).style.maxHeight).toBe("20rem");
  });

  it("lets its box clip and not scroll while a header sticks to the page", () => {
    const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    const { container, rerender } = render(<Table stickyHeader="page" />);
    const box = container.firstElementChild;
    expect(box).toHaveAttribute("data-sticks", "page");
    expect(box).toHaveClass("overflow-clip");
    // In a box with a height of its own the header sticks to that.
    rerender(<Table stickyHeader="page" maxHeight={200} />);
    expect(box).not.toHaveAttribute("data-sticks");
    expect(box).toHaveClass("overflow-auto");
    width.mockReturnValue(900);
    rerender(<Table stickyHeader="page" />);
    expect(box).not.toHaveAttribute("data-sticks");
    expect(box).toHaveClass("overflow-x-auto");
    expect(box).toHaveAttribute("tabindex", "0");
  });

  it("puts pinned columns one after the other, as many as there is room for", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    const clientWidth = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
    const table = () => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead pin="start">Order</TableHead>
            <TableHead pin="start">Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead pin="end">Actions</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    const { container, rerender } = render(table());
    const { style } = container.firstElementChild as HTMLElement;
    const places = () =>
      ["start-0", "start-1", "end-0"].map((at) => style.getPropertyValue(`--glowyx-table-${at}`));
    expect(places()).toEqual(["0px", "99px", "0px"]);
    clientWidth.mockReturnValue(300);
    rerender(table());
    expect(places()).toEqual(["0px", "auto", "auto"]);
    expect(screen.getByRole("columnheader", { name: "Order" })).toHaveAttribute(
      "data-pin",
      "start",
    );
  });

  it("leaves nothing behind of a column that isn't pinned any more", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(1200);
    const table = (pin?: "start") => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead pin={pin}>Order</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    const { container, rerender } = render(table("start"));
    const box = container.firstElementChild as HTMLElement;
    box.scrollLeft = 50;
    fireEvent.scroll(box);
    const left = () => [
      box.style.scrollPaddingInlineStart,
      box.style.getPropertyValue("--glowyx-table-start-edge-0"),
    ];
    expect(left()).toEqual(["99px", "1"]);
    rerender(table());
    expect(left()).toEqual(["", "0"]);
  });

  it("takes a shadow away that an earlier header left", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const scrolled = this.closest("[data-slot=table-container]")?.scrollTop ?? 0;
      return new DOMRect(0, this.tagName === "TBODY" ? 40 - scrolled : 0, 100, 40);
    });
    const table = (sticky: boolean) => (
      <Table stickyHeader={sticky} maxHeight={100}>
        <TableHeader />
        <TableBody />
      </Table>
    );
    const { container, rerender } = render(table(true));
    const box = container.firstElementChild as HTMLElement;
    const edge = () => box.style.getPropertyValue("--glowyx-table-top-edge") || "0";
    box.scrollTop = 30;
    fireEvent.scroll(box);
    expect(edge()).toBe("1");
    rerender(table(false));
    box.scrollTop = 0;
    rerender(table(true));
    expect(edge()).toBe("0");
  });

  it("holds a cut text in a box of its own", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell truncate>Friends of the Old Harbour Library</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("cell")).toHaveClass("max-w-64");
    expect(screen.getByText(/^Friends/)).toHaveAttribute("data-slot", "table-cell-text");
  });

  it("has no axe violations with all of them", async () => {
    const { container } = render(
      <Table size="lg" lines="grid" stripes stickyHeader maxHeight={200} surface="card">
        <TableCaption>Invoices</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead pin="start">Invoice</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow tone="error">
            <TableHead scope="row" pin="start" truncate>
              2041
            </TableHead>
            <TableCell numeric>12 days late</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await expectNoA11yViolations(container);
  });
});

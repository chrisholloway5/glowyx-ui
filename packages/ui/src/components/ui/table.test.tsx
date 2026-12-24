import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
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

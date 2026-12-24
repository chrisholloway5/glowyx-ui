import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { StockStatus, type StockStatusValue } from "./stock-status.js";

const states = [
  "in-stock",
  "low",
  "pre-order",
  "back-order",
  "out-of-stock",
  "discontinued",
] as const;
const root = () => document.querySelector<HTMLElement>("[data-slot=stock-status]");
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=stock-status-${name}]`);

describe("StockStatus", () => {
  it.each([
    [4382, "in-stock", "In stock"],
    [6, "in-stock", "In stock"],
    [5, "low", "Only 5 left"],
    [1, "low", "Only 1 left"],
    [0.5, "low", "Only 0.5 left"],
    [0, "out-of-stock", "Out of stock"],
    [-3, "out-of-stock", "Out of stock"],
  ])("reads the state from a count of %d", (count, status, words) => {
    render(<StockStatus count={count} />);
    expect(root()).toHaveAttribute("data-status", status);
    expect(root()).toHaveTextContent(new RegExp(`^${words}$`));
  });

  it("begins to be low where lowAt says, and never at 0", () => {
    const { rerender } = render(<StockStatus count={10} lowAt={10} />);
    expect(root()).toHaveTextContent("Only 10 left");
    rerender(<StockStatus count={1} lowAt={0} />);
    expect(root()).toHaveTextContent(/^In stock$/);
  });

  it("shows the number of many only when asked", () => {
    render(<StockStatus count={4382} exact />);
    expect(root()).toHaveTextContent("4,382 in stock");
  });

  it("draws nothing for a stock that isn't known", () => {
    for (const count of [undefined, null, Number.NaN]) {
      const { container, unmount } = render(<StockStatus count={count} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
    const { container } = render(<StockStatus status={"constructor" as StockStatusValue} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lets the status win over the count", () => {
    const { rerender } = render(<StockStatus status="pre-order" count={0} />);
    expect(root()).toHaveTextContent(/^Pre-order$/);
    rerender(<StockStatus status="low" />);
    expect(root()).toHaveTextContent("Only a few left");
    rerender(<StockStatus status="low" count={12} />);
    expect(root()).toHaveTextContent("Only 12 left");
    // A number that contradicts it isn't said.
    rerender(<StockStatus status="low" count={0} />);
    expect(root()).toHaveTextContent("Only a few left");
  });

  it("has an icon of another shape for each state, hidden from screen readers", () => {
    const shapes = states.map((status) => {
      const { unmount } = render(<StockStatus status={status} />);
      expect(slot("icon")).toHaveAttribute("aria-hidden", "true");
      const shape = slot("icon")?.querySelector("svg")?.innerHTML;
      unmount();
      return shape;
    });
    expect(new Set(shapes).size).toBe(states.length);
  });

  it("keeps the words of a dot for screen readers and the mouse", () => {
    render(<StockStatus variant="dot" status="back-order" detail="ships on 12 January" />);
    expect(slot("words")).toHaveClass("sr-only");
    expect(root()).toHaveTextContent("Back-order, ships on 12 January");
    expect(root()).toHaveAttribute("title", "Back-order, ships on 12 January");
    expect(slot("dot")).toHaveAttribute("aria-hidden", "true");
  });

  it("has a dot of another form for there, few, to order and gone", () => {
    const forms = states.map((status) => {
      const { unmount } = render(<StockStatus variant="dot" status={status} />);
      const form = slot("dot")?.className;
      unmount();
      return form;
    });
    expect(new Set(forms).size).toBe(4);
  });

  it("gives the label functions the number that is shown", () => {
    const low = vi.fn((count: number | null) => `Noch ${count}`);
    const inStock = vi.fn((count: number | null) => (count === null ? "Auf Lager" : `${count} da`));
    const labels = { low, "in-stock": inStock, discontinued: "Eingestellt" };
    const { rerender } = render(<StockStatus count={3} labels={labels} />);
    expect(root()).toHaveTextContent("Noch 3");
    expect(low).toHaveBeenLastCalledWith(3);
    rerender(<StockStatus count={30} labels={labels} />);
    expect(root()).toHaveTextContent("Auf Lager");
    expect(inStock).toHaveBeenLastCalledWith(null);
    rerender(<StockStatus count={30} labels={labels} exact />);
    expect(root()).toHaveTextContent("30 da");
    rerender(<StockStatus status="discontinued" labels={labels} />);
    expect(root()).toHaveTextContent("Eingestellt");
    rerender(<StockStatus count={0} labels={labels} />);
    expect(root()).toHaveTextContent("Out of stock");
  });

  it("shows the detail beside the text and the badge", () => {
    const { rerender } = render(<StockStatus status="pre-order" detail="Ships on 12 January" />);
    expect(slot("detail")).toHaveTextContent("Ships on 12 January");
    rerender(<StockStatus status="pre-order" variant="badge" detail="Ships on 12 January" />);
    expect(slot("badge")).toHaveTextContent(/^Pre-order$/);
    expect(slot("detail")).toHaveTextContent("Ships on 12 January");
    rerender(<StockStatus status="pre-order" detail="" />);
    expect(slot("detail")).toBeNull();
  });

  it("keeps the state and the detail apart in the name of a link around them", () => {
    for (const variant of ["text", "badge"] as const) {
      const { unmount } = render(
        <a href="/mug">
          <StockStatus variant={variant} status="pre-order" detail="Ships on 12 January" />
        </a>,
      );
      expect(screen.getByRole("link")).toHaveAccessibleName("Pre-order Ships on 12 January");
      unmount();
    }
  });

  it("changes its words after a page translator has wrapped them", () => {
    for (const variant of ["text", "badge", "dot"] as const) {
      const { rerender, unmount } = render(
        <StockStatus variant={variant} status="pre-order" detail="Ships on 12 January" />,
      );
      const walker = document.createTreeWalker(root() as Node, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode as Text);
      for (const text of texts) {
        const font = document.createElement("font");
        text.replaceWith(font);
        font.append(text);
      }
      rerender(<StockStatus variant={variant} status="in-stock" />);
      expect(root()).toHaveTextContent(/^In stock ?$/);
      unmount();
    }
  });

  it("merges className last, forwards its ref, renders another element and on a server", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<StockStatus count={9} ref={ref} render={<p />} className="text-foreground" />);
    expect(ref.current?.tagName).toBe("P");
    expect(ref.current).toHaveClass("text-foreground");
    expect(ref.current).not.toHaveClass("text-muted-foreground");
    expect(renderToString(<StockStatus count={9} />)).toContain("In stock");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <div>
        {(["text", "badge", "dot"] as const).map((variant) => (
          <p key={variant}>
            <StockStatus variant={variant} status="low" detail="Ships today" />
          </p>
        ))}
      </div>,
    );
    expect(screen.getAllByText("Only a few left").length).toBeGreaterThan(0);
    await expectNoA11yViolations(container);
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  SelectionLayer,
  type SelectionLayerProps,
  SelectionToolbar,
} from "./chart-selection-layer.js";

const layer = (props: Partial<SelectionLayerProps> = {}) => (
  <SelectionLayer
    slot="chart"
    rects={[{ x: [20, 60], y: [10, 50] }]}
    count="3"
    drawing={false}
    clearLabel="Clear"
    onClear={() => {}}
    {...props}
  />
);
const slot = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-selection-${name}"]`));

describe("SelectionLayer", () => {
  it("draws nothing without a box", () => {
    const { container } = render(layer({ rects: [] }));
    expect(container).toBeEmptyDOMElement();
  });

  it("has a grip at every side and corner that shows", () => {
    const { rerender } = render(layer());
    expect(slot("grip")).toHaveLength(8);
    // From edge to edge there are two sides, and beyond the plot none.
    rerender(layer({ rects: [{ x: [20, 60], y: [-Infinity, Infinity] }] }));
    expect(slot("grip")).toHaveLength(2);
    expect(slot("box")[0]?.style.height).toBe("100%");
    rerender(layer({ rects: [{ x: [20, 160], y: [-Infinity, Infinity] }] }));
    expect(slot("grip")).toHaveLength(1);
    expect(slot("box")[0]?.style.width).toBe("80%");
  });

  it("puts the pill where there is room", () => {
    const { rerender } = render(layer());
    expect(slot("pill")[0]?.style.left).toContain("60%");
    rerender(layer({ rects: [{ x: [50, 98], y: [0, 50] }] }));
    expect(slot("pill")[0]?.style.right).toContain("50%");
    rerender(layer({ rects: [{ x: [0, 100], y: [0, 50] }] }));
    expect(slot("pill")[0]?.style.right).toContain("0%");
  });

  it("has a cross once the box is drawn, and keeps its press from the plot", () => {
    const onClear = vi.fn();
    const onPlot = vi.fn();
    const { rerender } = render(layer({ drawing: true }), { container: document.body });
    expect(screen.queryByRole("button")).toBeNull();
    rerender(
      // biome-ignore lint/a11y: stands for the plot
      <div onClick={onPlot}>{layer({ onClear })}</div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(onPlot).not.toHaveBeenCalled();
  });
});

describe("SelectionToolbar", () => {
  it("has a plus only where a box can be added", () => {
    const props = {
      slot: "chart",
      buttonRef: { current: null },
      selecting: true,
      onSelectingChange: vi.fn(),
      selectLabel: "Select",
      adding: false,
      onAddingChange: vi.fn(),
      addLabel: "Add",
      text: "3 of 9",
      onKeyDown: vi.fn(),
    };
    const { rerender } = render(<SelectionToolbar {...props} adds={false} />);
    expect(screen.getByRole("button", { name: "Select", pressed: true })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
    rerender(<SelectionToolbar {...props} adds />);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(props.onAddingChange.mock.calls[0]?.[0]).toBe(true);
    expect(slot("count")[0]).toHaveTextContent("3 of 9");
  });
});

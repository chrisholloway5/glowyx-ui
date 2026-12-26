import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSortableTreeDrag } from "./use-sortable-tree-drag.js";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const onStart = vi.fn();
const onMove = vi.fn();
const onEnd = vi.fn();
beforeEach(() => vi.clearAllMocks());

function Row({ disabled = false }: { disabled?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { press } = useSortableTreeDrag(root, { disabled, onStart, onMove, onEnd });
  return (
    <div ref={root} data-testid="row" onPointerDown={(event) => press(event, "a", false)}>
      <button type="button" onPointerDown={(event) => press(event, "a", true)}>
        Move
      </button>
      <input />
    </div>
  );
}

function pointer(type: string, target: Element | Window, x: number, y: number, by = "mouse") {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, buttons: 1 });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    pointerType: { value: by },
  });
  act(() => void target.dispatchEvent(event));
}

it("starts after some px, and tells how far it has come", () => {
  render(<Row />);
  pointer("pointerdown", screen.getByRole("button"), 10, 10);
  pointer("pointermove", window, 12, 12);
  expect(onStart).not.toHaveBeenCalled();
  pointer("pointermove", window, 30, 50);
  expect(onStart.mock.calls).toEqual([["a"]]);
  expect(onMove).toHaveBeenLastCalledWith("a", { x: 30, y: 50, byX: 20, byY: 40 });
  pointer("pointerup", window, 30, 50);
  expect(onEnd.mock.calls).toEqual([["a", true]]);
});

it("waits for a finger to rest on a row, and lets it scroll before", () => {
  render(<Row />);
  const row = screen.getByTestId("row");
  pointer("pointerdown", row, 10, 10, "touch");
  pointer("pointermove", window, 10, 40, "touch");
  act(() => void vi.advanceTimersByTime(400));
  expect(onStart).not.toHaveBeenCalled();
  pointer("pointerdown", row, 10, 10, "touch");
  act(() => void vi.advanceTimersByTime(260));
  expect(onStart).toHaveBeenCalledTimes(1);
  pointer("pointercancel", window, 10, 10, "touch");
  expect(onEnd.mock.calls).toEqual([["a", false]]);
});

it("never starts from a field, and ends when it is disabled", () => {
  const { rerender } = render(<Row />);
  pointer("pointerdown", screen.getByRole("textbox"), 10, 10);
  pointer("pointermove", window, 10, 40);
  expect(onStart).not.toHaveBeenCalled();
  pointer("pointerdown", screen.getByTestId("row"), 10, 10);
  pointer("pointermove", window, 10, 40);
  expect(onStart).toHaveBeenCalledTimes(1);
  rerender(<Row disabled />);
  expect(onEnd.mock.calls).toEqual([["a", false]]);
});

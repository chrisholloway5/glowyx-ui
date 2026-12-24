import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ControllableStateOptions, useControllableState } from "./use-controllable-state.js";

type Options = ControllableStateOptions<number | null, [reason?: string]>;

const setup = (initialProps: Options) =>
  renderHook((props: Options) => useControllableState(props), {
    initialProps,
    wrapper: StrictMode,
  });

/** A counter whose button adds one twice, and whose owner allows no more than `max`. */
function Counter(props: { value?: number; onValueChange?: (value: number) => void }) {
  const [value, setValue] = useControllableState({ ...props, defaultValue: 0 });
  const add = () => setValue((last) => last + 1);
  return (
    <button
      type="button"
      onClick={() => {
        add();
        add();
      }}
    >
      {value}
    </button>
  );
}

function Owner({ max, onAsk }: { max: number; onAsk: (value: number) => void }) {
  const [value, setValue] = useState(0);
  return (
    <Counter
      value={value}
      onValueChange={(next) => {
        onAsk(next);
        if (next <= max) setValue(next);
      }}
    />
  );
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  warn.mockRestore();
});

describe("useControllableState", () => {
  it("starts with the default and keeps its own changes", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = setup({ defaultValue: 1, onValueChange });
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2, "press"));
    expect(result.current[0]).toBe(2);
    expect(onValueChange.mock.calls).toEqual([[2, "press"]]);
    rerender({ defaultValue: 9, onValueChange });
    expect(result.current[0]).toBe(2);
  });

  it("makes the default with a function, on a server too", () => {
    const { result } = setup({ defaultValue: () => 7 });
    expect(result.current[0]).toBe(7);
    expect(renderToString(<Counter value={3} />)).toContain("3");
  });

  it("shows the owner's value only", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = setup({ value: 1, defaultValue: 0, onValueChange });
    act(() => result.current[1](2));
    expect(onValueChange.mock.calls).toEqual([[2]]);
    expect(result.current[0]).toBe(1);
    rerender({ value: 5, defaultValue: 0, onValueChange });
    expect(result.current[0]).toBe(5);
  });

  it("adds up two function updates in one event, whoever holds the value", () => {
    const onAsk = vi.fn();
    render(<Counter onValueChange={onAsk} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("4");
    expect(onAsk.mock.calls).toEqual([[1], [2], [3], [4]]);
  });

  it("forgets what an owner has refused", () => {
    const onAsk = vi.fn();
    render(<Owner max={2} onAsk={onAsk} />);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(button).toHaveTextContent("2");
    fireEvent.click(button);
    fireEvent.click(button);
    expect(button).toHaveTextContent("2");
    expect(onAsk.mock.calls).toEqual([[1], [2], [3], [4], [3], [4]]);
  });

  it("isn't called when nothing changes", () => {
    const onValueChange = vi.fn();
    const own = setup({ defaultValue: Number.NaN, onValueChange });
    act(() => own.result.current[1](Number.NaN));
    const held = setup({ value: 1, defaultValue: 0, onValueChange });
    act(() => held.result.current[1]((last) => last));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("calls the newest onValueChange, and its setter stays the same", () => {
    const [first, second] = [vi.fn(), vi.fn()];
    const { result, rerender } = setup({ defaultValue: 0, onValueChange: first });
    const [, setValue] = result.current;
    rerender({ defaultValue: 0, onValueChange: second });
    expect(result.current[1]).toBe(setValue);
    act(() => setValue(1));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("takes null for a value", () => {
    const { result } = setup({ value: null, defaultValue: 4 });
    expect(result.current[0]).toBeNull();
    act(() => result.current[1](2));
    expect(result.current[0]).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns once when it changes hands, with the prop's name", () => {
    const { result, rerender } = setup({ defaultValue: 1, name: "open" });
    rerender({ value: 3, defaultValue: 1, name: "open" });
    expect(result.current[0]).toBe(3);
    rerender({ defaultValue: 1, name: "open" });
    rerender({ value: 3, defaultValue: 1, name: "open" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("`open`");
    expect(warn.mock.calls[0]?.[0]).toContain("`defaultOpen`");
  });

  it("says nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const { rerender } = setup({ defaultValue: 1 });
    rerender({ value: 3, defaultValue: 1 });
    expect(warn).not.toHaveBeenCalled();
  });
});

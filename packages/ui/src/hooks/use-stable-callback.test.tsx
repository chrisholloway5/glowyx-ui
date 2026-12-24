import { act, render, renderHook, screen } from "@testing-library/react";
import { memo, StrictMode, Suspense, startTransition, useLayoutEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { useStableCallback } from "./use-stable-callback.js";

type Say = () => string;

const drawn = vi.fn();
const Item = memo(function Item({ onPick }: { onPick: (id: number) => void }) {
  drawn();
  return (
    <button type="button" onClick={() => onPick(5)}>
      Pick
    </button>
  );
});

function Sum() {
  const [sum, setSum] = useState(0);
  const pick = useStableCallback((id: number) => setSum(sum + id));
  return (
    <>
      <output>{sum}</output>
      <Item onPick={pick} />
    </>
  );
}

function Listener({ say, heard }: { say: Say; heard: string[] }) {
  useLayoutEffect(() => void heard.push(say()));
  return null;
}

function Speaker({ word, heard }: { word: string; heard: string[] }) {
  return <Listener say={useStableCallback(() => word)} heard={heard} />;
}

/** Holds the page back while it is to show the word "two". */
const gate: { wait: Promise<void> | null } = { wait: null };
function Slow({ word }: { word: string }) {
  if (word === "two" && gate.wait) throw gate.wait;
  return <p>{word}</p>;
}

const outside: { say: Say; setWord: (word: string) => void } = { say: () => "", setWord() {} };
function Transition() {
  const [word, setWord] = useState("one");
  outside.setWord = setWord;
  outside.say = useStableCallback(() => word);
  return <Slow word={word} />;
}

function CallsWhileRendering() {
  return <p>{useStableCallback(() => "x")()}</p>;
}

describe("useStableCallback", () => {
  it("keeps its identity over renders, and runs the newest callback", () => {
    const { result, rerender } = renderHook((word: string) => useStableCallback(() => word), {
      initialProps: "one",
    });
    const first = result.current;
    expect(first()).toBe("one");
    rerender("two");
    expect(result.current).toBe(first);
    expect(first()).toBe("two");
  });

  it("leaves a memoised child alone", () => {
    drawn.mockClear();
    render(<Sum />);
    act(() => screen.getByRole("button").click());
    act(() => screen.getByRole("button").click());
    expect(screen.getByRole("status")).toHaveTextContent("10");
    expect(drawn).toHaveBeenCalledTimes(1);
  });

  it("is new by the time a child's layout effect calls it", () => {
    const heard: string[] = [];
    const { rerender } = render(<Speaker word="one" heard={heard} />, { wrapper: StrictMode });
    heard.length = 0;
    rerender(<Speaker word="two" heard={heard} />);
    expect(heard).toEqual(["two"]);
  });

  it("doesn't hear of a render that is thrown away", async () => {
    let open = () => {};
    gate.wait = new Promise((resolve) => {
      open = resolve;
    });
    render(
      <Suspense>
        <Transition />
      </Suspense>,
    );
    await act(async () => startTransition(() => outside.setWord("two")));
    expect(screen.getByText("one")).toBeInTheDocument();
    expect(outside.say()).toBe("one");
    await act(async () => {
      gate.wait = null;
      open();
    });
    expect(screen.getByText("two")).toBeInTheDocument();
    expect(outside.say()).toBe("two");
  });

  it("throws in the first render and on a server, and says what to do", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CallsWhileRendering />)).toThrow(/while rendering/);
    expect(() => renderToString(<CallsWhileRendering />)).toThrow(/while rendering/);
    error.mockRestore();
  });

  it("does nothing without a callback, until there is one", () => {
    const { result, rerender } = renderHook(
      (double: ((n: number) => number) | undefined) => useStableCallback(double),
      { initialProps: undefined },
    );
    expect(result.current(2)).toBeUndefined();
    rerender((n) => n * 2);
    expect(result.current(2)).toBe(4);
    rerender(undefined);
    expect(result.current(2)).toBeUndefined();
  });

  it("still runs after the component is gone", () => {
    const { result, unmount } = renderHook(() => useStableCallback(() => "late"));
    unmount();
    expect(result.current()).toBe("late");
  });

  it("only says undefined where the callback may be missing", () => {
    const { result: sure } = renderHook(() => useStableCallback((n: number) => String(n)));
    expectTypeOf(sure.current).toEqualTypeOf<(n: number) => string>();
    const maybe = undefined as ((n: number) => string) | undefined;
    const { result: unsure } = renderHook(() => useStableCallback(maybe));
    expectTypeOf(unsure.current).toEqualTypeOf<(n: number) => string | undefined>();
  });
});

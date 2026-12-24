import { act, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useState } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { createPartContext } from "./part-context.js";

interface RatingState {
  value: number;
  setValue: (value: number) => void;
}

const [RatingProvider, useRating] = createPartContext<RatingState>("Rating");
const [BoxProvider, useBox] = createPartContext<unknown>("Box");
const setValue = () => {};
let renders = 0;

function Star() {
  renders++;
  return <output>{useRating("RatingStar").value}</output>;
}

function LooseStar() {
  const rating = useRating("RatingStar", { optional: true });
  expectTypeOf(rating).toEqualTypeOf<RatingState | null>();
  return <output>{rating ? rating.value : "alone"}</output>;
}

const got: unknown[] = [];

function BoxPart() {
  got.push(useBox("BoxPart"));
  return null;
}

let change: (value: number) => void = () => {};
let again: () => void = () => {};

function Rating({ children }: { children: ReactNode }) {
  const [value, set] = useState(1);
  const [, count] = useState(0);
  change = set;
  again = () => count((n) => n + 1);
  return <RatingProvider value={{ value, setValue }}>{children}</RatingProvider>;
}

const shown = () => screen.getAllByRole("status").map((each) => each.textContent);

afterEach(() => {
  got.length = 0;
  vi.restoreAllMocks();
});

describe("createPartContext", () => {
  it("gives the value of the nearest provider", () => {
    render(
      <RatingProvider value={{ value: 3, setValue }}>
        <Star />
        <RatingProvider value={{ value: 5, setValue }}>
          <Star />
        </RatingProvider>
      </RatingProvider>,
    );
    expect(shown()).toEqual(["3", "5"]);
    expectTypeOf(useRating).returns.toEqualTypeOf<RatingState | null>();
  });

  it("throws outside, with both names", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Star />)).toThrow("RatingStar must be used inside Rating.");
    expect(() => render(<Star />)).toThrow("two copies of Rating");
  });

  it("gives null outside when it is optional, and the value inside", () => {
    render(
      <>
        <LooseStar />
        <RatingProvider value={{ value: 2, setValue }}>
          <LooseStar />
        </RatingProvider>
      </>,
    );
    expect(shown()).toEqual(["alone", "2"]);
  });

  it("renders no part for a new object with the same entries, but for one that differs", () => {
    render(
      <Rating>
        <Star />
      </Rating>,
      { wrapper: StrictMode },
    );
    renders = 0;
    act(() => again());
    expect(renders).toBe(0);
    act(() => change(4));
    expect(renders).toBeGreaterThan(0);
    expect(shown()).toEqual(["4"]);
  });

  it("compares lists too, and hands on what it can't look into", () => {
    const part = <BoxPart />;
    const values = [["a", 1], ["a", 1], ["a"], { 0: "a" }, new Map([["a", 1]]), new Map()];
    const { rerender } = render(<BoxProvider value={values[0]}>{part}</BoxProvider>);
    for (const value of values.slice(1)) rerender(<BoxProvider value={value}>{part}</BoxProvider>);
    expect(got).toHaveLength(5);
    expect(got.at(-1)).toBe(values.at(-1));
  });

  it("takes undefined and null for values", () => {
    for (const value of [undefined, null]) {
      render(
        <BoxProvider value={value}>
          <BoxPart />
        </BoxProvider>,
      );
    }
    expect(got).toEqual([undefined, null]);
  });

  it("is named after the component in React's tools", () => {
    expect(RatingProvider.displayName).toBe("RatingProvider");
  });
});

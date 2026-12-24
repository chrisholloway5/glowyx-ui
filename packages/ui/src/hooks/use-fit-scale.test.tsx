import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseFitScaleOptions, useFitScale } from "./use-fit-scale.js";

function Frame({
  natural = 1000,
  gone = false,
  onRender,
  ...options
}: UseFitScaleOptions & { natural?: number; gone?: boolean; onRender?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const scale = useFitScale(box, natural, options);
  onRender?.();
  return (
    <>
      {gone || <div ref={box} data-testid="box" />}
      <output>{scale}</output>
    </>
  );
}

const box = () => screen.getByTestId("box");
const scale = () => Number(screen.getByRole("status").textContent);
const resize = (width: number) => act(() => triggerResize(box(), width, 100));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useFitScale", () => {
  it("goes by initialWidth on a server, by 1 without it", () => {
    expect(renderToString(<Frame initialWidth={320} />)).toContain(">0.32<");
    expect(renderToString(<Frame initialWidth={3000} max={1} />)).toContain(">1<");
    expect(renderToString(<Frame />)).toContain(">1<");
  });

  it("follows the width of the box", () => {
    render(<Frame initialWidth={320} />);
    expect(scale()).toBe(0.32);
    resize(250);
    expect(scale()).toBe(0.25);
    resize(1500);
    expect(scale()).toBe(1.5);
  });

  it("never goes above max, and knows the width when max changes", () => {
    const { rerender } = render(<Frame max={1} />);
    resize(1500);
    resize(2500);
    expect(scale()).toBe(1);
    rerender(<Frame max={2} />);
    expect(scale()).toBe(2);
    rerender(<Frame natural={5000} />);
    expect(scale()).toBe(0.5);
  });

  it("renders nothing for a change under a thousandth", () => {
    const onRender = vi.fn();
    render(<Frame onRender={onRender} />);
    resize(500);
    const before = onRender.mock.calls.length;
    resize(500.3);
    resize(499.8);
    expect(onRender).toHaveBeenCalledTimes(before);
    expect(scale()).toBe(0.5);
  });

  it("has the right factor before the first paint, between the paddings", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      width: "460px",
      boxSizing: "border-box",
      paddingLeft: "20px",
      paddingRight: "20px",
      borderLeftWidth: "10px",
      borderRightWidth: "10px",
    } as CSSStyleDeclaration);
    render(<Frame initialWidth={900} />);
    expect(scale()).toBe(0.4);
  });

  it("keeps the last factor while the box is hidden", () => {
    render(<Frame />);
    resize(250);
    resize(0);
    expect(scale()).toBe(0.25);
  });

  it("finds a box that comes later, and lets go of it", () => {
    const { rerender, unmount } = render(<Frame gone />, { wrapper: StrictMode });
    expect(scale()).toBe(1);
    rerender(<Frame />);
    resize(700);
    expect(scale()).toBe(0.7);
    unmount();
    expect([...MockResizeObserver.instances].flatMap((one) => [...one.elements])).toEqual([]);
  });

  it.each([0, -5, Number.NaN])("gives 1 for content of %d px", (natural) => {
    render(<Frame natural={natural} />);
    resize(400);
    expect(scale()).toBe(1);
  });

  it("measures once without a ResizeObserver", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 300, 100),
    );
    render(<Frame />);
    await act(async () => {});
    expect(scale()).toBe(0.3);
  });
});

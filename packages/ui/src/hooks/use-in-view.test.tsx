import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver, triggerIntersection } from "../../test/observers.js";
import { useInView } from "./use-in-view.js";

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div ref={ref} data-testid="probe">
      {String(inView)}
    </div>
  );
}

describe("useInView", () => {
  it("is false until the element intersects, then true", () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");
    expect(el).toHaveTextContent("false");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(el).toHaveTextContent("false");
  });

  it("returns true when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      render(<Probe />);
      expect(screen.getByTestId("probe")).toHaveTextContent("true");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("disconnects its observer on unmount", () => {
    const disconnect = vi.spyOn(MockIntersectionObserver.prototype, "disconnect");
    const { unmount } = render(<Probe />);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    disconnect.mockRestore();
  });
});

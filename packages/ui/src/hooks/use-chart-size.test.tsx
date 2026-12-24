import { act, render, screen } from "@testing-library/react";
import { StrictMode, useLayoutEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type ChartSize, useChartSize } from "./use-chart-size.js";

const seen = vi.fn<(size: ChartSize) => void>();
let layout = { width: 400, height: 200 };

beforeEach(() => {
  layout = { width: 400, height: 200 };
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => layout.width);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => layout.height);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  seen.mockClear();
});

interface PlotProps {
  shown?: boolean;
  padding?: string;
  fallback?: { width: number; height: number };
}

function Plot({ shown = true, padding, fallback }: PlotProps) {
  const box = useRef<HTMLDivElement>(null);
  const size = useChartSize(box, fallback);
  useLayoutEffect(() => {
    seen(size);
  });
  return (
    <>
      <output>{`${size.width} x ${size.height}, ${size.measured ? "measured" : "guessed"}`}</output>
      {shown && <div ref={box} data-testid="plot" style={{ padding }} />}
    </>
  );
}

const text = () => screen.getByRole("status").textContent;
const resize = (width: number, height: number) =>
  act(() => triggerResize(screen.getByTestId("plot"), width, height));

describe("useChartSize", () => {
  it("lays a server's chart out for the fallback", () => {
    expect(renderToString(<Plot />)).toContain("640 x 256, guessed");
    expect(renderToString(<Plot fallback={{ width: 300, height: 80 }} />)).toContain("300 x 80");
  });

  it("has the size before the paint, and follows it", () => {
    render(<Plot />);
    // No observer has spoken yet.
    expect(text()).toBe("400 x 200, measured");
    resize(512.4, 200);
    expect(text()).toBe("512 x 200, measured");
  });

  it("measures the room inside", () => {
    render(<Plot padding="10px 20px" />);
    expect(text()).toBe("360 x 180, measured");
  });

  it("keeps the fallback while it is hidden, and has the size when it is shown", () => {
    layout = { width: 0, height: 0 };
    render(<Plot />);
    resize(0, 0);
    expect(text()).toBe("640 x 256, guessed");
    resize(480, 200);
    expect(text()).toBe("480 x 200, measured");
    resize(0, 0);
    expect(text()).toBe("480 x 200, measured");
  });

  it("renders nothing for less than a pixel, but adds small steps up", () => {
    render(<Plot />);
    resize(400.4, 200);
    seen.mockClear();
    resize(400.9, 200.4);
    resize(399.7, 199.6);
    expect(seen).not.toHaveBeenCalled();
    resize(401.1, 200);
    expect(text()).toBe("401 x 200, measured");
  });

  it("measures a plot that comes later, and keeps the size while there is none", () => {
    const { rerender } = render(<Plot shown={false} />);
    expect(text()).toBe("640 x 256, guessed");
    rerender(<Plot />);
    expect(text()).toBe("400 x 200, measured");
    rerender(<Plot shown={false} />);
    expect(text()).toBe("400 x 200, measured");
  });

  it("answers with the same object until the size changes", () => {
    const { rerender } = render(<Plot shown={false} />);
    rerender(<Plot shown={false} fallback={{ width: 640, height: 256 }} />);
    expect(seen.mock.calls[1]?.[0]).toBe(seen.mock.calls[0]?.[0]);
  });

  it("shares one observer between all charts, and lets go of it", () => {
    const { unmount } = render(
      <StrictMode>
        <Plot />
        <Plot />
      </StrictMode>,
    );
    expect(MockResizeObserver.instances.size).toBe(1);
    unmount();
    expect(MockResizeObserver.instances.size).toBe(0);
  });

  it("still knows the first size without a ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Plot />);
    expect(text()).toBe("400 x 200, measured");
  });
});

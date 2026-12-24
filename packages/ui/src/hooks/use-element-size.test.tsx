import { act, render, screen } from "@testing-library/react";
import { StrictMode, useLayoutEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseElementSizeOptions, useElementSize } from "./use-element-size.js";

const seen = vi.fn();
let layout = { width: 200, height: 100 };

beforeEach(() => {
  layout = { width: 200, height: 100 };
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => layout.width);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => layout.height);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => layout.width - 2);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => layout.height - 2);
});
afterEach(() => {
  vi.restoreAllMocks();
  seen.mockClear();
});

function Box({ shown = true, ...options }: UseElementSizeOptions & { shown?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref, options);
  useLayoutEffect(() => {
    seen(size);
  });
  return (
    <>
      <output>{size ? `${size.width} x ${size.height}` : "none"}</output>
      {shown && <div ref={ref} data-testid="box" style={{ padding: "10px 20px" }} />}
    </>
  );
}

const text = () => screen.getByRole("status").textContent;
const resize = (width: number, height: number) =>
  act(() => triggerResize(screen.getByTestId("box"), width, height));

describe("useElementSize", () => {
  it("is undefined on a server", () => {
    expect(renderToString(<Box />)).toContain("none");
  });

  it("has the size before the paint, and follows it", () => {
    render(<Box />);
    // No observer has spoken yet.
    expect(text()).toBe("200 x 100");
    resize(240, 100);
    expect(text()).toBe("240 x 100");
  });

  it("measures the room inside", () => {
    render(<Box box="content-box" />);
    expect(text()).toBe("158 x 78");
  });

  it("measures an element that comes back anew, and has no size meanwhile", () => {
    const { rerender } = render(<Box />);
    rerender(<Box shown={false} />);
    expect(text()).toBe("none");
    layout = { width: 300, height: 100 };
    rerender(<Box />);
    expect(text()).toBe("300 x 100");
    resize(320, 100);
    expect(text()).toBe("320 x 100");
  });

  it("spares the renders for parts of a pixel, unless they are asked for", () => {
    const { rerender } = render(<Box />);
    seen.mockClear();
    resize(200.3, 100.2);
    expect(seen).not.toHaveBeenCalled();
    rerender(<Box round={false} />);
    resize(200.4, 100.2);
    expect(text()).toBe("200.4 x 100.2");
  });

  it("knows the exact size at once when parts of a pixel are asked for later", () => {
    const { rerender } = render(<Box />);
    resize(200.4, 100.2);
    rerender(<Box round={false} />);
    expect(text()).toBe("200.4 x 100.2");
    rerender(<Box />);
    expect(text()).toBe("200 x 100");
  });

  it("is 0 by 0 while the element is hidden", () => {
    render(<Box />);
    resize(0, 0);
    expect(text()).toBe("0 x 0");
  });

  it("shares one observer, and lets go of it", () => {
    const { unmount } = render(
      <StrictMode>
        <Box />
        <Box />
      </StrictMode>,
    );
    expect(MockResizeObserver.instances.size).toBe(1);
    unmount();
    expect(MockResizeObserver.instances.size).toBe(0);
  });
});

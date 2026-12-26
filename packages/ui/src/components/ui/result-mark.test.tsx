import { act, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultMark } from "./result-mark.js";

const mark = () => document.querySelector("[data-slot=result-mark]") as HTMLElement;
const part = (name: string) => document.querySelector(`[data-slot=result-mark-${name}]`);
const wait = (name: string) =>
  Array.from(document.querySelectorAll<SVGElement>(`[data-slot=result-mark-${name}]`), (each) =>
    Number.parseFloat(each.style.transitionDelay),
  );

/** jsdom draws nothing: these stand for the drawing's transitions. Returns what ends them. */
function drawing() {
  let end = (_ended?: "cancelled") => {};
  const finished = new Promise<void>((resolve, reject) => {
    end = (ended) => (ended ? reject(new Error("cancelled")) : resolve());
  });
  finished.catch(() => {});
  Object.assign(Element.prototype, { getAnimations: () => [{ finished }] });
  return (ended?: "cancelled") => act(async () => end(ended));
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "getAnimations");
});

describe("ResultMark", () => {
  it("is hidden without a label and an image with one", () => {
    const { rerender } = render(<ResultMark />);
    expect(mark()).toHaveAttribute("aria-hidden", "true");
    expect(mark()).not.toHaveAttribute("role");
    rerender(<ResultMark label="Paid" />);
    expect(mark()).not.toHaveAttribute("aria-hidden");
    expect(mark()).toHaveAttribute("role", "img");
    expect(mark()).toHaveAccessibleName("Paid");
  });

  it("also takes its name from an aria-label or another element", () => {
    const { rerender } = render(<ResultMark aria-label="Paid" />);
    expect(screen.getByRole("img", { name: "Paid" })).toBe(mark());
    rerender(
      <>
        <ResultMark aria-labelledby="words" />
        <p id="words">Order placed</p>
      </>,
    );
    expect(screen.getByRole("img", { name: "Order placed" })).toBe(mark());
  });

  it("gives each result a drawing of its own", () => {
    const drawings = (["success", "error", "warning", "info"] as const).map((result) => {
      const { container, unmount } = render(<ResultMark result={result} />);
      const paths = Array.from(
        container.querySelectorAll("[data-slot=result-mark-stroke]"),
        (path) => path.getAttribute("d"),
      ).join();
      unmount();
      return paths;
    });
    expect(new Set(drawings).size).toBe(4);
  });

  it("is whole in the server's page, which holds its movement too", () => {
    const html = renderToString(<ResultMark />);
    expect(html).toContain("result-mark-ring");
    expect(html).toContain("result-mark-stroke");
    expect(html).toContain("starting:");
    expect(renderToString(<ResultMark animated={false} />)).not.toContain("starting:");
  });

  it("calls onDrawn once when the drawing ends", async () => {
    const end = drawing();
    const onDrawn = vi.fn();
    const { rerender } = render(
      <StrictMode>
        <ResultMark onDrawn={onDrawn} />
      </StrictMode>,
    );
    await act(async () => {});
    expect(onDrawn).not.toHaveBeenCalled();
    await end();
    expect(onDrawn).toHaveBeenCalledTimes(1);
    rerender(
      <StrictMode>
        <ResultMark onDrawn={onDrawn} size="lg" />
      </StrictMode>,
    );
    await act(async () => {});
    expect(onDrawn).toHaveBeenCalledTimes(1);
  });

  it("calls onDrawn once after mounting when nothing moves any more", async () => {
    const onDrawn = vi.fn();
    render(
      <StrictMode>
        <ResultMark onDrawn={onDrawn} />
      </StrictMode>,
    );
    await act(async () => {});
    expect(onDrawn).toHaveBeenCalledTimes(1);
  });

  it("calls the latest onDrawn, also when the browser gives the drawing up", async () => {
    const end = drawing();
    const [first, latest] = [vi.fn(), vi.fn()];
    const { rerender } = render(<ResultMark onDrawn={first} />);
    rerender(<ResultMark onDrawn={latest} />);
    await end("cancelled");
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it("doesn't call onDrawn once it is gone", async () => {
    const end = drawing();
    const onDrawn = vi.fn();
    render(<ResultMark onDrawn={onDrawn} />).unmount();
    await end();
    expect(onDrawn).not.toHaveBeenCalled();
  });

  it("keeps the ring when the result changes and draws the new mark without a wait", async () => {
    const onDrawn = vi.fn();
    const { rerender } = render(<ResultMark result="error" onDrawn={onDrawn} />);
    await act(async () => {});
    const [ring, stroke] = [part("ring"), part("stroke")];
    expect(Math.min(...wait("stroke"))).toBeGreaterThan(0);
    rerender(<ResultMark result="success" onDrawn={onDrawn} />);
    await act(async () => {});
    expect(part("ring")).toBe(ring);
    expect(part("stroke")).not.toBe(stroke);
    expect(wait("stroke")).toEqual([0]);
    expect(onDrawn).toHaveBeenCalledTimes(2);
  });

  it("doesn't draw itself again when only its look changes", () => {
    const { rerender } = render(<ResultMark variant="solid" />);
    const [disc, stroke] = [part("disc"), part("stroke")];
    rerender(<ResultMark variant="seal" />);
    expect(part("disc")).toBe(disc);
    rerender(<ResultMark variant="ring" />);
    expect(part("ring")).toBe(disc);
    expect(part("stroke")).toBe(stroke);
  });

  it("passes props, a ref and classes to its root, and leaves the halo out", () => {
    const ref = createRef<HTMLElement>();
    render(<ResultMark ref={ref} id="done" className="text-primary" halo={false} size="lg" />);
    expect(ref.current).toBe(mark());
    expect(mark()).toHaveAttribute("id", "done");
    expect(mark()).toHaveClass("text-primary", "size-(--glowyx-result-mark-size,--spacing(28))");
    expect(mark()).not.toHaveClass("text-(--glowyx-tone)");
    expect(part("halo")).toBeNull();
  });

  it("takes no children: the drawing is its own", () => {
    // @ts-expect-error the drawing is the mark's own.
    render(<ResultMark>x</ResultMark>);
    expect(mark().textContent).toBe("");
  });
});

import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  CircularProgress,
  CircularProgressLabel,
  type CircularProgressProps,
  CircularProgressValue,
} from "./circular-progress.js";

const tree = (props: Partial<CircularProgressProps> = {}) => (
  <CircularProgress value={40} locale="en-US" {...props}>
    <CircularProgressValue />
    <CircularProgressLabel>Upload</CircularProgressLabel>
  </CircularProgress>
);
const part = (name: string) => document.querySelector(`[data-slot=circular-progress-${name}]`);
const ring = () => screen.getByRole("progressbar", { name: "Upload" });
/** What the line covers, in percent, with its two round ends. */
const covers = () => {
  const line = part("indicator");
  const [dash = 0] = (line?.getAttribute("stroke-dasharray") ?? "").split(" ").map(Number);
  const start = -Number(line?.getAttribute("stroke-dashoffset"));
  return Math.min(100, dash + 2 * start);
};

let warnings: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("CircularProgress", () => {
  it("shows its value as a ring and as text", async () => {
    render(tree());
    expect(ring()).toHaveAttribute("aria-valuenow", "40");
    expect(ring()).toHaveAttribute("aria-valuetext", "40%");
    expect(part("value")).toHaveTextContent("40%");
    expect(part("value")).toHaveAttribute("aria-hidden", "true");
    expect(covers()).toBeCloseTo(40);
    expect(warnings).not.toHaveBeenCalled();
    await expectNoA11yViolations(document.body);
  });

  it("draws nothing at 0, a sliver at once after it, and no gap at 100", () => {
    const { rerender } = render(tree({ value: 0 }));
    expect(part("indicator")).toHaveAttribute("visibility", "hidden");
    rerender(tree({ value: 0.3 }));
    expect(part("indicator")).not.toHaveAttribute("visibility");
    expect(part("value")).toHaveTextContent("1%");
    rerender(tree({ value: 99.6 }));
    expect(covers()).toBeLessThan(100);
    expect(part("value")).toHaveTextContent("99%");
    expect(ring()).toHaveAttribute("aria-valuetext", "99%");
    rerender(tree({ value: 100 }));
    expect(covers()).toBe(100);
    expect(part("value")).toHaveTextContent("100%");
  });

  it("holds a value outside min and max at the end", () => {
    const { rerender } = render(tree({ value: 12, min: 2, max: 10 }));
    expect(ring()).toHaveAttribute("aria-valuenow", "10");
    expect(covers()).toBe(100);
    rerender(tree({ value: -3, min: 2, max: 10 }));
    expect(part("value")).toHaveTextContent("0%");
  });

  it("formats its value, and lets a function write it", () => {
    render(
      <CircularProgress
        aria-label="Steps"
        value={3}
        max={5}
        format={{ style: "decimal" }}
        locale="en-US"
        getAriaValueText={(formatted) => `Step ${formatted} of 5`}
      >
        <CircularProgressValue>{(formatted) => `${formatted}/5`}</CircularProgressValue>
      </CircularProgress>,
    );
    const steps = screen.getByRole("progressbar", { name: "Steps" });
    expect(steps).toHaveAttribute("aria-valuetext", "Step 3 of 5");
    expect(part("value")).toHaveTextContent("3/5");
  });

  it("says no value while the length isn't known, and starts at the first number", () => {
    const { rerender } = render(tree({ value: null }));
    expect(ring()).not.toHaveAttribute("aria-valuenow");
    expect(ring()).toHaveAttribute("aria-valuetext", "indeterminate progress");
    expect(part("value")).toBeEmptyDOMElement();
    const turning = part("indicator");
    rerender(tree({ value: 40 }));
    // Another element has nothing to move on from.
    expect(part("indicator")).not.toBe(turning);
    expect(covers()).toBeCloseTo(40);
    const first = part("indicator");
    rerender(tree({ value: 60 }));
    expect(part("indicator")).toBe(first);
  });

  it("stands still and dashed with reduced motion", () => {
    const { rerender } = render(tree({ value: null }));
    const turning = part("indicator")?.parentElement;
    expect(turning).toHaveClass("animate-spin", "motion-reduce:animate-none");
    expect(turning).toHaveClass("motion-reduce:[&>path]:[stroke-dasharray:6.25]");
    rerender(tree({ value: null, shape: "arc" }));
    expect(part("indicator")).toHaveClass("motion-reduce:animate-none");
  });

  it("has a tick for complete and a cross for error, where it stopped", () => {
    const { rerender } = render(tree({ status: "error" }));
    expect(part("value")?.querySelector(".lucide-x")).toBeInTheDocument();
    expect(part("value")).not.toHaveTextContent("40%");
    expect(covers()).toBeCloseTo(40);
    expect(ring()).toHaveAttribute("aria-valuetext", "Failed");
    rerender(tree({ status: "complete", value: null }));
    expect(part("value")?.querySelector(".lucide-check")).toBeInTheDocument();
    expect(covers()).toBe(100);
    expect(ring()).toHaveAttribute("aria-valuetext", "Complete");
    rerender(<CircularProgress aria-label="Upload" value={3} status="error" />);
    expect(ring().querySelector(".lucide-x")).toBeInTheDocument();
  });

  it("says once how it ended, and nothing about a page that begins that way", () => {
    vi.useFakeTimers();
    const { rerender } = render(tree());
    const status = screen.getByRole("status");
    expect(ring()).not.toContainElement(status);
    const wait = () => act(() => vi.advanceTimersByTime(1000));
    rerender(tree({ status: "complete", completeLabel: "Report uploaded" }));
    wait();
    expect(status).toHaveTextContent("Report uploaded");
    act(() => vi.advanceTimersByTime(10_000));
    rerender(tree({ status: "complete", completeLabel: "Report uploaded", className: "m-1" }));
    wait();
    expect(status).toBeEmptyDOMElement();
    rerender(tree({ key: "new", status: "error" } as Partial<CircularProgressProps>));
    wait();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    vi.useRealTimers();
  });

  it("warns about a missing name, and about a middle that has no room", () => {
    render(<CircularProgress value={1} />);
    expect(warnings).toHaveBeenLastCalledWith(expect.stringContaining("aria-label"));
    render(
      <CircularProgress size="xs" value={1} aria-label="Upload">
        <CircularProgressValue />
      </CircularProgress>,
    );
    expect(warnings).toHaveBeenLastCalledWith(expect.stringContaining("no room"));
    expect(warnings).toHaveBeenCalledTimes(2);
  });

  it("puts anything in the middle, and passes on its props", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <CircularProgress ref={ref} aria-label="Steps" value={1} className="w-20" id="steps">
        1/4
      </CircularProgress>,
    );
    expect(ref.current).toBe(screen.getByRole("progressbar"));
    expect(ref.current).toHaveAttribute("id", "steps");
    expect(ref.current).toHaveClass("w-20");
    expect(ref.current).not.toHaveClass("w-10");
    expect(screen.getByText("1/4").tagName).toBe("SPAN");
  });

  it("keeps a text with figures in it together, or its pieces would cover each other", () => {
    const [done, total] = [3, 12];
    render(
      <CircularProgress aria-label="Steps" value={25}>
        {done}/{total}
        <i>files</i>
      </CircularProgress>,
    );
    expect(screen.getByText("3/12").tagName).toBe("SPAN");
    expect(screen.getByText("files").parentElement).toBe(screen.getByRole("progressbar"));
  });

  it("renders on a server", () => {
    expect(renderToString(tree({ locale: undefined }))).toContain("40%");
  });
});

import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { TransferProgressIcon, type TransferProgressIconProps } from "./transfer-progress-icon.js";

const states = ["idle", "waiting", "running", "paused", "done", "failed"] as const;
const part = (name: string) =>
  document.querySelector(`[data-slot=transfer-progress-icon${name}]`) as SVGElement;
const shows = (name: string) => part(name) !== null && !part(name).classList.contains("opacity-0");
const drawn = () => part("-arc").style.strokeDasharray;
const paused = "[animation-play-state:paused]";
const turns = () =>
  part("-turn").classList.contains("animate-spin") && !part("-turn").classList.contains(paused);

/** The drawings that show. */
const shown = () =>
  ["holder", "track", "arc", "again", "arrow", "square", "percent", "tick"].filter((name) =>
    shows(`-${name}`),
  );

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("TransferProgressIcon", () => {
  it("draws each state on the server", () => {
    const drawings = {
      idle: ["holder", "arrow"],
      waiting: ["track", "arrow"],
      running: ["track", "arc", "square"],
      paused: ["track", "arc", "square"],
      done: ["arc", "tick"],
      failed: ["arc", "again"],
    };
    for (const state of states) {
      document.body.innerHTML = renderToString(<TransferProgressIcon state={state} value={0.4} />);
      expect(shown(), state).toEqual(drawings[state]);
      expect(part("")).toHaveAttribute("data-state", state);
      // The square is two bars while it is paused.
      expect(part("-slot").classList.contains("[stroke-width:2.5px]")).toBe(state === "paused");
    }
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<TransferProgressIcon />);
    const before = Array.from(part("").querySelectorAll("*"));
    for (const state of states) {
      rerender(<TransferProgressIcon state={state} value={0.4} />);
      expect(Array.from(part("").querySelectorAll("*"))).toEqual(before);
    }
  });

  it("fills, and doesn't run back for a lower value until the state changes", () => {
    const { rerender } = render(<TransferProgressIcon state="running" value={0.4} />);
    const at = (
      value: number | undefined,
      state: TransferProgressIconProps["state"] = "running",
    ) => {
      rerender(<TransferProgressIcon state={state} value={value} />);
      return drawn();
    };
    expect(drawn()).toBe("40px 100px");
    expect(at(0.6)).toBe("60px 100px");
    expect(at(0.2)).toBe("60px 100px");
    // Nor by way of an unknown one, for which a quarter turns.
    expect(at(undefined)).toBe("");
    expect(turns()).toBe(true);
    expect(at(0.3)).toBe("60px 100px");
    expect(at(0.3, "paused")).toBe("30px 100px");
    expect(at(undefined, "waiting")).toBe("");
    expect(at(0.1)).toBe("10px 100px");
  });

  it("keeps a gap at 1 while it still runs, and closes when it is done", () => {
    const { rerender } = render(<TransferProgressIcon state="running" value={1} />);
    expect(Number.parseFloat(drawn())).toBeLessThan(95);
    expect(Number.parseFloat(drawn())).toBeGreaterThan(90);
    rerender(<TransferProgressIcon state="done" value={1} />);
    expect(drawn()).toBe("");
    expect(part("-arc")).toHaveClass("[stroke-dasharray:100px_100px]");
  });

  it("takes a value that is no number as unknown", () => {
    const { rerender } = render(<TransferProgressIcon state="running" />);
    for (const value of [undefined, Number.NaN, Number.POSITIVE_INFINITY, null as never]) {
      rerender(<TransferProgressIcon state="running" value={value} />);
      expect(turns(), String(value)).toBe(true);
      expect(drawn()).toBe("");
      expect(shows("-arc")).toBe(true);
    }
  });

  it("shows no dot at 0, and cuts off what is outside", () => {
    const { rerender } = render(<TransferProgressIcon state="running" value={0} />);
    expect(shows("-arc")).toBe(false);
    rerender(<TransferProgressIcon state="running" value={-2} />);
    expect(shows("-arc")).toBe(false);
    rerender(<TransferProgressIcon state="running" value={9} />);
    expect(drawn()).toBe("93px 100px");
  });

  it("holds a turning quarter where it is when it is paused or done", () => {
    const { rerender } = render(<TransferProgressIcon state="running" />);
    for (const state of ["paused", "done"] as const) {
      rerender(<TransferProgressIcon state={state} />);
      expect(part("-turn")).toHaveClass("animate-spin", paused);
    }
    // Many servers name the size only when all of it is there.
    rerender(<TransferProgressIcon state="done" value={1} />);
    expect(part("-turn")).toHaveClass("animate-spin", paused);
    // The gap of a failed one belongs at the foot.
    rerender(<TransferProgressIcon state="failed" />);
    expect(part("-turn")).not.toHaveClass("animate-spin");
  });

  it("shows the arrow or the percentage in the ring", () => {
    const { rerender } = render(
      <TransferProgressIcon state="running" inside="arrow" value={0.4} />,
    );
    expect(shown()).toEqual(["track", "arc", "arrow"]);
    const percent = (size: TransferProgressIconProps["size"], value?: number) => {
      rerender(<TransferProgressIcon state="running" inside="percent" size={size} value={value} />);
      expect(shows("-square")).toBe(part("-percent") === null);
      return part("-percent")?.textContent;
    };
    expect(percent(40, 0.4)).toBe("40");
    expect(percent(32, 0.579)).toBe("57");
    expect(percent(32, 1)).toBe("99");
    // No room for figures, or none to show.
    expect(percent("lg", 0.7)).toBeUndefined();
    expect(percent(undefined, 0.7)).toBeUndefined();
    expect(percent(40)).toBeUndefined();
  });

  it("has the colours of its state, or the text's when told so", () => {
    const { rerender } = render(<TransferProgressIcon state="failed" />);
    expect(part("")).toHaveClass("text-destructive", "forced-colors:text-inherit");
    rerender(<TransferProgressIcon state="failed" colored={false} />);
    expect(part("")).not.toHaveClass("text-destructive");
    rerender(<TransferProgressIcon state="failed" className="text-info" />);
    expect(part("")).toHaveClass("text-info");
    expect(part("")).not.toHaveClass("text-destructive");
  });

  it("draws a state it doesn't know as one that hasn't begun", () => {
    for (const state of ["queued", "toString", null]) {
      const { unmount } = render(
        <TransferProgressIcon state={state as unknown as TransferProgressIconProps["state"]} />,
      );
      expect(part("")).toHaveAttribute("data-state", "idle");
      expect(shown()).toEqual(["holder", "arrow"]);
      unmount();
    }
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<TransferProgressIcon ref={ref} id="file" />);
    expect(ref.current).toBe(part(""));
    expect(part("")).toHaveAttribute("id", "file");
    expect(part("")).toHaveAttribute("aria-hidden", "true");
    expect(part("")).not.toHaveAttribute("data-off");
    rerender(<TransferProgressIcon label="Failed" state="failed" />);
    expect(part("")).toHaveAccessibleName("Failed");
  });
});

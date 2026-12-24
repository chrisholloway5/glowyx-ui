import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { TaskStatusIcon, type TaskStatusIconProps } from "./task-status-icon.js";

const states = ["idle", "pending", "success", "warning", "error", "cancelled"] as const;
const slot = (name: string) => `[data-slot=task-status-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const arc = () => document.querySelector(slot("-arc")) as SVGCircleElement;
const turn = () => document.querySelector(slot("-turn")) as SVGGElement;
const paused = "[animation-play-state:paused]";

/** The lines that show, of all four marks. */
const shown = () =>
  Array.from(icon().querySelectorAll(slot("-mark")))
    .filter((mark) => !mark.classList.contains("opacity-0"))
    .map((mark) => mark.getAttribute("d"));

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("TaskStatusIcon", () => {
  it("has a drawing of its own for each state", () => {
    const drawings = new Map<string, string>();
    const { rerender } = render(<TaskStatusIcon />);
    expect(icon()).toHaveAttribute("data-state", "idle");
    for (const state of states) {
      rerender(<TaskStatusIcon state={state} colored={false} />);
      expect(icon()).toHaveAttribute("data-state", state);
      drawings.set(`${shown()} ${turn().classList.contains(paused)}`, state);
    }
    expect([...drawings.values()]).toEqual([...states]);
  });

  it("draws a task that has ended as such on the server, with nothing that plays", () => {
    for (const look of ["line", "solid"] as const) {
      const html = renderToString(<TaskStatusIcon state="success" look={look} />);
      document.body.innerHTML = html;
      expect(shown()).toHaveLength(1);
      expect(arc()).toHaveClass("[stroke-dasharray:100px_100px]");
      expect(turn()).toHaveClass(paused);
      expect(icon().querySelector(slot("-disc")) !== null).toBe(look === "solid");
    }
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<TaskStatusIcon state="pending" />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const state of states) {
      rerender(<TaskStatusIcon state={state} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("turns while pending and holds the ring where it is afterwards", () => {
    const { rerender } = render(<TaskStatusIcon state="pending" />);
    expect(turn()).toHaveClass("animate-spin", "motion-reduce:animate-none");
    expect(turn()).not.toHaveClass(paused);
    rerender(<TaskStatusIcon state="success" />);
    expect(turn()).toHaveClass("animate-spin", paused);
  });

  it("fills to a known value instead of turning", () => {
    const { rerender } = render(<TaskStatusIcon state="pending" value={0.4} />);
    expect(turn()).not.toHaveClass("animate-spin");
    expect(arc().style.strokeDasharray).toBe("40px 100px");
    rerender(<TaskStatusIcon state="pending" value={7} />);
    expect(arc().style.strokeDasharray).toBe("100px 100px");
    // Nothing at all, not the round ends of a line without length.
    rerender(<TaskStatusIcon state="pending" value={-1} />);
    expect(arc()).toHaveClass("opacity-0");
    // Only a pending task has a value.
    rerender(<TaskStatusIcon state="error" value={0.4} />);
    expect(arc().style.strokeDasharray).toBe("");
    expect(arc()).toHaveClass("[stroke-dasharray:100px_100px]");
  });

  it("takes a value that is no number as unknown", () => {
    const { rerender } = render(<TaskStatusIcon state="pending" value={Number.NaN} />);
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, undefined, null as never]) {
      rerender(<TaskStatusIcon state="pending" value={value} />);
      expect(turn(), String(value)).toHaveClass("animate-spin");
      expect(arc().style.strokeDasharray).toBe("");
    }
  });

  it("draws a waiting task as a ring, a dashed ring or nothing", () => {
    const { rerender } = render(<TaskStatusIcon />);
    expect(arc()).toHaveClass("[stroke-dasharray:100px_100px]");
    rerender(<TaskStatusIcon idle="dashed" />);
    expect(arc()).toHaveClass("[stroke-dasharray:6px_6.5px]");
    rerender(<TaskStatusIcon idle="none" />);
    expect(arc()).toHaveClass("opacity-0");
    rerender(<TaskStatusIcon idle="none" state="pending" />);
    expect(arc()).not.toHaveClass("opacity-0");
  });

  it("has the status colours, or the text's when told so", () => {
    const { rerender } = render(<TaskStatusIcon state="success" />);
    expect(icon()).toHaveClass("text-(--glowyx-tone)", "[--glowyx-tone:--theme(--color-success)]");
    rerender(<TaskStatusIcon state="success" className="text-info" />);
    expect(icon()).toHaveClass("text-info");
    expect(icon()).not.toHaveClass("text-(--glowyx-tone)");
    rerender(<TaskStatusIcon state="success" colored={false} />);
    expect(icon().getAttribute("class")).not.toContain("--glowyx-tone");
  });

  it("cuts the mark out of a solid one, each by a mask of its own", () => {
    render(
      <>
        <TaskStatusIcon state="success" look="solid" />
        <TaskStatusIcon state="error" look="solid" />
      </>,
    );
    const masks = Array.from(document.querySelectorAll("mask"), ({ id }) => id);
    expect(new Set(masks).size).toBe(2);
    const users = Array.from(document.querySelectorAll("g[mask]"), (g) => g.getAttribute("mask"));
    expect(users).toEqual(masks.map((id) => `url(#${id})`));
  });

  it("draws a state it doesn't know as waiting", () => {
    for (const state of ["queued", "toString", null]) {
      const { unmount } = render(
        <TaskStatusIcon state={state as unknown as TaskStatusIconProps["state"]} />,
      );
      expect(icon()).toHaveAttribute("data-state", "idle");
      expect(shown()).toEqual([]);
      unmount();
    }
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<TaskStatusIcon ref={ref} id="step" size="lg" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).toHaveAttribute("id", "step");
    expect(icon()).toHaveAttribute("width", "1.5rem");
    rerender(<TaskStatusIcon label="Failed" state="error" />);
    expect(icon()).toHaveAccessibleName("Failed");
    for (const name of ["data-on", "data-off"]) expect(icon()).not.toHaveAttribute(name);
  });
});

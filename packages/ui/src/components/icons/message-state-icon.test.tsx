import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { MessageStateIcon } from "./message-state-icon.js";

const states = ["sending", "sent", "delivered", "read", "failed"] as const;
const slot = (name: string) => `[data-slot=message-state-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const hidden = (element: Element) => element.classList.contains("opacity-0");

/** The parts that show, but for the ticks where they are only cut out. */
const shown = () =>
  ["ring", "hands", "alert", "tick", "pill"].flatMap((name) =>
    Array.from(icon().querySelectorAll(slot(`-${name}`)))
      .filter((part) => !part.closest("mask") && !part.closest(".opacity-0"))
      .map(() => name),
  );

const drawings = {
  sending: ["ring", "hands"],
  sent: ["tick"],
  delivered: ["tick", "tick"],
  // Its ticks are holes.
  read: ["pill"],
  failed: ["ring", "alert", "alert"],
};

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("MessageStateIcon", () => {
  it("has a drawing of its own for each state", () => {
    const { rerender } = render(<MessageStateIcon />);
    expect(icon()).toHaveAttribute("data-state", "sending");
    for (const state of states) {
      rerender(<MessageStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", state);
      expect(shown(), state).toEqual(drawings[state]);
    }
  });

  it("draws every state on the server as it is, with nothing that plays", () => {
    for (const state of states) {
      document.body.innerHTML = renderToString(<MessageStateIcon state={state} />);
      expect(shown(), state).toEqual(drawings[state]);
      expect(icon().outerHTML).not.toMatch(/animat/);
    }
  });

  it("cuts both ticks out of the pill of a message that was read, each icon by a mask of its own", () => {
    render(
      <>
        <MessageStateIcon state="read" />
        <MessageStateIcon state="read" />
      </>,
    );
    const pills = Array.from(document.querySelectorAll(slot("-pill")));
    const masks = pills.map((pill) => pill.getAttribute("mask")?.slice(5, -1));
    expect(new Set(masks).size).toBe(2);
    for (const id of masks) {
      const holes = document.getElementById(String(id))?.querySelectorAll(slot("-tick")) ?? [];
      expect(Array.from(holes).map(hidden)).toEqual([false, false]);
    }
  });

  it("moves only what comes: whatever belongs to a later state goes at once", () => {
    const { rerender } = render(<MessageStateIcon state="read" />);
    for (const state of ["delivered", "sent", "sending"] as const) {
      rerender(<MessageStateIcon state={state} />);
      const later = Array.from(icon().querySelectorAll(`${slot("-tick")}, ${slot("-pill")}`));
      for (const part of later.filter(hidden)) {
        expect(part.getAttribute("class"), state).not.toMatch(/duration|transition/);
      }
    }
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<MessageStateIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const state of states) {
      rerender(<MessageStateIcon state={state} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("takes a state it doesn't know as sending", () => {
    for (const state of ["queued", "toString", null] as never[]) {
      render(<MessageStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", "sending");
      document.body.innerHTML = "";
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<MessageStateIcon state="read" />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<MessageStateIcon state="read" label="Read" />);
    expect(icon()).toHaveAttribute("aria-label", "Read");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<MessageStateIcon ref={ref} size="sm" weight="bold" className="text-info" id="state" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "state");
    expect(icon()).toHaveClass("text-info");
    expect(icon()).not.toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
  });
});

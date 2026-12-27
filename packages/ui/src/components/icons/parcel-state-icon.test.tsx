import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ParcelStateIcon } from "./parcel-state-icon.js";

const states = [
  "waiting",
  "packed",
  "moving",
  "at-door",
  "delivered",
  "returned",
  "problem",
] as const;
const slot = (name: string) => `[data-slot=parcel-state-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const shows = (element: Element) => !element.classList.contains("opacity-0");

/** What shows besides the box, but for the tick where it is only cut out of it. */
const marks = () =>
  Array.from(icon().querySelectorAll(slot("-mark")))
    .filter((mark) => shows(mark) && !mark.closest("mask"))
    .map((mark) => mark.getAttribute("d") ?? "dot");

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("ParcelStateIcon", () => {
  it("adds to the box what each state needs", () => {
    const { rerender } = render(<ParcelStateIcon />);
    expect(icon()).toHaveAttribute("data-state", "waiting");
    const counts = states.map((state) => {
      rerender(<ParcelStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", state);
      return marks().length;
    });
    expect(counts).toEqual([0, 0, 2, 1, 1, 2, 1]);
  });

  it("opens the lid only for a parcel that isn't packed, and then has no tape", () => {
    const { rerender } = render(<ParcelStateIcon state="waiting" />);
    const lids = Array.from(icon().querySelectorAll(slot("-lid")));
    const tape = icon().querySelector(slot("-tape")) as Element;
    for (const state of states) {
      rerender(<ParcelStateIcon state={state} />);
      expect(lids.map(shows), state).toEqual(Array(2).fill(state === "waiting"));
      expect(shows(tape), state).toBe(state !== "waiting");
    }
  });

  it("draws every state on the server as it is, with nothing that plays", () => {
    const { rerender } = render(<ParcelStateIcon />);
    const wanted = states.map((state) => {
      rerender(<ParcelStateIcon state={state} />);
      return [icon().getAttribute("data-state"), marks()];
    });
    states.forEach((state, index) => {
      document.body.innerHTML = renderToString(<ParcelStateIcon state={state} />);
      expect([icon().getAttribute("data-state"), marks()]).toEqual(wanted[index]);
      expect(icon().outerHTML).not.toMatch(/animat/);
    });
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<ParcelStateIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const state of states) {
      rerender(<ParcelStateIcon state={state} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("turns round what has a direction in right-to-left text, but not the tick", () => {
    render(<ParcelStateIcon state="delivered" />);
    const turned = (part: string) => icon().querySelector(part)?.closest(".rtl\\:-scale-x-100");
    expect(turned(slot("-box"))).not.toBeNull();
    const [tick] = Array.from(icon().querySelectorAll(slot("-mark")))
      .filter(shows)
      .slice(-1);
    expect(tick?.closest(".rtl\\:-scale-x-100")).toBeNull();
  });

  it("takes a state it doesn't know as waiting", () => {
    for (const state of ["lost", "toString", null] as never[]) {
      render(<ParcelStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", "waiting");
      document.body.innerHTML = "";
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<ParcelStateIcon state="moving" />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<ParcelStateIcon state="moving" label="On its way" />);
    expect(icon()).toHaveAttribute("aria-label", "On its way");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<ParcelStateIcon ref={ref} size={32} weight="bold" className="text-info" id="parcel" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "parcel");
    expect(icon()).toHaveClass("text-info");
    // It is neither on nor off.
    expect(icon()).not.toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
  });
});

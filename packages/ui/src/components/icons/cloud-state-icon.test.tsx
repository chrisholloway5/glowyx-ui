import { act, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CloudStateIcon } from "./cloud-state-icon.js";

const states = ["saved", "saving", "offline", "conflict", "error"] as const;
const slot = (name: string) => `[data-slot=cloud-state-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const state = () => icon().getAttribute("data-state");
const paused = "[animation-play-state:paused]";

/** The marks that show in the cloud or over it. */
const shown = () =>
  ["arc", "tick", "cross", "alert"].filter((name) =>
    icon().querySelector(`${slot(`-${name}`)}:not(.opacity-0)`),
  );
const struck = () =>
  icon().querySelector(slot("-slash"))?.classList.contains("[stroke-dashoffset:0px]") === true;
const parted = () =>
  icon().querySelector(slot("-cloud"))?.getAttribute("class")?.includes("6.8px") === true;

const drawings = {
  saved: [["tick"], false, false],
  saving: [["arc"], false, false],
  offline: [[], true, false],
  conflict: [["alert"], false, true],
  error: [["cross"], false, false],
};
const drawing = () => [shown(), struck(), parted()];

beforeEach(() => {
  vi.useFakeTimers();
});

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("CloudStateIcon", () => {
  it("has a drawing of its own for each state", () => {
    const { rerender } = render(<CloudStateIcon />);
    expect(state()).toBe("saved");
    for (const name of [...states].reverse()) {
      rerender(<CloudStateIcon state={name} />);
      act(() => vi.advanceTimersByTime(600));
      expect(state()).toBe(name);
      expect(drawing(), name).toEqual(drawings[name]);
    }
  });

  it("draws every state on the server as it is", () => {
    for (const name of states) {
      document.body.innerHTML = renderToString(<CloudStateIcon state={name} />);
      expect(state()).toBe(name);
      expect(drawing(), name).toEqual(drawings[name]);
      const turns = !icon().querySelector(slot("-turn"))?.classList.contains(paused);
      expect(turns, name).toBe(name === "saving");
    }
  });

  it("shows for at least 600 ms that it saves", () => {
    const { rerender } = render(<CloudStateIcon state="saved" />);
    rerender(<CloudStateIcon state="saving" />);
    act(() => vi.advanceTimersByTime(80));
    rerender(<CloudStateIcon state="saved" />);
    act(() => vi.advanceTimersByTime(500));
    expect(state()).toBe("saving");
    act(() => vi.advanceTimersByTime(20));
    expect(state()).toBe("saved");
  });

  it("goes on at once after a longer save", () => {
    const { rerender } = render(<CloudStateIcon state="saving" />);
    act(() => vi.advanceTimersByTime(5000));
    expect(state()).toBe("saving");
    rerender(<CloudStateIcon state="saved" />);
    act(() => vi.advanceTimersByTime(0));
    expect(state()).toBe("saved");
  });

  it("holds back nothing that went wrong", () => {
    for (const name of ["offline", "conflict", "error"] as const) {
      const { rerender, unmount } = render(<CloudStateIcon state="saving" />);
      rerender(<CloudStateIcon state={name} />);
      expect(state()).toBe(name);
      unmount();
    }
  });

  it("hides only what is saved when it is quiet, and keeps its room", () => {
    const { rerender } = render(<CloudStateIcon quiet state="saved" />);
    // The page opens with it: nobody has to be told.
    expect(icon()).toHaveClass("opacity-0");
    for (const name of ["saving", "offline", "conflict", "error"] as const) {
      rerender(<CloudStateIcon quiet state={name} />);
      expect(icon(), name).not.toHaveClass("opacity-0");
    }
    rerender(<CloudStateIcon quiet state="saved" label="Saved" />);
    act(() => vi.advanceTimersByTime(600));
    expect(icon()).toHaveClass("opacity-0", "[transition:opacity_300ms_2s]");
    expect(icon()).toHaveAttribute("aria-label", "Saved");
    rerender(<CloudStateIcon state="saved" />);
    expect(icon()).not.toHaveClass("opacity-0");
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<CloudStateIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const name of states) {
      rerender(<CloudStateIcon state={name} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("takes a state it doesn't know as saved", () => {
    for (const name of ["synced", "toString", null] as never[]) {
      render(<CloudStateIcon state={name} />);
      expect(state()).toBe("saved");
      document.body.innerHTML = "";
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<CloudStateIcon state="offline" />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<CloudStateIcon state="offline" label="No connection" />);
    expect(icon()).toHaveAttribute("aria-label", "No connection");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<CloudStateIcon ref={ref} size={32} weight="bold" className="text-info" id="cloud" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "cloud");
    expect(icon()).toHaveClass("text-info");
    expect(icon()).not.toHaveAttribute("quiet");
    expect(icon()).not.toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
  });
});

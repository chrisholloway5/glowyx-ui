import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { SendStopIcon, type SendStopIconProps } from "./send-stop-icon.js";

const part = (name: string) =>
  document.querySelector(`[data-slot=send-stop-icon-${name}]`) as SVGElement;
const icon = () => document.querySelector("[data-slot=send-stop-icon]") as SVGSVGElement;
const paused = "[animation-play-state:paused]";

/** The drawings that show. */
const shown = () =>
  ["arrow", "voice", "square", "arc"].filter((name) => !part(name).classList.contains("opacity-0"));

const drawings = {
  send: ["arrow"],
  voice: ["voice"],
  waiting: ["arc"],
  stop: ["square", "arc"],
} as const;
const states = Object.keys(drawings) as (keyof typeof drawings)[];

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("SendStopIcon", () => {
  it("draws each state on the server", () => {
    for (const state of states) {
      document.body.innerHTML = renderToString(<SendStopIcon state={state} />);
      expect(shown(), state).toEqual(drawings[state]);
      expect(icon()).toHaveAttribute("data-state", state);
    }
  });

  it("ends in the last of quick changes, on the elements it had", () => {
    const { rerender } = render(<SendStopIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const state of ["send", "waiting", "stop"] as const) {
      rerender(<SendStopIcon state={state} />);
    }
    expect(shown()).toEqual(drawings.stop);
    expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
  });

  it("goes on turning from waiting to stop and is held otherwise", () => {
    const { rerender } = render(<SendStopIcon state="waiting" />);
    for (const state of states) {
      rerender(<SendStopIcon state={state} />);
      expect(part("arc")).toHaveClass("animate-spin", "motion-reduce:animate-none");
      expect(part("arc").classList.contains(paused), state).toBe(
        state === "send" || state === "voice",
      );
    }
  });

  it("has a square without its ring", () => {
    render(<SendStopIcon state="stop" showRing={false} />);
    expect(shown()).toEqual(["square"]);
    expect(part("arc")).toHaveClass(paused);
  });

  it("points forward along the text", () => {
    const { rerender } = render(<SendStopIcon />);
    expect(part("direction")).not.toHaveAttribute("class");
    rerender(<SendStopIcon arrow="forward" />);
    expect(part("direction")).toHaveClass("rotate-90", "rtl:-rotate-90");
  });

  it("draws the arrow for a state it doesn't know", () => {
    render(<SendStopIcon state={"listening" as unknown as SendStopIconProps["state"]} />);
    expect(shown()).toEqual(["arrow"]);
    expect(icon()).toHaveAttribute("data-state", "send");
  });

  it("guesses nothing from the button around it", () => {
    render(
      <button type="button" aria-pressed="true" aria-label="Send">
        <SendStopIcon />
      </button>,
    );
    expect(shown()).toEqual(["arrow"]);
    expect(icon().getAttribute("class")).not.toContain("aria-pressed");
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<SendStopIcon ref={ref} id="send" className="size-6" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "send");
    expect(icon()).toHaveClass("size-6");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<SendStopIcon label="Send" />);
    expect(icon()).toHaveAccessibleName("Send");
  });
});

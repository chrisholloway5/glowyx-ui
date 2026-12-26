import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { encodeRemembered } from "../../lib/remembered.js";
import { MotionScope, PauseMotionButton } from "./pause-motion.js";

const Probe = ({ name = "probe" }: { name?: string }) => (
  <p data-testid={name}>{String(useMotionScope()?.paused)}</p>
);

/** The system's wish for less motion, which a test can change. */
function motionSetting(reduced: boolean) {
  const listeners = new Set<() => void>();
  const list = {
    matches: reduced,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal("matchMedia", () => list);
  return (next: boolean) => {
    list.matches = next;
    for (const listener of listeners) listener();
  };
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("PauseMotionButton", () => {
  it("stops the scope, lets it go on, and says what it does next", () => {
    const onPausedChange = vi.fn();
    render(
      <MotionScope onPausedChange={onPausedChange}>
        <PauseMotionButton />
        <Probe />
      </MotionScope>,
    );
    const button = screen.getByRole("button", { name: "Pause motion" });
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
    fireEvent.click(button);
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    expect(button).toHaveAccessibleName("Resume motion");
    expect(button).not.toHaveAttribute("aria-pressed");
    fireEvent.click(button);
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
    expect(onPausedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("has a name of its own as an icon, and other words when asked", () => {
    render(
      <MotionScope defaultPaused>
        <PauseMotionButton iconOnly resumeLabel="Weiter" />
      </MotionScope>,
    );
    expect(screen.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
  });

  it("runs the caller's onClick first, which can keep it from acting", () => {
    render(
      <MotionScope>
        <PauseMotionButton onClick={(event) => event.preventDefault()} />
        <Probe />
      </MotionScope>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });

  it("passes on its ref, class and attributes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <MotionScope>
        <PauseMotionButton ref={ref} className="ms-2" id="stop" />
      </MotionScope>,
    );
    expect(ref.current).toBe(screen.getByRole("button"));
    expect(ref.current).toHaveClass("ms-2");
    expect(ref.current).toHaveAttribute("id", "stop");
    expect(ref.current).toHaveAttribute("data-slot", "pause-motion-button");
  });

  it("isn't there with reduced motion, and comes when the setting goes", () => {
    const set = motionSetting(true);
    render(
      <MotionScope>
        <PauseMotionButton />
      </MotionScope>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    act(() => set(false));
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("draws nothing outside a scope, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<PauseMotionButton />);
    render(<PauseMotionButton />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("no MotionScope");
    warn.mockRestore();
  });
});

describe("MotionScope", () => {
  it("leaves the answer to its owner when it is given one", () => {
    const onPausedChange = vi.fn();
    render(
      <MotionScope paused={false} onPausedChange={onPausedChange}>
        <PauseMotionButton />
        <Probe />
      </MotionScope>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onPausedChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });

  it("stops the scopes inside it, and an inner button lets both go on", () => {
    render(
      <MotionScope>
        <PauseMotionButton pauseLabel="Stop all" resumeLabel="All go on" />
        <Probe name="outer" />
        <MotionScope>
          <PauseMotionButton pauseLabel="Stop this" resumeLabel="This goes on" />
          <Probe name="inner" />
        </MotionScope>
      </MotionScope>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Stop this" }));
    expect(screen.getByTestId("outer")).toHaveTextContent("false");
    expect(screen.getByTestId("inner")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "This goes on" }));

    fireEvent.click(screen.getByRole("button", { name: "Stop all" }));
    expect(screen.getByTestId("inner")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "This goes on" }));
    expect(screen.getByTestId("outer")).toHaveTextContent("false");
    expect(screen.getByTestId("inner")).toHaveTextContent("false");
  });

  it("knows a remembered pause as soon as React has started", async () => {
    localStorage.setItem("motion", encodeRemembered(true, undefined));
    const page = (
      <MotionScope storageKey="motion">
        <PauseMotionButton />
        <Probe />
      </MotionScope>
    );
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(page);
    // The server can't know it.
    expect(box).toHaveTextContent("false");
    const root = await act(async () => hydrateRoot(box, page));
    expect(box.querySelector("p")).toHaveTextContent("true");
    act(() => root.unmount());
    box.remove();
  });

  it("works for this visit where the browser stores nothing", () => {
    const denied = () => {
      throw new DOMException("denied", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(denied);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied);
    render(
      <MotionScope storageKey="motion-denied">
        <PauseMotionButton />
        <Probe />
      </MotionScope>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
    vi.restoreAllMocks();
  });
});

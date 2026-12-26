import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useGoneOn, useReturnPath, useStepFocus, useWaitUntil } from "./auth-steps.js";

afterEach(() => {
  history.replaceState(null, "", "/");
  vi.useRealTimers();
});

const at = (address: string) => history.replaceState(null, "", address);

const Link = ({ next }: { next?: string }) => (
  <a href={useReturnPath({ next }).carry("/sign-up")}>Up</a>
);

const Steps = () => {
  const [step, setStep] = useState("ask");
  const title = useStepFocus<HTMLHeadingElement>(step);
  return (
    <>
      <h1 ref={title} tabIndex={-1}>
        {step}
      </h1>
      <button type="button" onClick={() => setStep("sent")}>
        Go on
      </button>
    </>
  );
};

const Page = ({ pending, drop }: { pending: boolean; drop: () => void }) => {
  useGoneOn(pending, drop);
  return (
    <>
      <a href="/forgot">
        <span>Forgot</span>
      </a>
      <a href="#more">More</a>
      <a href="/terms" target="_blank" rel="noreferrer">
        Terms
      </a>
      <button type="button">Show</button>
    </>
  );
};

describe("useReturnPath", () => {
  it("leads to the page in the address, and hands it on to the next step", () => {
    at("/sign-in?next=%2Forders%3Fpage%3D2");
    const { result } = renderHook(() => useReturnPath());
    expect(result.current.path).toBe("/orders?page=2");
    expect(result.current.carry("/sign-up")).toBe("/sign-up?next=%2Forders%3Fpage%3D2");
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "https://evil.example/",
    "javascript:alert(1)",
    "/%2F/evil.example",
    "/.//evil.example",
    "/sign-in",
    "",
  ])("goes home and hands nothing on for %j", (next) => {
    at(`/sign-in?next=${encodeURIComponent(next)}`);
    const { result } = renderHook(() => useReturnPath({ home: "/plans" }));
    expect(result.current.path).toBe("/plans");
    expect(result.current.carry("/sign-up")).toBe("/sign-up");
  });

  it("takes what the page knows before what the address says, and holds it to the same", () => {
    at("/sign-in?next=%2Forders");
    expect(renderHook(() => useReturnPath({ next: "/plans/7" })).result.current.path).toBe(
      "/plans/7",
    );
    expect(renderHook(() => useReturnPath({ next: "//evil.example" })).result.current.path).toBe(
      "/",
    );
  });

  it("knows on a server only what it is told", () => {
    at("/sign-in?next=%2Forders");
    expect(renderToString(<Link />)).toContain('href="/sign-up"');
    expect(renderToString(<Link next="/a" />)).toContain('href="/sign-up?next=%2Fa"');
  });
});

describe("useWaitUntil", () => {
  it("names the next whole minute, and is over when the moment has come", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T10:30:10") });
    const until = Date.now() + 40_000;
    const { result } = renderHook(() => useWaitUntil(until, "en-US"));
    expect(result.current.waiting).toBe(true);
    expect(result.current.time).toMatch(/^10:31\sAM$/);
    await act(() => vi.advanceTimersByTimeAsync(40_000));
    expect(result.current.waiting).toBe(false);
  });

  it("waits for nothing without a moment", () => {
    expect(renderHook(() => useWaitUntil(null)).result.current).toEqual({
      waiting: false,
      time: "",
    });
  });
});

describe("useStepFocus", () => {
  it("moves the focus to the title of the next step, and not as the page loads", () => {
    render(<Steps />);
    expect(document.body).toHaveFocus();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("heading")).toHaveFocus();
  });
});

describe("useGoneOn", () => {
  const press = (name: string, how?: MouseEventInit) => {
    const link = screen.getByRole("link", { name });
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent.click(link, how);
  };

  it("drops what is under way for a link that leads on, and for no other press", () => {
    const drop = vi.fn();
    const { rerender } = render(<Page pending={false} drop={drop} />);
    press("Forgot");
    rerender(<Page pending drop={drop} />);
    press("More");
    press("Terms");
    press("Forgot", { ctrlKey: true });
    fireEvent.click(screen.getByRole("button"));
    expect(drop).not.toHaveBeenCalled();
    screen.getByText("Forgot").addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(screen.getByText("Forgot"));
    expect(drop).toHaveBeenCalledTimes(1);
  });
});

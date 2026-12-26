import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  secondsToWait,
  useGoneOn,
  useReturnPath,
  useReturns,
  useStepFocus,
  useWaitUntil,
} from "./auth-steps.js";

afterEach(() => {
  history.replaceState(null, "", "/");
  vi.useRealTimers();
  vi.unstubAllEnvs();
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

function Wait({ until }: { until: number }) {
  return <p>{useWaitUntil(until, "en-US").time}</p>;
}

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

  it("names the day as well where the time alone could be today's", () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T18:35:10") });
    const time = (hours: number) =>
      renderHook(() => useWaitUntil(Date.now() + hours * 3_600_000, "en-US")).result.current.time;
    expect(time(2)).toMatch(/^8:36\sPM$/);
    expect(time(24)).toMatch(/^Friday\D+6:36\sPM$/);
    expect(time(24 * 9)).toMatch(/^June 27\D+6:36\sPM$/);
  });

  it("begins in UTC on a server and in the browser, and then names the time of the reader's place", async () => {
    vi.stubEnv("TZ", "Pacific/Auckland");
    const until = Date.parse("2026-06-18T10:30:40Z");
    vi.useFakeTimers({ now: until - 30_000 });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Wait until={until} />);
    expect(container.textContent).toMatch(/^10:31\sAM$/);
    render(<Wait until={until} />, { container, hydrate: true });
    expect(container.textContent).toMatch(/^10:31\sPM$/);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("waits for nothing without a moment", () => {
    expect(renderHook(() => useWaitUntil(null)).result.current).toEqual({
      waiting: false,
      time: "",
    });
  });
});

describe("secondsToWait", () => {
  it("takes the server's number, and a minute where it says that it was too often and no more", () => {
    expect(secondsToWait(240)).toBe(240);
    for (const nothing of [0, Number.NaN, -3, Number.POSITIVE_INFINITY]) {
      expect(secondsToWait(nothing)).toBe(60);
    }
    expect(secondsToWait(undefined)).toBeUndefined();
  });
});

describe("useReturns", () => {
  it("counts how often the page came back from the browser's memory, and no other load", () => {
    const { result } = renderHook(() => useReturns());
    const show = (persisted: boolean) =>
      act(() => {
        window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
      });
    show(false);
    expect(result.current).toBe(0);
    show(true);
    expect(result.current).toBe(1);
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

import { act, render, screen } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseAnnounceOptions, type UseAnnounceReturn, useAnnounce } from "./use-announce.js";

let api: UseAnnounceReturn;
const renders = vi.fn();

function Filter({ greeting, ...options }: UseAnnounceOptions & { greeting?: string }) {
  const announcer = useAnnounce(options);
  renders();
  const { announce, region } = announcer;
  useEffect(() => {
    api = { announce, region };
    if (greeting) announce(greeting);
  }, [announce, region, greeting]);
  return <div>{region}</div>;
}

const region = () => screen.getByRole("status");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  renders.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useAnnounce", () => {
  it("has its region in the page from the start, empty and hidden from sight", () => {
    render(<Filter />);
    expect(region()).toBeEmptyDOMElement();
    expect(region()).toHaveClass("sr-only");
    expect(region()).toHaveAttribute("aria-atomic", "true");
    expect(renderToString(<Filter />)).toContain('role="status"');
  });

  it("speaks only the last of several quick messages", () => {
    render(<Filter />);
    api.announce("12 towns");
    wait(300);
    api.announce("3 towns");
    wait(499);
    expect(region()).toBeEmptyDOMElement();
    wait(1);
    expect(region()).toHaveTextContent("3 towns");
  });

  it("speaks the same text twice, with the region empty in between", () => {
    render(<Filter />);
    api.announce("Added");
    wait(500);
    api.announce("Added");
    wait(500);
    expect(region()).toBeEmptyDOMElement();
    wait(100);
    expect(region()).toHaveTextContent("Added");
  });

  it("replaces a message that waits to be said again", () => {
    render(<Filter delay={0} />);
    api.announce("Added");
    wait(0);
    api.announce("Added");
    wait(0);
    api.announce("Removed");
    wait(0);
    expect(region()).toHaveTextContent("Removed");
    wait(1000);
    expect(region()).toHaveTextContent("Removed");
  });

  it("clears its text after five seconds, counted from the last message", () => {
    render(<Filter />);
    api.announce("One");
    wait(500);
    wait(4000);
    api.announce("Two");
    wait(500);
    wait(4999);
    expect(region()).toHaveTextContent("Two");
    wait(1);
    expect(region()).toBeEmptyDOMElement();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("takes back what waits, and what stands there, for an empty message", () => {
    render(<Filter />);
    api.announce("One");
    wait(500);
    api.announce("Two");
    api.announce("");
    expect(region()).toBeEmptyDOMElement();
    wait(1000);
    expect(region()).toBeEmptyDOMElement();
  });

  it("leaves no timer behind", () => {
    const { unmount } = render(<Filter />);
    api.announce("One");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    // An answer that comes too late, for a page that has gone.
    api.announce("Two");
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  it("speaks from an effect in StrictMode", () => {
    render(
      <StrictMode>
        <Filter greeting="Ready" />
      </StrictMode>,
    );
    wait(500);
    expect(region()).toHaveTextContent("Ready");
  });

  it("renders nothing again, and gives the same function and region every time", () => {
    const { rerender } = render(<Filter />);
    const before = api;
    api.announce("One");
    wait(6000);
    expect(renders).toHaveBeenCalledTimes(1);
    rerender(<Filter delay={50} />);
    expect(api.announce).toBe(before.announce);
    expect(api.region).toBe(before.region);
    api.announce("Two");
    wait(50);
    expect(region()).toHaveTextContent("Two");
  });

  it("is an alert when assertive", () => {
    render(<Filter politeness="assertive" />);
    api.announce("The connection is lost");
    wait(500);
    expect(screen.getByRole("alert")).toHaveTextContent("The connection is lost");
  });
});

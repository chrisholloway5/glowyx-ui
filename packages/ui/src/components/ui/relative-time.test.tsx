import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";

/** 14:00 in Berlin. */
const NOW = "2026-12-24T13:00:00Z";
const MINUTE = 60_000;

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const Time = (props: RelativeTimeProps) => (
  <RelativeTime data-testid="time" locale="en-US" timeZone="Europe/Berlin" {...props} />
);
const textOf = (props: RelativeTimeProps) => {
  const { container, unmount } = render(<Time {...props} />);
  const text = container.textContent;
  unmount();
  return text;
};

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(NOW) });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("RelativeTime", () => {
  it("is a time element with the machine's date", () => {
    const ref = createRef<HTMLTimeElement>();
    const value = "2026-12-24T10:00:00+01:00";
    render(<RelativeTime ref={ref} value={value} locale="en-US" className="font-medium" id="a" />);
    const time = screen.getByText("4 hours ago");
    expect(time).toBe(ref.current);
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-12-24T09:00:00.000Z");
    expect(time).toHaveAttribute("data-slot", "relative-time");
    expect(time).toHaveAttribute("id", "a");
    expect(time).toHaveClass("font-medium");
    expect(time).not.toHaveAttribute("tabindex");
  });

  it("says yesterday by the calendar and not by 24 hours", () => {
    const late = "2026-12-23T22:00:00Z";
    expect(textOf({ value: late })).toBe("yesterday");
    expect(textOf({ value: late, timeZone: "America/New_York" })).toBe("yesterday");
    vi.setSystemTime(Date.parse("2026-12-24T00:00:00Z"));
    expect(textOf({ value: late })).toBe("2 hours ago");
  });

  it("never says less than a day for a plain date", () => {
    expect(textOf({ value: "2026-12-24" })).toBe("today");
    expect(textOf({ value: "2026-12-25" })).toBe("tomorrow");
    render(<Time value="2026-12-24" />);
    expect(screen.getByText("today")).toHaveAttribute("datetime", "2026-12-24");
  });

  it("says now for a moment a few seconds ahead", () => {
    expect(textOf({ value: Date.parse(NOW) + 3000 })).toBe("now");
  });

  it("turns into a date after the threshold", () => {
    const value = "2026-12-18";
    const { container } = render(<Time value={value} />);
    expect(container).toHaveTextContent("6 days ago");
    pass(10 * 60 * MINUTE);
    expect(container).toHaveTextContent("Dec 18, 2026");
    expect(vi.getTimerCount()).toBe(0);
    expect(textOf({ value, threshold: 30 })).toBe("1 week ago");
    expect(textOf({ value: "2025-01-10", format: "always" })).toBe("1 year ago");
    expect(textOf({ value: "2025-01-10", dateStyle: "long" })).toBe("January 10, 2025");
  });

  it("keeps itself up to date, and only when its text changes", () => {
    const { container } = render(<Time value={Date.parse(NOW) - 10_000} />);
    expect(container).toHaveTextContent("now");
    pass(35_000);
    expect(container).toHaveTextContent("1 minute ago");
    pass(75_000 - 1);
    expect(container).toHaveTextContent("1 minute ago");
    pass(1);
    expect(container).toHaveTextContent("2 minutes ago");
  });

  it("shares one timer between 200 times", () => {
    const times = Array.from({ length: 200 }, (_, i) => Date.parse(NOW) - i * 7 * MINUTE);
    const { unmount } = render(times.map((value) => <Time key={value} value={value} />));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is right at once with another value, long after it last changed", () => {
    const { rerender, container } = render(<Time value="2026-01-10" />);
    pass(600 * MINUTE);
    const watcher = new MutationObserver(() => {});
    watcher.observe(container, { characterDataOldValue: true, childList: true, subtree: true });
    rerender(<Time value={Date.now()} />);
    expect(container).toHaveTextContent("now");
    // By the clock of its last change it would have been "in 10 hours" for a moment.
    const drawn = watcher
      .takeRecords()
      .flatMap(({ addedNodes, oldValue }) => [
        oldValue,
        ...[...addedNodes].map((n) => n.textContent),
      ]);
    expect(drawn.filter((text) => text?.startsWith("in"))).toEqual([]);
  });

  it("reads a short text in full", () => {
    const value = "2026-12-24T10:00:00Z";
    const { container } = render(<Time value={value} unitStyle="narrow" />);
    const [seen, read] = container.querySelectorAll("time > span");
    expect(seen).toHaveTextContent("3h ago");
    expect(seen).toHaveAttribute("aria-hidden", "true");
    expect(read).toHaveTextContent("3 hours ago");
    expect(textOf({ value, unitStyle: "short" })).toBe("3 hr. ago3 hours ago");
    expect(textOf({ value, format: "elapsed" })).toBe("3h3 hours ago");
    expect(textOf({ value: "2026-01-10", format: "elapsed", unitStyle: "long" })).toBe(
      "11 months11 months ago",
    );
  });

  it("draws nothing without a value, and warns for a wrong one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(textOf({ value: null })).toBe("");
    expect(textOf({ value: undefined })).toBe("");
    expect(warn).not.toHaveBeenCalled();
    expect(textOf({ value: "last week" })).toBe("");
    expect(textOf({ value: "last week" })).toBe("");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(textOf({ value: 1.8e18 })).toBe("");
  });

  it("takes the settings around it", () => {
    render(
      <DateSettingsProvider locale="de" timeZone="Asia/Tokyo">
        <RelativeTime value="2026-12-24T14:00:00Z" />
        <RelativeTime value="2026-12-25" locale="fr" />
      </DateSettingsProvider>,
    );
    expect(screen.getByText("in 1 Stunde")).toBeInTheDocument();
    // 22:00 on the 24th in Tokyo.
    expect(screen.getByText("demain")).toBeInTheDocument();
  });
});

describe("on a server", () => {
  const hydrate = async (element: React.ReactElement) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.createElement("div");
    box.innerHTML = renderToString(element);
    const before = box.textContent;
    const root = await act(async () => hydrateRoot(box, element));
    const after = box.textContent;
    act(() => root.unmount());
    expect(errors).not.toHaveBeenCalled();
    return [before, after];
  };

  it("hydrates without a warning and with the date in the markup", async () => {
    const value = "2026-12-24T10:00:00Z";
    const element = (
      <StrictMode>
        <RelativeTime value={value} />
      </StrictMode>
    );
    expect(await hydrate(element)).toEqual(["Dec 24, 2026", "3 hours ago"]);
  });

  it("says the words already when it is given the time", async () => {
    const element = <Time value="2026-12-24T10:00:00Z" now="2026-12-24T12:00:00Z" />;
    expect(await hydrate(element)).toEqual(["2 hours ago", "3 hours ago"]);
  });
});

describe("with a tooltip", () => {
  it("has a little room at its ends, which a class can take away", () => {
    const { rerender } = render(<Time value={NOW} tooltip />);
    const margins = () =>
      [...screen.getByTestId("time").classList].filter((name) => /^-?m[a-z]-/.test(name));
    expect(margins()).toEqual(["-ms-0.5", "me-(--glowyx-relative-time-end)"]);
    rerender(<Time value={NOW} tooltip className="mx-0 px-0" />);
    expect(margins()).toEqual(["mx-0"]);
  });

  it("can be focused, and says the full date to eyes and ears", async () => {
    vi.useRealTimers();
    const { container } = render(<Time value="2026-12-24T09:30:00Z" format="always" tooltip />);
    const time = screen.getByTestId("time");
    const full = "Thursday, December 24, 2026 at 10:30 AM GMT+1".replace(" AM", "\u00a0AM");
    expect(time).toHaveAttribute("tabindex", "0");
    expect(time).toHaveAccessibleName(time.textContent ?? "");
    expect(time).toHaveAttribute("aria-description", full);
    expect(time).toHaveAttribute("data-slot", "relative-time");
    expect(time).toHaveClass("underline");
    await expectNoA11yViolations(container);
    act(() => time.focus());
    const popup = await screen.findByText((_, node) => node?.textContent === full, {
      selector: "[data-slot=tooltip-content]",
    });
    fireEvent.keyDown(time, { key: "Escape" });
    await vi.waitFor(() => expect(popup).not.toBeInTheDocument());
    expect(time).toHaveFocus();
  });

  it("has no time for a day, and a name in full", () => {
    render(<Time value="2026-12-24" format="elapsed" tooltip />);
    render(<Time value="2026-12-21" format="elapsed" tooltip data-testid="short" />);
    expect(screen.getByTestId("short")).toHaveAccessibleName("3 days ago");
    expect(screen.getByTestId("time")).toHaveAttribute(
      "aria-description",
      "Thursday, December 24, 2026",
    );
  });
});

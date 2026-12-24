import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import {
  ConversationMarker,
  ConversationMarkerAction,
  type ConversationMarkerProps,
} from "./conversation-marker.js";

/** 14:00 in Berlin, a Thursday. */
const NOW = "2026-12-24T13:00:00Z";
const HOUR = 3_600_000;

const marker = () => document.querySelector("[data-slot=conversation-marker]") as HTMLElement;
const Day = (props: ConversationMarkerProps) => (
  <ConversationMarker kind="day" locale="en-GB" timeZone="Europe/Berlin" {...props} />
);
const textOf = (props: ConversationMarkerProps) => {
  const { container, unmount } = render(<Day {...props} />);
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

describe("ConversationMarker", () => {
  it.each([
    ["2026-12-24", "Today", "Heute"],
    ["2026-12-23", "Yesterday", "Gestern"],
    ["2026-12-20", "Sunday", "Sonntag"],
    ["2026-12-17", "17 December", "17. Dezember"],
    ["2025-12-24", "24 December 2025", "24. Dezember 2025"],
  ])("writes %s as %s and %s", (date, english, german) => {
    expect(textOf({ date })).toBe(english);
    expect(textOf({ date, locale: "de" })).toBe(german);
  });

  it("takes a moment, whose day depends on the zone", () => {
    const date = "2026-12-23T23:30:00Z";
    expect(textOf({ date })).toBe("Today");
    expect(textOf({ date, timeZone: "America/New_York" })).toBe("Yesterday");
    render(<Day date={date} />);
    expect(screen.getByText("Today")).toHaveAttribute("datetime", "2026-12-24");
  });

  it("takes its language and zone from DateSettingsProvider", () => {
    render(
      <DateSettingsProvider locale="fr" timeZone="Europe/Paris">
        <ConversationMarker kind="day" date="2026-12-24" />
      </DateSettingsProvider>,
    );
    expect(marker()).toHaveTextContent("Aujourd\u2019hui");
  });

  it("changes at midnight, by itself", () => {
    const { container } = render(<Day date="2026-12-24" />);
    act(() => vi.advanceTimersByTime(10 * HOUR - 1000));
    expect(container).toHaveTextContent("Today");
    act(() => vi.advanceTimersByTime(1000));
    expect(container).toHaveTextContent("Yesterday");
  });

  it("has the whole date from a server, and takes over without a mismatch", async () => {
    const page = <ConversationMarker kind="day" date="2026-12-23T23:30:00Z" />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    // In UTC and in English: neither the zone nor the language of the reader is known.
    expect(container).toHaveTextContent("December 23, 2026");
    const wrong = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    expect(wrong).not.toHaveBeenCalled();
    expect(container.textContent).toMatch(/Today|Yesterday/);
    act(() => root.unmount());
    const known = renderToString(<Day date="2026-12-23" now={NOW} />);
    expect(known).toContain("Yesterday");
  });

  it("is read as text in its place, with the lines and the icon left out", () => {
    render(<ConversationMarker kind="checkpoint">Before the new colours</ConversationMarker>);
    // What is inside a separator is skipped by screen readers, so it is none.
    expect(marker()).not.toHaveAttribute("role");
    expect(marker()).toHaveTextContent("Before the new colours");
    const hidden = [...marker().querySelectorAll("[aria-hidden=true]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(hidden).toEqual(
      expect.arrayContaining(["conversation-marker-line", "conversation-marker-icon"]),
    );
    expect(marker().querySelectorAll("[data-slot=conversation-marker-line]")).toHaveLength(2);
  });

  it("has an icon for a checkpoint and a summary, another or none on demand", () => {
    const icon = () => marker().querySelector("[data-slot=conversation-marker-icon]");
    const { rerender } = render(<ConversationMarker>Nova 3 answers now</ConversationMarker>);
    expect(icon()).toBeNull();
    rerender(<ConversationMarker kind="summary">12 messages, summarised</ConversationMarker>);
    expect(icon()?.querySelector("svg")).toBeInTheDocument();
    rerender(
      <ConversationMarker kind="summary" icon={<i>*</i>}>
        12 messages
      </ConversationMarker>,
    );
    expect(icon()).toHaveTextContent("*");
    rerender(
      <ConversationMarker kind="summary" icon={null}>
        12 messages
      </ConversationMarker>,
    );
    expect(icon()).toBeNull();
  });

  it("draws nothing without words, and says why for a date that is none", () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const date of [undefined, null]) expect(textOf({ date })).toBe("");
    expect(warned).not.toHaveBeenCalled();
    render(<Day date="yesterday" />);
    expect(marker()).toBeNull();
    expect(warned).toHaveBeenCalledTimes(1);
    expect(textOf({ date: "2026-12-24", children: "The first day" })).toBe("The first day");
  });

  it("asks for no time unless it is a day", () => {
    render(<ConversationMarker kind="unread">New messages</ConversationMarker>);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("renders as another element, with the caller's classes last, a ref and any attribute", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ConversationMarker
        ref={ref}
        kind="day"
        date="2026-12-24"
        now={NOW}
        locale="en"
        sticky
        render={<h3 />}
        className="bg-card"
        id="day"
      />,
    );
    const heading = screen.getByRole("heading", { name: "Today" });
    expect(ref.current).toBe(heading);
    expect(heading).toHaveAttribute("id", "day");
    expect(heading).toHaveClass("bg-card", "sticky");
    expect(heading).not.toHaveClass("bg-background");
    expect(heading).toHaveAttribute("data-kind", "day");
    expect(heading).toHaveAttribute("data-variant", "line");
  });

  it("holds a button with a name of its own", async () => {
    vi.useRealTimers();
    const onClick = vi.fn();
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <ConversationMarker kind="checkpoint">
        Checkpoint
        <ConversationMarkerAction
          ref={ref}
          aria-label="Restore to 14:32"
          className="px-3"
          onClick={onClick}
        >
          Restore
        </ConversationMarkerAction>
      </ConversationMarker>,
    );
    const button = screen.getByRole("button", { name: "Restore to 14:32" });
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(button);
    expect(button).toHaveClass("px-3", "h-6");
    expect(button).toHaveAttribute("data-slot", "conversation-marker-action");
    await expectNoA11yViolations(container);
  });
});

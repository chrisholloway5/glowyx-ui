import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { AddToCalendar, type AddToCalendarProps } from "./add-to-calendar.js";
// The piece fetches it after the page. Here it is ready, or a busy computer would load it within the test's wait.
import "./menu.js";

const evening = {
  id: "readings/7",
  title: "Reading",
  start: "2026-12-24T19:00",
  end: "2026-12-24T21:00",
  timeZone: "Europe/London",
};
const before = "2026-12-20T12:00:00Z";
const after = "2026-12-24T21:00:00Z";

const files: { name: string; blob: Blob }[] = [];
const textOf = (blob: Blob | undefined) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob as Blob);
  });
const lineOf = async (name: string, at = -1) =>
  (await textOf(files.at(at)?.blob)).split("\r\n").find((line) => line.startsWith(name));

/** Draws the button, and says what time it is. */
const show = (props: Partial<AddToCalendarProps> = {}, now = before) => {
  vi.setSystemTime(now);
  return render(<AddToCalendar event={evening} {...props} />);
};
const button = () => screen.getByRole("button");
/** The menu comes after the page, so the first one takes a moment. */
const items = async () =>
  (await screen.findAllByRole("menuitem")).map(({ textContent }) => textContent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  files.length = 0;
  // jsdom has neither.
  URL.createObjectURL = (blob) => {
    files.push({ name: "", blob: blob as Blob });
    return "blob:1";
  };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const file = files.at(-1);
    if (file) file.name = this.download;
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a file", () => {
  it("holds the moments, by the clocks of the event's zone", async () => {
    const onAdd = vi.fn();
    show({ fileName: "reading", domain: "studio.example", onAdd });
    expect(button()).toHaveAccessibleName("Add to calendar");
    fireEvent.click(button());
    expect(files.map(({ name }) => name)).toEqual(["reading.ics"]);
    expect(files[0]?.blob.type).toBe("text/calendar;charset=utf-8");
    expect(await lineOf("DTSTART")).toBe("DTSTART:20261224T190000Z");
    expect(await lineOf("DTEND")).toBe("DTEND:20261224T210000Z");
    expect(await lineOf("SUMMARY")).toBe("SUMMARY:Reading");
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("file", "Calendar file (.ics)");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Calendar file saved"),
    );
  });

  it("takes the zone of the settings around it when the event names none", async () => {
    vi.setSystemTime(before);
    render(
      <DateSettingsProvider timeZone="Asia/Tokyo">
        <AddToCalendar event={{ ...evening, timeZone: undefined }} />
      </DateSettingsProvider>,
    );
    fireEvent.click(button());
    expect(await lineOf("DTSTART")).toBe("DTSTART:20261224T100000Z");
  });

  it("keeps the event's id the second time, so that nothing is there twice", async () => {
    const { rerender } = show();
    fireEvent.click(button());
    rerender(<AddToCalendar event={{ ...evening, title: "Reading, moved" }} />);
    fireEvent.click(button());
    expect(await lineOf("UID", 0)).toBe(`UID:readings/7@${window.location.hostname}`);
    expect(await lineOf("UID", 1)).toBe(await lineOf("UID", 0));
    expect(await lineOf("SUMMARY", 1)).toBe("SUMMARY:Reading\\, moved");
  });

  it("isn't made when the press was called off", () => {
    show({ onClick: (press) => press.preventDefault() });
    fireEvent.click(button());
    expect(files).toEqual([]);
  });
});

describe("a file on a server", () => {
  it("is a link in the page, also without a script", () => {
    const html = renderToString(<AddToCalendar event={evening} href="/readings/7.ics" />);
    const page = document.createElement("div");
    page.innerHTML = html;
    const link = page.querySelector("a");
    expect(link).toHaveAttribute("href", "/readings/7.ics");
    expect(link).toHaveAttribute("download");
    expect(link).toHaveTextContent("Add to calendar");
  });

  it("is used in place of one made here", () => {
    const onAdd = vi.fn();
    show({ href: "/readings/7.ics", onAdd });
    // jsdom goes to no other page.
    document.addEventListener("click", (press) => press.preventDefault(), { once: true });
    fireEvent.click(button());
    expect(files).toEqual([]);
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("file", "Calendar file (.ics)");
  });
});

describe("a menu", () => {
  const own = { label: "Studio", getHref: () => "https://studio.example/add" };

  it("has the file first, then what goes on, then the calendars on the web", async () => {
    const onAdd = vi.fn();
    show({
      links: ["google", "microsoft365", own],
      feedHref: "webcal://studio.example/readings.ics",
      onAdd,
    });
    expect(button()).toHaveAttribute("aria-haspopup", "menu");
    fireEvent.click(button());
    expect(await items()).toEqual([
      "Calendar file (.ics)",
      "Subscribe",
      "Google Calendar (opens in a new tab)",
      "Microsoft 365 (opens in a new tab)",
      "Studio (opens in a new tab)",
    ]);
    const google = screen.getByRole("menuitem", { name: /^Google/ });
    expect(google.getAttribute("href")).toContain("dates=20261224T190000Z%2F20261224T210000Z");
    expect(google).toHaveAttribute("target", "_blank");
    expect(google).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("menuitem", { name: "Subscribe" })).toHaveAttribute(
      "href",
      "webcal://studio.example/readings.ics",
    );
    await expectNoA11yViolations(document.body);
    fireEvent.click(google);
    fireEvent.click(button());
    fireEvent.click(screen.getByRole("menuitem", { name: /file/ }));
    expect(files).toHaveLength(1);
    expect(onAdd.mock.calls).toEqual([
      ["link", "Google Calendar"],
      ["file", "Calendar file (.ics)"],
    ]);
  });

  it("leaves out a calendar that can't take the event, and is a button when none can", async () => {
    const weekly = { ...evening, recurrence: "FREQ=WEEKLY" };
    const { rerender } = show({ event: weekly, links: ["google", "outlook"] });
    fireEvent.click(button());
    expect(await items()).toEqual(["Calendar file (.ics)", "Google Calendar (opens in a new tab)"]);
    fireEvent.click(screen.getByRole("menuitem", { name: /file/ }));
    rerender(<AddToCalendar event={weekly} links={["outlook"]} />);
    expect(button()).not.toHaveAttribute("aria-haspopup");
  });
});

describe("an event that is over", () => {
  it("turns the button off and says why", () => {
    const { rerender } = show({}, after);
    expect(button()).toBeDisabled();
    expect(button()).toHaveAccessibleName("This event is over");
    rerender(<AddToCalendar event={evening} href="/readings/7.ics" />);
    expect(document.querySelector("a")).toBeNull();
    rerender(<AddToCalendar event={evening} links={["google"]} />);
    expect(button()).toBeDisabled();
    fireEvent.click(button());
    expect(screen.queryByRole("menu")).toBeNull();
    rerender(<AddToCalendar event={evening} allowPast />);
    expect(button()).toBeEnabled();
    expect(button()).toHaveAccessibleName("Add to calendar");
  });

  it("becomes that while the page is open", () => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    show({}, "2026-12-24T20:59:30Z");
    expect(button()).toBeEnabled();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(button()).toBeDisabled();
  });

  it("goes on to its last day, and for ever when it repeats", () => {
    const day = { ...evening, start: "2026-12-24", end: undefined };
    const { rerender } = show({ event: day }, "2026-12-24T23:30:00Z");
    expect(button()).toBeEnabled();
    rerender(<AddToCalendar event={{ ...evening, start: "2020-01-01T10:00", end: undefined }} />);
    expect(button()).toBeDisabled();
    const daily = { ...evening, start: "2020-01-01", end: undefined, recurrence: "FREQ=DAILY" };
    rerender(<AddToCalendar event={daily} />);
    expect(button()).toBeEnabled();
  });
});

describe("the rest", () => {
  it("is off when the event can't be read, and tells whoever develops, once", () => {
    const heard = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = show({ event: { ...evening, start: "soon" } });
    rerender(<AddToCalendar event={{ ...evening, start: "soon" }} size="sm" />);
    expect(button()).toBeDisabled();
    expect(heard).toHaveBeenCalledOnce();
    expect(heard.mock.calls[0]?.[0]).toContain('"soon"');
  });

  it("takes your own words, and hands on what a button takes", () => {
    const ref = createRef<HTMLElement>();
    show({
      ref,
      labels: { add: "In den Kalender", over: undefined },
      className: "own",
      id: "add",
      size: "lg",
    } as Partial<AddToCalendarProps>);
    expect(button()).toHaveAccessibleName("In den Kalender");
    expect(ref.current).toBe(button());
    expect(button()).toHaveClass("own");
    expect(button()).toHaveAttribute("id", "add");
    expect(button()).toHaveAttribute("data-size", "lg");
    expect(button()).toHaveAttribute("data-variant", "outline");
  });

  it("takes a class that goes by its state", () => {
    show({ className: ({ disabled }) => (disabled ? "off" : "on") });
    expect(button()).toHaveClass("on", "max-w-full");
  });

  it("is the same on the server as in the browser, and only then sees that it is over", () => {
    const heard = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.setSystemTime(after);
    const page = <AddToCalendar event={{ ...evening, timeZone: undefined }} />;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    expect(host.querySelector("button")).toBeEnabled();
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(host, page);
    });
    expect(heard).not.toHaveBeenCalled();
    expect(host.querySelector("button")).toBeDisabled();
    act(() => root?.unmount());
    host.remove();
    // A server that is told the time knows it from the start.
    host.innerHTML = renderToString(<AddToCalendar event={evening} now={after} />);
    expect(host.querySelector("button")).toBeDisabled();
  });

  it("has no faults that axe can find", async () => {
    const { container } = render(<AddToCalendar event={evening} allowPast />);
    await expectNoA11yViolations(container);
  });
});

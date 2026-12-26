import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { LocalTime, type LocalTimeProps } from "./local-time.js";

/** 19:00 in London, 20:00 in Berlin, 14:00 in New York and 4:00 on the 25th in Tokyo. */
const MOMENT = "2026-12-24T19:00:00Z";
const plain = (text: string | null | undefined) => text?.replace(/[\u00a0\u202f\u2009]/g, " ");

/** The reader is in Berlin. */
const At = forwardRef<HTMLElement, LocalTimeProps>((props, ref) => (
  <DateSettingsProvider timeZone="Europe/Berlin" locale="en-GB">
    <LocalTime ref={ref} data-testid="time" {...props} />
  </DateSettingsProvider>
));
const textOf = (props: LocalTimeProps) => {
  const { container, unmount } = render(<At {...props} />);
  const text = plain(container.textContent);
  unmount();
  return text;
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("LocalTime", () => {
  it("is a time element with the machine's date", () => {
    const ref = createRef<HTMLElement>();
    render(<At ref={ref} value={Date.parse(MOMENT)} className="font-medium" />);
    const time = screen.getByTestId("time");
    expect(time).toBe(ref.current);
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-12-24T19:00:00.000Z");
    expect(time).toHaveClass("font-medium");
    expect(plain(time.textContent)).toBe("24 Dec 2026, 20:00");
  });

  it("writes the server's zone in the markup and the reader's after hydration", async () => {
    const page = <LocalTime value={MOMENT} locale="en-GB" />;
    const html = renderToString(page);
    const box = document.createElement("div");
    box.innerHTML = html;
    expect(plain(box.textContent)).toBe("24 Dec 2026, 19:00 UTC");
    const errors = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(box, page));
    const own = new Date(MOMENT).toLocaleTimeString("en-GB", { timeStyle: "short" });
    expect(plain(box.textContent)).toBe(`24 Dec 2026, ${own}`);
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());

    const elsewhere = renderToString(
      <LocalTime value={MOMENT} locale="en-GB" serverZone="America/New_York" />,
    );
    expect(plain(elsewhere)).toContain("14:00");
  });

  it("writes the zone only when it is not the reader's", () => {
    expect(textOf({ value: MOMENT, timeZone: "Europe/Berlin" })).toBe("24 Dec 2026, 20:00");
    expect(textOf({ value: MOMENT, timeZone: "Europe/London" })).toBe("24 Dec 2026, 19:00 GMT");
    expect(textOf({ value: MOMENT, timeZone: "Europe/London", showZone: "never" })).toBe(
      "24 Dec 2026, 19:00",
    );
    expect(textOf({ value: MOMENT, showZone: "always" })).toBe("24 Dec 2026, 20:00 CET");
  });

  it("leaves a day, a time and a date-time without a zone alone", () => {
    const more = { timeZone: "Asia/Tokyo", showZone: "always", zones: ["UTC"] } as const;
    expect(textOf({ value: "2026-12-24", ...more })).toBe("24 Dec 2026");
    expect(textOf({ value: "14:30", ...more })).toBe("14:30");
    expect(textOf({ value: "2026-12-24T14:30", ...more })).toBe("24 Dec 2026, 14:30");
    render(<At value="2026-12-24" />);
    expect(screen.getByTestId("time")).toHaveAttribute("datetime", "2026-12-24");
  });

  it("says the day once in a span, and both when it goes over midnight for the reader", () => {
    const span = { start: MOMENT, end: "2026-12-24T23:30:00Z" };
    expect(textOf({ ...span, timeZone: "America/New_York", showZone: "never" })).toBe(
      "24 Dec 2026, 14:00–18:30",
    );
    expect(textOf(span)).toBe("24 Dec 2026, 20:00 – 25 Dec 2026, 00:30");
    expect(textOf({ start: "14:00", end: "15:30" })).toBe("14:00–15:30");
    expect(textOf({ ...span, timeZone: "Asia/Tokyo", showZone: "never", dateStyle: "none" })).toBe(
      "04:00–08:30",
    );
    expect(textOf({ start: MOMENT, end: null })).toBe("24 Dec 2026, 20:00 –");
  });

  it("says times over midnight in the order they were given", () => {
    expect(textOf({ start: "22:00", end: "06:00" })).toBe("22:00–06:00");
    expect(textOf({ start: "22:00", end: "06:00", locale: "en-US" })).toBe("10:00 PM – 6:00 AM");
  });

  it("writes a day also where only the time is asked for", () => {
    expect(textOf({ value: "2026-12-24", dateStyle: "none" })).toBe("24 Dec 2026");
    expect(textOf({ start: "2026-12-24", end: "2026-12-26", dateStyle: "none" })).toBe(
      "24–26 Dec 2026",
    );
    expect(textOf({ value: "2026-12-24T14:30", dateStyle: "none" })).toBe("14:30");
  });

  it("takes a server's text of another age as it is", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const zonesIn of ["list", "tooltip"] as const) {
      const page = <At value={MOMENT} dateStyle="full" zones={["Asia/Tokyo"]} zonesIn={zonesIn} />;
      const box = document.createElement("div");
      box.innerHTML = renderToString(page).replaceAll(" at ", ", ");
      const onRecoverableError = vi.fn();
      const root = await act(async () => hydrateRoot(box, page, { onRecoverableError }));
      expect(onRecoverableError, zonesIn).not.toHaveBeenCalled();
      act(() => root.unmount());
    }
    expect(errors).not.toHaveBeenCalled();
  });

  it("writes only what the styles and parts ask for", () => {
    expect(textOf({ value: MOMENT, dateStyle: "none" })).toBe("20:00");
    expect(textOf({ value: MOMENT, timeStyle: "none", dateStyle: "long" })).toBe(
      "24 December 2026",
    );
    expect(textOf({ value: MOMENT, parts: { weekday: "short", hour: "numeric" } })).toBe("Thu, 20");
    expect(textOf({ value: MOMENT, dateStyle: "none", hourCycle: 12 })).toBe("08:00 pm");
  });

  it("shows the fallback for nothing, and warns for what is no time", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(textOf({ value: null })).toBe("Not set");
    expect(textOf({ fallback: "To be agreed" })).toBe("To be agreed");
    expect(warn).not.toHaveBeenCalled();
    expect(textOf({ value: "next week" })).toBe("Not set");
    expect(textOf({ start: MOMENT, end: "14:30" })).toBe("Not set");
    expect(textOf({ start: "14:00", end: "2026-12-26" })).toBe("Not set");
    expect(warn).toHaveBeenCalledTimes(2);
    // The zero of many databases. In New York it is a day in the year 0.
    expect(textOf({ value: "0001-01-01T00:00:00Z", timeZone: "America/New_York" })).toBe("Not set");
    // A zone nobody knows leaves the reader's own time, which is true.
    expect(textOf({ value: MOMENT, timeZone: "Mars/Olympus" })).toBe("24 Dec 2026, 20:00");
  });

  it("lists other zones, and says next day where the date differs", async () => {
    const zones = ["America/New_York", { timeZone: "Asia/Tokyo", label: "Head office" }];
    const { container } = render(<At value={MOMENT} zones={zones} zonesIn="list" />);
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    const seen = rows.map((row) =>
      plain(row.querySelector("[aria-hidden=true]:not(svg)")?.textContent),
    );
    expect(seen).toEqual(["24 Dec 2026, 20:00", "14:00", "next day04:00"]);
    expect(rows[0]).toHaveTextContent("Your time");
    expect(rows[1]).toHaveTextContent("New York");
    expect(rows[2]?.querySelector(".sr-only")).toHaveTextContent(
      /^, Friday,? 25 December 2026 at 04:00$/,
    );
    expect(rows[2]).toHaveTextContent(/^Head office/);
    await expectNoA11yViolations(container);
  });

  it("counts days from the first row, and has the reader's own zone once", () => {
    const zones = ["Asia/Tokyo", "Europe/Berlin", "Pacific/Pago_Pago"];
    render(<At value={MOMENT} zones={zones} zonesIn="list" />);
    const days = screen
      .getAllByRole("listitem")
      .map((row) => row.querySelector("[data-slot=local-time-day]")?.textContent);
    expect(days).toEqual([undefined, "previous day", "previous day"]);
  });

  it("lists two places of one zone", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const zones = ["Pune", "Delhi"].map((label) => ({ timeZone: "Asia/Kolkata", label }));
    render(<At value={MOMENT} zones={zones} zonesIn="list" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(errors).not.toHaveBeenCalled();
  });

  it("has a little room at its ends with a tooltip, which a class can take away", () => {
    const { rerender } = render(<At value={MOMENT} zones={["Asia/Tokyo"]} />);
    const margins = () =>
      [...screen.getByTestId("time").classList].filter((name) => /^-?m[a-z]-/.test(name));
    expect(margins()).toEqual(["-ms-0.5", "me-(--glowyx-local-time-end)"]);
    rerender(<At value={MOMENT} zones={["Asia/Tokyo"]} className="mx-0 px-0" />);
    expect(margins()).toEqual(["mx-0"]);
  });

  it("shows them in a tooltip on focus, and tells a screen reader", async () => {
    render(<At value={MOMENT} zones={["Asia/Tokyo"]} />);
    await userEvent.tab();
    const time = screen.getByTestId("time");
    expect(time).toHaveFocus();
    expect(time).toHaveAccessibleName(/20:00/);
    expect(time.getAttribute("aria-description")).toMatch(
      /^Tokyo, Friday,? 25 December 2026 at 04:00$/,
    );
    expect(await screen.findByText("next day")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("next day")).toBeNull());
  });

  it("is a clock with live, that names its city", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-24T18:59:30Z") });
    render(<At live timeZone="Asia/Tokyo" />);
    const time = screen.getByTestId("time");
    expect(plain(time.textContent)).toBe("03:59 Tokyo");
    act(() => vi.advanceTimersByTime(30_000));
    expect(plain(time.textContent)).toBe("04:00 Tokyo");
    expect(vi.getTimerCount()).toBe(1);
  });

  it("holds the clock's place on a server that doesn't say the time", () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(<At live />);
    expect(box.querySelector("time")).not.toHaveAttribute("datetime");
    expect(box.querySelector("[data-slot=local-time-value]")).toHaveClass("invisible");
    box.innerHTML = renderToString(<At live now={MOMENT} />);
    expect(plain(box.textContent)).toBe("20:00");
  });

  it("takes other words", () => {
    const labels = {
      local: "Deine Zeit",
      dayOffset: () => "am Tag danach",
      city: (zone: string, city: string) => (zone === "Asia/Tokyo" ? "Tokio" : city),
    };
    render(<At value={MOMENT} zones={["Asia/Tokyo"]} zonesIn="list" labels={labels} />);
    expect(screen.getByRole("list")).toHaveTextContent(/Deine Zeit.*Tokio.*am Tag danach/);
  });
});

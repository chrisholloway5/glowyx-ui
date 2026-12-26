import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Field, FieldLabel } from "./field.js";
import { TimeZoneSelect, type TimeZoneSelectProps, timeZoneGroups } from "./time-zone-select.js";

const winter = "2026-12-24T14:30:00Z";
const summer = "2026-07-01T14:30:00Z";
const zones = [
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Indiana/Indianapolis",
  "America/Indiana/Knox",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Tokyo",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Pacific/Auckland",
  "Australia/Sydney",
  "UTC",
];

function Demo(props: TimeZoneSelectProps) {
  return (
    <Field>
      <FieldLabel>Time zone</FieldLabel>
      <TimeZoneSelect zones={zones} pinned={["UTC"]} at={winter} locale="en-US" {...props} />
    </Field>
  );
}

function Controlled() {
  const [zone, setZone] = useState<string | null>("Europe/London");
  return (
    <>
      <Demo value={zone} onValueChange={setZone} />
      <output data-testid="value">{zone}</output>
    </>
  );
}

const field = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Time zone" });
const names = () =>
  screen
    .getAllByRole("option")
    .map(
      (option) =>
        option.querySelector("[data-slot=time-zone-select-place]")?.firstChild?.textContent,
    );

async function searchFor(text: string) {
  const user = userEvent.setup();
  await user.click(field());
  await user.keyboard(text);
}

describe("timeZoneGroups", () => {
  it("lists every zone once, UTC too, under its part of the world", () => {
    const groups = timeZoneGroups({ at: winter, locale: "en-US" });
    expect(groups.map(({ label }) => label)).toEqual([
      "Suggested",
      "Americas",
      "Europe",
      "Africa",
      "Asia",
      "Oceania",
      "Antarctica",
    ]);
    const ids = groups.flatMap(({ items }) => items.map(({ value }) => value));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(400);
    expect(ids).toContain("UTC");
    expect(ids).toContain("Asia/Kolkata");
    expect(ids).not.toContain("Asia/Calcutta");
    const europe = groups[2]?.items ?? [];
    expect(europe.map(({ value }) => value)).toContain("Atlantic/Reykjavik");
    expect(europe.map(({ offset }) => offset)).toEqual(
      europe.map(({ offset }) => offset).sort((a, b) => a - b),
    );
  });

  it("gives the offset of the moment, not of today", () => {
    const offset = (at: string) =>
      timeZoneGroups({ at, zones: ["America/New_York"], locale: "en-US" })[0]?.items[0];
    expect(offset(winter)).toMatchObject({ offset: -300, offsetLabel: "GMT−5" });
    expect(offset(summer)).toMatchObject({
      offset: -240,
      offsetLabel: "GMT−4",
      city: "New York",
      country: "United States",
      name: "Eastern Time",
    });
  });

  it("writes half hours, and names in the reader's language", () => {
    const [group] = timeZoneGroups({
      at: winter,
      zones: ["Asia/Kolkata", "America/St_Johns", "UTC"],
      pinned: [],
      locale: "de-DE",
    });
    expect(group?.label).toBe("");
    expect(group?.items.map((item) => [item.city, item.country, item.offsetLabel])).toEqual([
      ["St. John’s", "Kanada", "GMT−3:30"],
      ["UTC", "", "GMT"],
      ["Kolkata", "Indien", "GMT+5:30"],
    ]);
  });

  it("leaves out a zone that isn't known, and translates cities", () => {
    const [group] = timeZoneGroups({
      zones: ["Mars/Olympus", "Europe/Vienna"],
      labels: { city: (zone, city) => (zone === "Europe/Vienna" ? "Wien" : city) },
    });
    expect(group?.items.map(({ city }) => city)).toEqual(["Wien"]);
  });
});

describe("a browser that is older than one of the zones", () => {
  it("leaves that zone out, and finds the reader's own among the others", async () => {
    const young = "America/Coyhaique";
    const { DateTimeFormat, supportedValuesOf } = Intl;
    vi.spyOn(Intl, "supportedValuesOf").mockImplementation((key) =>
      supportedValuesOf(key).filter((value) => value !== young),
    );
    class Older extends DateTimeFormat {
      constructor(locale?: Intl.LocalesArgument, options: Intl.DateTimeFormatOptions = {}) {
        if (options.timeZone === young) throw new RangeError(`invalid time zone: ${young}`);
        // The reader's zone has a name that isn't on the list.
        super(locale, { timeZone: "Etc/GMT+5", ...options });
      }
    }
    vi.stubGlobal("Intl", Object.assign(Object.create(Intl), { DateTimeFormat: Older }));
    // What was found out about the zones is kept, so all of it is loaded anew.
    vi.resetModules();
    onTestFinished(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
      vi.resetModules();
    });
    const { timeZoneGroups } = await import("./time-zone-select.js");
    const all = timeZoneGroups({ at: winter, locale: "en-US", pinned: [] }).flatMap(
      ({ items }) => items,
    );
    expect(all.length).toBeGreaterThan(300);
    expect(all.map(({ value }) => value)).not.toContain(young);
    const own = timeZoneGroups({ zones: [young, "Asia/Tokyo"], at: winter, pinned: [] });
    expect(own.flatMap(({ items }) => items.map(({ value }) => value))).toEqual(["Asia/Tokyo"]);
  });
});

describe("TimeZoneSelect", () => {
  it.each([
    ["EST", "New York"],
    ["eastern", "New York"],
    ["United States", "New York"],
    ["-5", "New York"],
    ["germany", "Berlin"],
    ["India", "Kolkata"],
    ["+5:30", "Kolkata"],
    ["gmt+5", "Kolkata"],
    ["IST", "Kolkata"],
    ["utc", "UTC"],
    ["knox", "Knox, Indiana"],
  ])("finds by %s first %s", async (text, city) => {
    render(<Demo />);
    await searchFor(text);
    expect(names()[0]).toBe(city);
  });

  it.each([
    ["USA", "New York"],
    ["UK", "London"],
    ["UAE", "Dubai"],
    ["Beijing", "Shanghai"],
    ["mumb", "Kolkata"],
    ["LA", "Los Angeles"],
    ["munich", "Berlin"],
  ])("finds by %s, which no zone is named after, %s", async (text, city) => {
    const more = [
      "America/Los_Angeles",
      "Asia/Dubai",
      "Asia/Shanghai",
      "Asia/Jerusalem",
      "Europe/Kyiv",
    ];
    render(<Demo zones={[...zones, ...more]} />);
    await searchFor(text);
    expect(names()[0]).toBe(city);
  });

  it("finds the zone whose text somebody has begun to delete", async () => {
    render(<Demo defaultValue="Asia/Tokyo" />);
    await userEvent.click(field());
    await userEvent.keyboard("{End}{Backspace}{Backspace}");
    expect(field()).toHaveValue("Tokyo (GMT+");
    expect(names()).toEqual(["Tokyo"]);
  });

  it("finds New York by EST in summer too, and by the offset of that moment", async () => {
    render(<Demo at={summer} />);
    await searchFor("EST");
    expect(names()[0]).toBe("New York");
    await userEvent.clear(field());
    await userEvent.type(field(), "-4");
    expect(names()[0]).toBe("New York");
  });

  it("finds by an app's own words", async () => {
    render(<Demo getSearchTerms={(zone) => (zone === "Europe/Berlin" ? ["Head office"] : [])} />);
    await searchFor("head of");
    expect(names()).toEqual(["Berlin"]);
  });

  it("reads a row in whole words, with the time there", async () => {
    render(<Demo />);
    await userEvent.click(field());
    expect(screen.getByRole("option", { name: /New York/ })).toHaveAccessibleName(
      /^New York United States, Eastern Time ?9:30\sAM GMT−5$/,
    );
    expect(names()[0]).toBe("UTC");
    expect(within(screen.getByRole("group", { name: "Asia" })).getAllByRole("option")).toHaveLength(
      3,
    );
  });

  it("chooses with Enter, and shows the city with its offset", async () => {
    const onValueChange = vi.fn();
    render(<Demo onValueChange={onValueChange} />);
    await searchFor("tok");
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("Asia/Tokyo", expect.anything());
    expect(field()).toHaveValue("Tokyo (GMT+9)");
  });

  it("types over the chosen zone after a click", async () => {
    render(<Demo defaultValue="Asia/Tokyo" />);
    await searchFor("lag");
    expect(field()).toHaveValue("lag");
    expect(names()).toEqual(["Lagos"]);
  });

  it("selects Kolkata for a saved Asia/Calcutta and gives the old id back", async () => {
    render(
      <form data-testid="form">
        <Demo name="zone" defaultValue="Asia/Calcutta" />
      </form>,
    );
    const sent = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).get("zone");
    expect(field()).toHaveValue("Kolkata (GMT+5:30)");
    expect(sent()).toBe("Asia/Calcutta");
    await userEvent.click(field());
    expect(screen.getByRole("option", { selected: true })).toHaveAccessibleName(/^Kolkata/);
    await userEvent.click(screen.getByRole("option", { name: /^Tokyo/ }));
    await waitFor(() => expect(sent()).toBe("Asia/Tokyo"));
  });

  it("knows other old names of a listed zone", () => {
    render(<Demo defaultValue="US/Eastern" />);
    expect(field()).toHaveValue("New York (GMT−5)");
  });

  it("shows an unknown id as text", () => {
    render(<Demo defaultValue="Mars/Olympus" />);
    expect(field()).toHaveValue("Mars/Olympus (unknown)");
  });

  it("changes its text when the moment changes", () => {
    const { rerender } = render(<Demo value="America/New_York" />);
    expect(field()).toHaveValue("New York (GMT−5)");
    rerender(<Demo value="America/New_York" at={summer} />);
    expect(field()).toHaveValue("New York (GMT−4)");
    rerender(<Demo value={null} at={summer} />);
    expect(field()).toHaveValue("");
  });

  it("can be controlled", async () => {
    render(<Controlled />);
    await searchFor("berlin");
    await userEvent.keyboard("{Enter}");
    expect(screen.getByTestId("value")).toHaveTextContent("Europe/Berlin");
  });

  it("goes back to its first zone when the form is reset", async () => {
    render(
      <form>
        <Demo name="zone" defaultValue="Europe/London" />
        <button type="reset">Reset</button>
      </form>,
    );
    await searchFor("tok");
    await userEvent.keyboard("{Enter}");
    expect(field()).toHaveValue("Tokyo (GMT+9)");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(field()).toHaveValue("London (GMT)"));
  });

  it("says when nothing matches", async () => {
    render(<Demo />);
    await searchFor("atlantis");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(screen.getByText("No time zone found.")).toBeInTheDocument();
  });

  it("ticks only while the list is open", async () => {
    vi.useFakeTimers({ now: Date.parse(winter), shouldAdvanceTime: true });
    onTestFinished(() => void vi.useRealTimers());
    render(<Demo at={undefined} zones={["Asia/Tokyo"]} pinned={[]} />);
    expect(vi.getTimerCount()).toBe(0);
    await userEvent.click(field(), { advanceTimers: vi.advanceTimersByTime });
    expect(screen.getByRole("option")).toHaveAccessibleName(/11:30\sPM GMT\+9$/);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(screen.getByRole("option")).toHaveAccessibleName(/11:31\sPM GMT\+9$/);
  });

  it("passes the ref and the rest of the props to the input", () => {
    const ref = createRef<HTMLInputElement>();
    render(<TimeZoneSelect ref={ref} aria-label="Zone" size="sm" className="w-60" zones={zones} />);
    expect(ref.current).toBe(screen.getByRole("combobox", { name: "Zone" }));
    expect(defaultClasses(ref.current?.parentElement)).toEqual(
      expect.arrayContaining(["w-60", "h-8"]),
    );
  });

  it("is drawn on a server without a clock, and taken over without a complaint", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => errors.mockRestore());
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    const page = <TimeZoneSelect aria-label="Zone" defaultValue="Asia/Tokyo" />;
    box.innerHTML = renderToString(page);
    expect(box.querySelector("input")).toHaveValue("Tokyo");
    const root = await act(async () => hydrateRoot(box, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(within(box).getByRole("combobox")).toHaveValue("Tokyo (GMT+9)");
    expect(errors).not.toHaveBeenCalled();
  });

  it("has no accessibility violations while open", async () => {
    render(<Demo defaultValue="Asia/Tokyo" />);
    await userEvent.click(field());
    await expectNoA11yViolations(document.body);
  });
});

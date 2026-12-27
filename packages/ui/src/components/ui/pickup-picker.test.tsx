import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { HoursSpan, WeeklyHours } from "../../lib/availability-utils.js";
import { Field, FieldError } from "./field.js";
import { Form } from "./form.js";
import {
  PickupPicker,
  PickupPickerItem,
  PickupPickerList,
  PickupPickerMap,
  type PickupPickerProps,
  PickupPickerSearch,
  type PickupPlace,
} from "./pickup-picker.js";

const days = (...spans: HoursSpan[]): WeeklyHours["week"] => ({
  0: spans,
  1: spans,
  2: spans,
  3: spans,
  4: spans,
  5: spans,
  6: spans,
});
const day = { timeZone: "Europe/Vienna", week: days({ start: "09:00", end: "18:00" }) };

const mill: PickupPlace = {
  id: "mill",
  name: "Mill Lane",
  address: "4 Mill Lane, Graz",
  distance: 850,
  hours: day,
  stock: "in-stock",
  readyAt: "2026-12-29",
};
const station: PickupPlace = {
  id: "station",
  name: "Station",
  address: { line1: "Bahnhofgürtel 1", postalCode: "8020", city: "Graz", country: "AT" },
  distance: 1240,
  stock: "out-of-stock",
  readyAt: "2027-01-04",
};
const harbour: PickupPlace = { id: "harbour", name: "Harbour", distance: 12_400 };
const three = [mill, station, harbour];

/** 11:00 in Vienna, a Monday. */
const now = "2026-12-28T10:00:00Z";
const Picker = (props: Partial<Omit<PickupPickerProps, "ref">>) => (
  <PickupPicker places={three} locale="en-GB" units="km" now={now} {...props} />
);
const row = (id: string) =>
  document.querySelector<HTMLElement>(`[data-slot=pickup-picker-item][data-place=${id}]`);
const radios = () => screen.getAllByRole("radio");

function stubPosition(answer: "here" | 1 | 2) {
  const getCurrentPosition = vi.fn(
    (done: (at: unknown) => void, fail: (error: unknown) => void) => {
      if (answer === "here") done({ coords: { latitude: 47, longitude: 15 } });
      else fail({ code: answer });
    },
  );
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
  return getCurrentPosition;
}

// The reader's own clock counts as soon as the page is there, whatever `now` says.
beforeEach(() => {
  vi.setSystemTime(now);
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "geolocation");
  vi.useRealTimers();
});

describe("PickupPicker", () => {
  it("names each place with its distance, whether it is open and what is there", async () => {
    const { container } = render(<Picker onSearch={() => {}} onLocate={() => {}} />);
    expect(screen.getByRole("radiogroup", { name: "Places to collect from" })).toBeVisible();
    const [first, second, third] = radios();
    expect(first).toHaveAccessibleName(/^Mill Lane, 850 metres, Open until 18:00.* In stock Ready/);
    expect(first).toHaveAccessibleDescription("4 Mill Lane, Graz");
    expect(second).toHaveAccessibleName(/^Station, 1.2 kilometres, Out of stock/);
    expect(second).toHaveAccessibleDescription(/Bahnhofgürtel 1.*8020 Graz/);
    expect(third).toHaveAccessibleName(/^Harbour, 12 kilometres,$/);
    await expectNoA11yViolations(container);
  });

  it("chooses a place, and hands its id to a form", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Order">
        <Picker name="place" onValueChange={onValueChange} defaultValue="harbour" />
        <button type="reset">Reset</button>
      </form>,
    );
    const data = () => new FormData(screen.getByRole<HTMLFormElement>("form")).get("place");
    expect(data()).toBe("harbour");
    await userEvent.click(screen.getByRole("radio", { name: /Mill Lane/ }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("mill");
    expect(data()).toBe("mill");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.getByRole("radio", { name: /Harbour/ })).toBeChecked());
  });

  it("says why a place can't be chosen, and passes it by", async () => {
    render(
      <Picker places={[{ ...mill, disabled: true, note: "Closed for good" }, station, harbour]} />,
    );
    const [first, second, third] = radios();
    expect(first).toHaveAttribute("aria-disabled", "true");
    expect(first).toHaveAccessibleDescription(/Closed for good/);
    expect(second).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(second as HTMLElement);
    expect(second).not.toBeChecked();
    expect(third).not.toHaveAttribute("aria-disabled", "true");
  });

  it("opens and closes by the clocks of the place, also over midnight and on a holiday", () => {
    const at = (moment: string, hours: WeeklyHours) => {
      const html = renderToString(
        <Picker now={moment} hourCycle={24} places={[{ id: "a", name: "A", hours }]} />,
      );
      return html.replace(/<[^>]*>/g, " ");
    };
    // 18:30 in Vienna is still the morning in New York.
    expect(at("2026-12-28T17:30:00Z", day)).toContain("Closed, opens tomorrow at 09:00");
    expect(at("2026-12-28T17:30:00Z", { ...day, timeZone: "America/New_York" })).toContain(
      "Open until 18:00",
    );
    const night = { ...day, week: days({ start: "18:00", end: "02:00" }) };
    expect(at("2026-12-28T00:15:00Z", night)).toContain("Open until 02:00");
    expect(at("2026-12-28T01:15:00Z", night)).toContain("Closed, opens at 18:00");
    const holiday = { ...day, overrides: [{ date: "2026-12-28", spans: [], label: "Holiday" }] };
    expect(at(now, holiday)).toContain("Closed, opens tomorrow at 09:00");
  });

  it("folds out the hours without choosing the place", async () => {
    render(<Picker />);
    const button = screen.getByRole("button", { name: "Opening hours Mill Lane," });
    await userEvent.click(button);
    expect(await screen.findByRole("table", { name: "Opening hours" })).toBeVisible();
    expect(radios()[0]).not.toBeChecked();
    await userEvent.keyboard("{ArrowDown}");
    expect(button).toHaveFocus();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });

  it.each([
    ["en-US", undefined, ["0.5 mi", "0.8 mi", "7.7 mi"]],
    ["en-GB", undefined, ["0.5 mi", "0.8 mi", "7.7 mi"]],
    ["de-AT", undefined, ["850 m", "1,2 km", "12 km"]],
    ["de-AT", "mi", ["0,5 mi", "0,8 mi", "7,7 mi"]],
    ["en-US", "km", ["850 m", "1.2 km", "12 km"]],
  ] as const)("writes distances for %s with %s", (locale, units, expected) => {
    render(<Picker locale={locale} units={units ?? "auto"} />);
    const written = [
      ...document.querySelectorAll("[data-slot=pickup-picker-distance] > [aria-hidden]"),
    ].map((each) => each.textContent?.replace(/\s/g, " "));
    expect(written).toEqual(expected);
  });

  it("writes a short way in feet or yards where people use miles", () => {
    const near = [{ id: "a", name: "A", distance: 100 }];
    const { rerender } = render(<Picker places={near} locale="en-US" units="auto" />);
    expect(row("a")).toHaveTextContent("330 ft");
    rerender(<Picker places={near} units="auto" />);
    expect(row("a")).toHaveTextContent("110 yd");
  });

  it("says nothing of a distance that a server doesn't know", () => {
    const place = JSON.parse('{ "id": "a", "name": "A", "distance": null }') as PickupPlace;
    render(<Picker places={[place]} />);
    expect(document.querySelector("[data-slot=pickup-picker-distance]")).toBeNull();
  });

  it("says when it can be collected, by the calendar of the place", () => {
    const ready = (readyAt: string, timeZone = "Europe/Vienna") => {
      const { unmount } = render(
        <Picker
          places={[{ id: "a", name: "A", readyAt, hours: { ...day, timeZone } }]}
          hourCycle={24}
        />,
      );
      const text = document.querySelector("[data-slot=pickup-picker-ready]")?.textContent;
      unmount();
      return text;
    };
    vi.useFakeTimers({ now: new Date(now) });
    expect(ready("2026-12-28T16:00")).toBe("Ready today from 16:00");
    expect(ready("2026-12-29")).toBe("Ready tomorrow");
    expect(ready("2026-12-31")).toBe("Ready on Thursday");
    expect(ready("2027-01-11")).toBe("Ready on Monday 11 January");
    // It is the next day there.
    expect(ready("2026-12-29", "Pacific/Kiritimati")).toBe("Ready today");
  });
});

describe("the search", () => {
  it("shows that it is looking, keeps the chosen place and says how many it found", async () => {
    let answer: () => void = () => {};
    const onSearch = vi.fn(() => new Promise<void>((resolve) => (answer = resolve)));
    const { rerender } = render(<Picker onSearch={onSearch} defaultValue="mill" />);
    const field = screen.getByRole("searchbox", { name: "Town or postcode" });
    await userEvent.type(field, "Linz{Enter}");
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("Linz", expect.any(AbortSignal));
    // The old places aren't those of the new town.
    expect(radios()).toHaveLength(1);
    expect(radios()[0]).toBeChecked();
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-busy", "true");

    rerender(<Picker onSearch={onSearch} defaultValue="mill" places={[harbour]} />);
    await act(async () => answer());
    expect(radios()).toHaveLength(2);
    expect(radios()[0]).toBeChecked();
    const kept = row("mill") as HTMLElement;
    expect(within(kept).getByText("Your choice so far")).toBeVisible();
    // It was so far from the other town.
    expect(kept).not.toHaveTextContent("850");
    await waitFor(() => expect(screen.getByText("1 place found")).toBeInTheDocument());
  });

  it("aborts the search before, and doesn't send the form around it", async () => {
    const signals: AbortSignal[] = [];
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Picker
          onSearch={(_, signal) => {
            signals.push(signal);
            return new Promise(() => {});
          }}
        />
      </form>,
    );
    const field = screen.getByRole("searchbox");
    await userEvent.type(field, "Gra{Enter}z{Enter}");
    expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("says that it failed, and tries again", async () => {
    const onSearch = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(null);
    render(<Picker onSearch={onSearch} />);
    await userEvent.type(screen.getByRole("searchbox"), "Graz{Enter}");
    await screen.findByRole("button", { name: "Try again" });
    expect(screen.queryByRole("radio")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onSearch).toHaveBeenLastCalledWith("Graz", expect.any(AbortSignal));
    await waitFor(() => expect(radios()).toHaveLength(3));
  });

  it("tells a start without places from a town without any", async () => {
    render(<Picker places={[]} onSearch={() => {}} />);
    expect(screen.getByText(/Look for a town/)).toBeVisible();
    await userEvent.type(screen.getByRole("searchbox"), "Atlantis{Enter}");
    expect(screen.getByText(/Nothing near there/)).toBeVisible();
    await userEvent.clear(screen.getByRole("searchbox"));
    expect(screen.getByText(/Look for a town/)).toBeVisible();
  });

  it("asks for the position only on a press", async () => {
    const getCurrentPosition = stubPosition("here");
    const onLocate = vi.fn();
    render(<Picker onSearch={() => {}} onLocate={onLocate} />);
    expect(getCurrentPosition).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("searchbox"), "Graz");
    await userEvent.click(screen.getByRole("button", { name: "Near me" }));
    expect(getCurrentPosition).toHaveBeenCalledOnce();
    expect(onLocate).toHaveBeenCalledExactlyOnceWith(
      { latitude: 47, longitude: 15 },
      expect.any(AbortSignal),
    );
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it.each([
    [1, /isn't shared/],
    [2, /couldn't be found/],
  ] as const)("leads back to the field when there is no position (%s)", async (code, text) => {
    stubPosition(code);
    const onLocate = vi.fn();
    render(<Picker onSearch={() => {}} onLocate={onLocate} />);
    await userEvent.click(screen.getByRole("button", { name: "Near me" }));
    expect(screen.getByText(text)).toBeVisible();
    expect(onLocate).not.toHaveBeenCalled();
    expect(radios()).toHaveLength(3);
    await userEvent.type(screen.getByRole("searchbox"), "Graz{Enter}");
    expect(screen.queryByText(text)).toBeNull();
  });
});

describe("a position that comes late", () => {
  it("is dropped once somebody types a town, or leaves", async () => {
    const answers: (() => void)[] = [];
    stubPosition("here").mockImplementation((done) => {
      answers.push(() => done({ coords: { latitude: 47, longitude: 15 } }));
    });
    const onLocate = vi.fn();
    render(<Picker onSearch={() => {}} onLocate={onLocate} />);
    const button = screen.getByRole("button", { name: "Near me" });
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.type(screen.getByRole("searchbox"), "Graz");
    expect(button).not.toHaveAttribute("aria-busy");
    act(() => answers[0]?.());
    expect(onLocate).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toHaveValue("Graz");
  });
});

describe("PickupPickerList", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, name: `Place ${i}` }));

  it("shows the first ones and the chosen one, then all, and moves the focus on", async () => {
    render(
      <Picker places={many} defaultValue="p25">
        <PickupPickerList limit={5} />
      </Picker>,
    );
    expect(radios()).toHaveLength(6);
    expect(screen.queryByText("Your choice so far")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Show all 30 places" }));
    expect(radios()).toHaveLength(30);
    expect(radios()[5]).toHaveFocus();
    expect(radios()[25]).toBeChecked();
  });

  it("draws a place with more in it", () => {
    render(
      <Picker>
        <PickupPickerList>
          {(place) => <PickupPickerItem place={place}>Lift to {place.name}</PickupPickerItem>}
        </PickupPickerList>
      </Picker>,
    );
    expect(row("harbour")).toHaveTextContent("Lift to Harbour");
  });

  it("leaves the arrows to what the page puts in a row", async () => {
    render(
      <Picker>
        <PickupPickerList>
          {(place) => (
            <PickupPickerItem place={place}>
              <button type="button">Way to {place.name}</button>
            </PickupPickerItem>
          )}
        </PickupPickerList>
      </Picker>,
    );
    const way = screen.getByRole("button", { name: "Way to Harbour" });
    act(() => way.focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(way).toHaveFocus();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });
});

describe("PickupPickerMap", () => {
  it("shares the choice with the list, can be skipped, and is switched to on a phone", async () => {
    const { container } = render(
      <Picker>
        <PickupPickerSearch />
        <PickupPickerList />
        <PickupPickerMap>
          {({ places, value, onValueChange }) =>
            places.map(({ id }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === value}
                onClick={() => onValueChange(id)}
              >
                Pin {id}
              </button>
            ))
          }
        </PickupPickerMap>
      </Picker>,
    );
    const pin = screen.getByRole("button", { name: "Pin harbour" });
    await userEvent.click(pin);
    expect(screen.getByRole("radio", { name: /Harbour/ })).toBeChecked();
    expect(pin).toHaveFocus();
    expect(pin).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Skip the map" }));
    expect(document.activeElement).toHaveAttribute("data-slot", "pickup-picker-map-end");
    await userEvent.click(screen.getByRole("radio", { name: "Map" }));
    expect(document.querySelector("[data-slot=pickup-picker-list]")).toHaveClass("@max-2xl:hidden");
    await expectNoA11yViolations(container);
  });

  const Pins = (
    <PickupPickerMap>
      {({ places, onValueChange }) =>
        places.map(({ id }) => (
          <button key={id} type="button" onClick={() => onValueChange(id)}>
            Pin {id}
          </button>
        ))
      }
    </PickupPickerMap>
  );

  it("doesn't choose a place that can't be chosen in the list", async () => {
    const onValueChange = vi.fn();
    render(
      <Picker onValueChange={onValueChange}>
        <PickupPickerList />
        {Pins}
      </Picker>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Pin station" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("gives each place an id of its own in a Field", () => {
    const { container } = render(
      <Field name="place">
        <Picker />
      </Field>,
    );
    const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("gives the Field around it the place, and not whether the list or the map shows", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="place">
          <Picker required>
            <PickupPickerList />
            {Pins}
          </Picker>
          <FieldError match="valueMissing">Choose a place.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Choose a place.")).toBeVisible();
    expect(onFormSubmit).not.toHaveBeenCalled();
    for (const place of [mill, harbour]) {
      expect(row(place.id)?.querySelector("[role=radio]")).toHaveAttribute("aria-invalid", "true");
    }
    await userEvent.click(screen.getByRole("button", { name: "Pin harbour" }));
    await userEvent.click(screen.getByRole("radio", { name: "Map" }));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ place: "harbour" });
  });
});

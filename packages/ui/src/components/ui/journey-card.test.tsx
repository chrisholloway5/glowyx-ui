import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { JourneyCard, type JourneyCardLeg, type JourneyCardProps } from "./journey-card.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const day: JourneyCardLeg = {
  mode: "train",
  line: "RJX 42",
  carrier: "Alpine Rail",
  from: "Vienna",
  to: "Linz",
  leaves: "2026-12-24T21:10:00+01:00",
  arrives: "2026-12-24T22:25:00+01:00",
  fromDetail: "Platform 4",
};
const night: JourneyCardLeg = {
  mode: "train",
  line: "NJ 490",
  from: "Linz",
  to: "Hamburg",
  leaves: "2026-12-24T22:50:00+01:00",
  arrives: "2026-12-25T08:25:00+01:00",
  note: "Seat reservation needed",
};

const card = (props: Partial<JourneyCardProps> = {}) => (
  <JourneyCard legs={[day, night]} price="49.90" currency="EUR" locale="en-GB" {...props} />
);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot=journey-card-${name}]`),
];
const texts = (name: string) =>
  slots(name).map((each) => each.textContent?.replaceAll("\u00a0", " "));
const heading = () =>
  screen.getByRole("heading", { level: 3 }).textContent?.replaceAll("\u00a0", " ");
/** Both words are in the page here, since jsdom has none of the classes: the hidden one is hidden in a browser. */
const chooser = () => screen.getByRole("button", { name: /^Choose/ });
const openDetails = () => fireEvent.click(screen.getByRole("button", { name: "Details" }));

describe("the journey", () => {
  it("is said in one sentence, with the day it arrives on", () => {
    render(card());
    expect(heading()).toBe(
      "Vienna to Hamburg, 21:10 to 08:25 the next day, 11 hours 15 minutes, 1 change",
    );
    expect(screen.getByRole("article", { name: /^Vienna to Hamburg/ })).toBeInTheDocument();
    expect(texts("days")).toEqual(["+1"]);
    expect(texts("changes")).toEqual(["1 change"]);
    expect(texts("price")).toEqual(["€49.90"]);
  });

  it("shows the clocks of each place", () => {
    render(
      card({
        legs: [
          {
            ...{ mode: "plane", from: "London", to: "New York" },
            leaves: "2026-12-24T10:00:00Z",
            arrives: "2026-12-24T18:05:00Z",
            fromZone: "Europe/London",
            toZone: "America/New_York",
          },
        ],
        locale: "en-US",
      }),
    );
    expect(heading()).toBe("London to New York, 10:00 AM to 1:05 PM, 8 hours 5 minutes, direct");
    expect(texts("days")).toEqual([]);
  });

  it("warns in development of a time in UTC without a zone", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const legs = [{ ...day, leaves: "2026-12-24T20:10:00Z" }];
    render(card({ legs }));
    render(card({ legs }));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("fromZone");
  });

  it("draws nothing without a leg", () => {
    const { container } = render(card({ legs: [] }));
    expect(container).toBeEmptyDOMElement();
  });

  it("writes the days where you ask for them, and says the first in the sentence", () => {
    render(card({ showDate: true }));
    expect(texts("day")).toEqual(["Thu 24 Dec", "Fri 25 Dec"]);
    expect(heading()).toMatch(
      /^Vienna to Hamburg, Thursday 24 December, 21:10 to 08:25 the next day, /,
    );
  });

  it("keeps a time together in a page that is read from the right", () => {
    render(card({ locale: "en-US", showDate: true, legs: [{ ...day, delay: 5 }, night] }));
    // Without it "9:10 PM" turns into "PM 9:10" there, and "11 hr 15 min" into "hr 15 min 11".
    for (const name of ["expected", "planned", "day", "days", "length", "changes"])
      for (const each of slots(name))
        expect(each.closest("bdi") ?? each.querySelector("bdi")).not.toBeNull();
  });

  it("takes a walk between two stations for no change of its own", () => {
    const walk: JourneyCardLeg = {
      ...{ mode: "walk", from: "Linz", to: "Linz West" },
      leaves: "2026-12-24T22:25:00+01:00",
      arrives: "2026-12-24T22:33:00+01:00",
    };
    render(card({ legs: [day, walk, { ...night, from: "Linz West" }], defaultOpen: true }));
    expect(heading()).toMatch(/, 1 change$/);
    expect(slots("change-dot")).toHaveLength(1);
    expect(texts("change-text")).toEqual(["Change in Linz West, 17 minutes"]);
    expect(texts("problem")).toEqual([]);
    expect(texts("mode")).toEqual(["Train RJX 42", "Walk", "Train NJ 490"]);
  });
});

describe("the details", () => {
  it("lists each leg and each change", () => {
    render(card());
    expect(screen.queryByRole("list")).toBeNull();
    openDetails();
    const [first, change, second] = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(first).toHaveTextContent("21:10 Vienna · Platform 4");
    expect(first).toHaveTextContent("Train · RJX 42 · Alpine Rail · 1 hr 15 min");
    expect(change).toHaveTextContent("Change in Linz, 25 minutes");
    expect(change).toHaveAttribute("data-state", "fine");
    expect(second).toHaveTextContent("Seat reservation needed");
  });

  it("names both stations where a change is between two", () => {
    render(card({ legs: [day, { ...night, from: "Linz West" }], defaultOpen: true }));
    expect(texts("change-text")).toEqual(["Change from Linz to Linz West, 25 minutes"]);
  });

  it("are yours to hold", () => {
    const onOpenChange = vi.fn();
    render(card({ open: false, onOpenChange }));
    openDetails();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("what goes wrong", () => {
  it("keeps the old time beside the new one, and says how late it is", () => {
    render(card({ legs: [{ ...day, delay: 15 }, night], defaultOpen: true }));
    expect(heading()).toContain(
      "21:25 to 08:25 the next day, 11 hours, 1 change, leaves 15 minutes late",
    );
    expect(texts("planned")).toEqual(["instead of 21:10", "instead of 21:10", "instead of 22:25"]);
    expect(texts("problem")).toEqual([]);
  });

  it("says in sight that there is little time, or none", () => {
    const { rerender } = render(card({ legs: [{ ...day, delay: 20 }, night] }));
    expect(texts("problem")).toEqual(["Little time to change"]);
    rerender(card({ legs: [{ ...day, delay: 26 }, night], defaultOpen: true }));
    expect(texts("problem")).toEqual(["Too late for the next one"]);
    openDetails();
    expect(texts("change-text")).toEqual(["Change in Linz, 0 minutes"]);
    expect(texts("warning")).toEqual(["Too late for the next one"]);
    rerender(card({ tightBelow: 30 }));
    expect(texts("problem")).toEqual(["Little time to change"]);
  });

  it("can't be chosen when a part of it is cancelled", () => {
    render(
      card({
        legs: [day, { ...night, cancelled: true }],
        onSelectedChange: () => {},
        defaultOpen: true,
      }),
    );
    expect(heading()).toMatch(/, cancelled$/);
    expect(chooser()).toBeDisabled();
    expect(texts("leg-cancelled")).toEqual(["Cancelled"]);
  });
});

describe("choosing", () => {
  it("has a button where you listen, and says which one is chosen", () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(card({ onSelectedChange, badges: ["Cheapest"] }));
    const button = chooser();
    expect(button).toHaveAccessibleDescription(/^Vienna to Hamburg/);
    expect(texts("badges")).toEqual(["Cheapest"]);
    fireEvent.click(button);
    expect(onSelectedChange).toHaveBeenCalledWith(true);
    rerender(card({ onSelectedChange, selected: true }));
    // The badge stays away, so that nothing below it moves.
    expect(texts("badges")).toEqual([]);
    expect(slots("choose-word")[0]).toHaveClass("invisible");
    expect(slots("chosen-word")[0]).not.toHaveClass("invisible");
    fireEvent.click(button);
    expect(onSelectedChange).toHaveBeenLastCalledWith(false);
    rerender(card({ selected: true }));
    expect(texts("badges")).toEqual(["Chosen"]);
    expect(button).not.toBeInTheDocument();
  });

  it("isn't possible when it is sold out", () => {
    const onSelectedChange = vi.fn();
    render(card({ onSelectedChange, soldOut: true }));
    fireEvent.click(chooser());
    expect(onSelectedChange).not.toHaveBeenCalled();
    expect(texts("badges")).toEqual(["Sold out"]);
  });
});

it("takes its words in another language", () => {
  render(
    card({
      locale: "de-DE",
      labels: { changes: (count) => `${count}-mal umsteigen`, details: "Einzelheiten" },
    }),
  );
  expect(texts("changes")).toEqual(["1-mal umsteigen"]);
  expect(texts("length")).toEqual(["11 Std., 15 Min."]);
  expect(screen.getByRole("button", { name: "Einzelheiten" })).toBeVisible();
});

it("hands on its ref, its classes and its attributes", () => {
  const ref = createRef<HTMLElement>();
  render(card({ ref, className: "max-w-xs", id: "one" } as never));
  expect(ref.current).toBe(screen.getByRole("article"));
  expect(ref.current).toHaveClass("max-w-xs");
  expect(ref.current).toHaveAttribute("id", "one");
});

it("wakes up without a complaint", () => {
  const complain = vi.spyOn(console, "error").mockImplementation(() => {});
  const page = <StrictMode>{card({ defaultOpen: true })}</StrictMode>;
  const host = document.createElement("div");
  host.innerHTML = renderToString(page);
  expect(host).toHaveTextContent("Change in Linz");
  act(() => {
    hydrateRoot(host, page);
  });
  expect(complain).not.toHaveBeenCalled();
});

it("has nothing that axe complains about", async () => {
  const { container } = render(
    <>
      {card({
        legs: [{ ...day, delay: 20 }, night],
        defaultOpen: true,
        onSelectedChange: () => {},
      })}
      {card({ selected: true, badges: ["Fastest"], priceNote: "2nd class, 1 adult" })}
      {card({ soldOut: true, density: "compact", showDate: true })}
    </>,
  );
  await expectNoA11yViolations(container);
});

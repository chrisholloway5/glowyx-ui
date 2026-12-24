import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  type ComponentProps,
  type ComponentPropsWithoutRef,
  createRef,
  forwardRef,
  StrictMode,
} from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import {
  DeliveryTracker,
  DeliveryTrackerEvent,
  DeliveryTrackerEvents,
  DeliveryTrackerHeader,
  DeliveryTrackerStep,
  DeliveryTrackerSteps,
} from "./delivery-tracker.js";

const steps = [
  { id: "ordered", label: "Ordered", at: "2027-01-04" },
  { id: "packed", label: "Packed", at: "2027-01-05T09:10+01:00" },
  { id: "way", label: "On its way" },
  { id: "door", label: "Delivered" },
];

/** In English, for a reader in London, whatever machine this is. */
const Tracker = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof DeliveryTracker>>(
  function Tracker(props, ref) {
    return (
      <DateSettingsProvider timeZone="Europe/London" hourCycle={24}>
        <DeliveryTracker ref={ref} locale="en-GB" steps={steps} {...props} />
      </DateSettingsProvider>
    );
  },
);
const items = () => screen.getAllByRole("listitem");
const said = () => items().map((item) => item.dataset.status);
const text = () => document.body.textContent?.replaceAll("\u00a0", " ") ?? "";

let warned: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warned = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DeliveryTrackerSteps", () => {
  it("marks the current step, and tells each state in words", async () => {
    const { container } = render(<Tracker current="way" />);
    expect(screen.getByRole("list", { name: "Delivery progress" }).tagName).toBe("OL");
    expect(said()).toEqual(["done", "done", "current", "upcoming"]);
    expect(items().map((item) => item.getAttribute("aria-current"))).toEqual([
      null,
      null,
      "step",
      null,
    ]);
    expect(items()[0]).toHaveTextContent(/^Ordered, Done4 Jan$/);
    expect(items()[2]).toHaveTextContent(/^On its way, Now$/);
    expect(items()[3]).toHaveTextContent(/^Delivered, Not yet$/);
    await expectNoA11yViolations(container);
  });

  it("has everything done and no current step with null", () => {
    render(<Tracker current={null} />);
    expect(new Set(said())).toEqual(new Set(["done"]));
    expect(document.querySelector("[aria-current]")).toBeNull();
  });

  it("keeps a state of a step's own", () => {
    const own = [
      ...steps.slice(0, 2),
      { id: "customs", label: "Customs", status: "skipped" as const },
      { id: "try", label: "Not delivered", status: "failed" as const, detail: "Nobody was in." },
      { id: "again", label: "Second try" },
    ];
    render(<Tracker steps={own} current="try" />);
    expect(said()).toEqual(["done", "done", "skipped", "failed", "upcoming"]);
    expect(items()[2]).toHaveTextContent("Customs, Not needed");
    expect(items()[3]).toHaveTextContent("Not delivered, FailedNobody was in.");
    expect(items()[3]).toHaveAttribute("aria-current", "step");
  });

  it("marks a step as current whose own status says so", () => {
    render(<Tracker steps={[{ id: "a", label: "Baked", status: "current" }]} />);
    expect(items()[0]).toHaveAttribute("aria-current", "step");
  });

  it("gives a bar no segment for a step that is left out", () => {
    render(
      <Tracker variant="bar">
        <DeliveryTrackerSteps>
          <DeliveryTrackerStep status="done" label="Baked" />
          {false}
          <DeliveryTrackerStep label="At your door" />
        </DeliveryTrackerSteps>
      </Tracker>,
    );
    expect(screen.getByRole("list").style.gridTemplateColumns).toContain("repeat(2,");
  });

  it("warns of an unknown current and marks nothing as done", () => {
    render(<Tracker current="lost" />);
    expect(new Set(said())).toEqual(new Set(["upcoming"]));
    expect(warned).toHaveBeenCalledWith(expect.stringContaining('has no step "lost"'));
  });

  it("says a change once, and nothing at the start", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <StrictMode>
        <Tracker current="packed" />
      </StrictMode>,
    );
    const region = () => screen.getByRole("status").textContent;
    act(() => vi.advanceTimersByTime(1000));
    expect(region()).toBe("");
    const next = [...steps, { id: "back", label: "Going back" }];
    rerender(
      <StrictMode>
        <Tracker current="way" />
      </StrictMode>,
    );
    act(() => vi.advanceTimersByTime(1000));
    expect(region()).toBe("On its way: Now");
    // A step that wasn't there before.
    rerender(
      <StrictMode>
        <Tracker steps={next} current="back" />
      </StrictMode>,
    );
    act(() => vi.advanceTimersByTime(1000));
    expect(region()).toBe("Going back: Now");
  });

  it("takes steps written by hand", () => {
    render(
      <Tracker>
        <DeliveryTrackerSteps>
          <DeliveryTrackerStep status="done" label="Baked" />
          <DeliveryTrackerStep status="current" label="On the bike" />
          <DeliveryTrackerStep label="At your door" />
        </DeliveryTrackerSteps>
      </Tracker>,
    );
    expect(said()).toEqual(["done", "current", "upcoming"]);
    expect(items()[1]).toHaveAttribute("aria-current", "step");
  });
});

describe("times", () => {
  it("keeps the local hour of an offset with timeZone place", () => {
    const at = [{ id: "a", label: "Leipzig", at: "2026-12-22T14:02+01:00" }];
    const { rerender } = render(<Tracker steps={at} />);
    expect(text()).toContain("22 Dec, 14:02 GMT+1");
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-22T13:02:00.000Z");
    rerender(<Tracker steps={at} timeZone="Asia/Tokyo" />);
    expect(text()).toContain("22 Dec, 22:02 GMT+9");
    rerender(<Tracker steps={at} timeZone="Europe/London" />);
    expect(text()).toMatch(/22 Dec, 13:02$/);
    // Without an offset it is the reader's own clock.
    rerender(<Tracker steps={[{ id: "a", label: "x", at: new Date("2026-12-22T13:02Z") }]} />);
    expect(text()).toMatch(/22 Dec, 13:02$/);
  });

  it("leaves out what is no time, and says so", () => {
    render(<Tracker steps={[{ id: "a", label: "Packed", at: "tomorrow" }]} />);
    expect(items()[0]).toHaveTextContent(/^Packed, Not yet$/);
    expect(warned).toHaveBeenCalledWith(expect.stringContaining('"tomorrow"'));
  });
});

const Header = (props: ComponentProps<typeof DeliveryTrackerHeader>) => (
  <Tracker>
    <DeliveryTrackerHeader {...props} />
  </Tracker>
);

describe("DeliveryTrackerHeader", () => {
  const title = () => screen.getByRole("heading", { level: 3 });

  it("says the day in words", () => {
    const { rerender } = render(<Header arrives="2027-01-05" />);
    expect(title()).toHaveTextContent("Arrives Tuesday 5 January");
    rerender(<Header arrives={["2027-01-05", "2027-01-07"]} />);
    expect(title()).toHaveTextContent(/^Arrives Tue,? 5 Jan – Thu,? 7 Jan$/);
    // A line may end behind the dash, not within a day.
    expect(title().textContent).toMatch(/5\u00a0Jan – Thu/);
    rerender(<Header headline="Out for delivery" arrives="2027-01-05" />);
    expect(title()).toHaveTextContent(/^Out for delivery$/);
    expect(text()).toContain("Arrives Tuesday 5 January");
  });

  it("links the number and offers to copy it", () => {
    render(<Header carrier="Parcel post" trackingNumber="GX 4471" href="https://example.com/t" />);
    expect(screen.getByRole("link", { name: "GX 4471" })).toHaveAttribute(
      "href",
      "https://example.com/t",
    );
    expect(screen.getByRole("button", { name: "Copy tracking number" })).toBeVisible();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

const events = [
  { at: "2027-01-04T08:00+01:00", label: "Picked up" },
  { at: "2027-01-05T14:02+01:00", label: "Sorted", place: "Leipzig" },
  { at: "2027-01-05T14:02+01:00", label: "Loaded" },
  { at: "2027-01-05T19:30+01:00", label: "Left the depot" },
  { at: "2027-01-05T06:00+01:00", label: "Reached the depot" },
];
const Events = (props: ComponentProps<typeof DeliveryTrackerEvents>) => (
  <Tracker>
    <DeliveryTrackerEvents events={events} {...props} />
  </Tracker>
);

describe("DeliveryTrackerEvents", () => {
  const labels = () =>
    [...document.querySelectorAll("[data-slot=delivery-tracker-event-label]")].map(
      (label) => label.textContent,
    );

  it("sorts them newest first and keeps ties", () => {
    render(<Events maxVisible={10} />);
    expect(labels()).toEqual([
      "Left the depot",
      "Sorted",
      "Loaded",
      "Reached the depot",
      "Picked up",
    ]);
    expect(screen.getAllByRole("list").map((list) => list.getAttribute("aria-labelledby"))).toEqual(
      [expect.any(String), expect.any(String)],
    );
    expect(screen.getByRole("list", { name: "Tuesday 5 January" })).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("folds the rest, and writes no day twice", async () => {
    const { container } = render(<Events />);
    expect(labels()).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Show 2 more" }));
    await waitFor(() => expect(labels()).toHaveLength(5));
    expect(screen.getAllByText("Tuesday 5 January")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Show fewer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expectNoA11yViolations(container);
  });

  it("gives each heading an id of its own when a day comes twice", () => {
    // In Tokyo it was the 6th already, between two scans in Leipzig on the 5th.
    const travelled = [
      { at: "2027-01-05T18:00+01:00", label: "C" },
      { at: "2027-01-06T01:00+09:00", label: "B" },
      { at: "2027-01-05T14:00+01:00", label: "A" },
    ];
    render(<Events events={travelled} />);
    const ids = [...document.querySelectorAll("[data-slot=delivery-tracker-date]")].map(
      ({ id }) => id,
    );
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it("says when there are none, and takes some written by hand", () => {
    const { rerender } = render(<Events events={[]} />);
    expect(text()).toContain("No scans yet");
    rerender(
      <Events>
        <DeliveryTrackerEvent at="2027-01-05T14:02+00:00" label="Sorted" />
      </Events>,
    );
    expect(text()).toContain("5 Jan, 14:02Sorted");
  });
});

it("renders on a server and takes a ref, classes and attributes", () => {
  const ref = createRef<HTMLDivElement>();
  expect(renderToString(<Tracker current="way" />)).toContain('data-orientation="vertical"');
  render(<Tracker ref={ref} className="max-w-md" id="parcel" orientation="horizontal" />);
  expect(ref.current).toHaveClass("max-w-md");
  expect(ref.current).toHaveAttribute("id", "parcel");
  expect(screen.getByRole("list")).toHaveAttribute("data-orientation", "horizontal");
});

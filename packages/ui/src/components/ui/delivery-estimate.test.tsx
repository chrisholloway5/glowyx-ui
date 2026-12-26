import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  DeliveryEstimate,
  DeliveryEstimateForm,
  type DeliveryEstimateProps,
} from "./delivery-estimate.js";

/** Monday 4 January 2027, 10:48 in Vienna. */
const NOW = "2027-01-04T10:48:00+01:00";
const TWO = "2027-01-04T14:00:00+01:00";
const HOUR = 3_600_000;

const base: DeliveryEstimateProps = { locale: "en-IE", timeZone: "Europe/Vienna", currency: "EUR" };
const estimate = (props: DeliveryEstimateProps) => <DeliveryEstimate {...base} {...props} />;

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
/** What a screen reader reads of it. */
const read = (name = "delivery-estimate-body") => {
  const copy = slot(name)?.cloneNode(true) as HTMLElement | undefined;
  for (const hidden of copy?.querySelectorAll("[aria-hidden=true], .invisible") ?? []) {
    hidden.remove();
  }
  return copy?.textContent?.replace(/\s+/g, " ").trim();
};
/** What can be seen of it. */
const seen = (name = "delivery-estimate-body") => {
  const copy = slot(name)?.cloneNode(true) as HTMLElement | undefined;
  for (const hidden of copy?.querySelectorAll(".sr-only, .invisible") ?? []) hidden.remove();
  return copy?.textContent?.replace(/\s+/g, " ").trim();
};
const said = () => slot("announcer")?.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(NOW) });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the day", () => {
  it("is written with its weekday, and in machine form", () => {
    render(estimate({ arrives: "2027-01-07" }));
    expect(seen()).toBe("Arrives Thursday, 7 January");
    expect(slot("delivery-estimate-day")?.querySelector("time")).toHaveAttribute(
      "datetime",
      "2027-01-07",
    );
  });

  it("is today or tomorrow where it is delivered, and changes at midnight there", async () => {
    render(estimate({ arrives: "2027-01-05" }));
    expect(seen()).toBe("Arrives tomorrow, 5 January");
    await pass(13 * HOUR + 12 * 60_000 - 1);
    expect(seen()).toBe("Arrives tomorrow, 5 January");
    await pass(1);
    expect(seen()).toBe("Arrives today, 5 January");
  });

  it("is read in the given zone when it is a moment", () => {
    const arrives = new Date("2027-01-07T23:30:00Z");
    const { rerender } = render(estimate({ arrives }));
    expect(seen()).toBe("Arrives Friday, 8 January");
    rerender(estimate({ arrives, timeZone: "America/New_York" }));
    expect(seen()).toBe("Arrives Thursday, 7 January");
  });

  it("can be several, which a screen reader reads in full", () => {
    render(estimate({ arrives: ["2027-01-07", "2027-01-11"] }));
    expect(seen()).toBe("Arrives 7–11 January");
    expect(read()).toBe("Arrives Thursday, 7 January to Monday, 11 January");
  });

  it("can be words of your own, and be written in another language", () => {
    const { rerender } = render(estimate({ arrivesText: "Ready to collect in two hours" }));
    expect(seen()).toBe("Ready to collect in two hours");
    rerender(
      estimate({
        locale: "de-AT",
        arrives: "2027-01-07",
        labels: { arrives: (day) => `Kommt am ${day} an` },
      }),
    );
    expect(seen()).toBe("Kommt am Donnerstag, 7. Jänner an");
    expect(slot("delivery-estimate-day")?.querySelector("time")).toHaveTextContent(
      /^Donnerstag, 7. Jänner$/,
    );
  });
});

describe("the time left", () => {
  it("is counted by full minutes, and read in full", async () => {
    render(estimate({ arrives: "2027-01-05", orderBy: TWO }));
    expect(seen()).toBe("Arrives tomorrow, 5 January · Order within 3 hrs 12 mins");
    expect(read()).toBe("Arrives tomorrow, 5 January Order within 3 hours 12 minutes");
    expect(slot("delivery-estimate-left")?.querySelector("time")).toHaveAttribute(
      "datetime",
      "PT3H12M",
    );
    // A timer for the page is never shorter than a frame.
    await pass(16);
    expect(seen()).toContain("3 hrs 11 mins");
    await pass(60_000);
    expect(seen()).toContain("3 hrs 10 mins");
  });

  it("is no longer calm in the last hour", async () => {
    render(estimate({ arrives: "2027-01-05", orderBy: TWO }));
    const time = () => slot("delivery-estimate-left")?.querySelector("time");
    expect(time()).toHaveClass("text-success");
    await pass(2 * HOUR + 12 * 60_000);
    expect(seen()).toContain("Order within 1 hr");
    expect(time()).not.toHaveClass("text-success");
  });

  it("names the weekday and the hour with more than a day to go", async () => {
    vi.setSystemTime(Date.parse("2027-01-02T10:00:00+01:00"));
    const { rerender } = render(estimate({ arrives: "2027-01-05", orderBy: TWO }));
    expect(seen()).toBe("Arrives Tuesday, 5 January · Order by Monday 14:00");
    await pass(28 * HOUR);
    expect(seen()).toContain("Order by Monday 14:00");
    await pass(1);
    expect(seen()).toContain("Order within 23 hrs 59 mins");
    rerender(estimate({ arrives: "2027-01-15", orderBy: "2027-01-14T13:00:00Z" }));
    expect(seen()).toBe("Arrives Friday, 15 January · Order by Thursday, 14 January at 14:00");
  });

  it("follows the given time, and not a clock that is wrong", async () => {
    vi.setSystemTime(Date.parse("2027-01-04T18:30:00+01:00"));
    // Each test with a time of its own, as the page remembers when one came.
    const now = "2027-01-04T10:47:59+01:00";
    const { rerender } = render(estimate({ arrives: "2027-01-05", orderBy: TWO, now }));
    expect(seen()).toBe("Arrives tomorrow, 5 January · Order within 3 hrs 12 mins");
    await pass(HOUR);
    expect(seen()).toContain("Order within 2 hrs 12 mins");
    // Asked anew, the server knows better.
    rerender(estimate({ arrives: "2027-01-05", orderBy: TWO, now: "2027-01-04T12:00:00+01:00" }));
    await pass(0);
    expect(seen()).toContain("Order within 2 hrs");
  });

  it("goes on when it is drawn a second time with the same time of the server", async () => {
    const now = "2027-01-04T10:47:58+01:00";
    const again = estimate({ arrives: "2027-01-05", orderBy: TWO, now });
    const { unmount } = render(again);
    await pass(HOUR);
    // Another tab of the page, and back.
    unmount();
    await pass(HOUR);
    render(<StrictMode>{again}</StrictMode>);
    await pass(0);
    expect(seen()).toContain("Order within 1 hr 12 mins");
  });

  it("is right again when a tab wakes that has slept", async () => {
    render(estimate({ arrives: "2027-01-05", orderBy: TWO }));
    // Timers stand still while a computer sleeps, and the clock goes on.
    vi.setSystemTime(Date.parse(NOW) + 2 * HOUR);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(seen()).toContain("Order within 1 hr 12 mins");
  });
});

describe("when the time is over", () => {
  it("claims no day any more, and asks for new dates once", async () => {
    const expire = vi.fn();
    const props = { arrives: "2027-01-05", orderBy: TWO, onExpire: expire } as const;
    const { rerender } = render(<StrictMode>{estimate(props)}</StrictMode>);
    await pass(3 * HOUR + 12 * 60_000 - 1);
    expect(seen()).toContain("Order within 1 min");
    expect(expire).not.toHaveBeenCalled();
    await pass(1);
    expect(expire.mock.calls).toEqual([[0]]);
    expect(read()).toBe("Working out the day");
    expect(slot("skeleton")).not.toBeNull();

    // It never starts over: neither by itself, nor with the same dates written anew.
    await pass(26 * HOUR);
    rerender(<StrictMode>{estimate({ ...props, orderBy: new Date(TWO) })}</StrictMode>);
    await pass(HOUR);
    expect(read()).toBe("Working out the day");
    expect(expire).toHaveBeenCalledTimes(1);

    rerender(
      <StrictMode>
        {estimate({ ...props, arrives: "2027-01-07", orderBy: "2027-01-06T14:00:00+01:00" })}
      </StrictMode>,
    );
    await pass(0);
    expect(seen()).toContain("Arrives");
    expect(seen()).toContain("Order within");
  });

  it("says where the day is shown when nobody brings new dates", async () => {
    render(estimate({ arrives: "2027-01-05", orderBy: TWO, price: 0 }));
    await pass(4 * HOUR);
    expect(seen()).toBe("The day is shown at the checkout · Free delivery");
  });

  it("claims words of the page's own no longer either", async () => {
    render(estimate({ arrivesText: "Ready to collect today", orderBy: TWO }));
    expect(seen()).toBe("Ready to collect today · Order within 3 hrs 12 mins");
    await pass(4 * HOUR);
    expect(seen()).toBe("The day is shown at the checkout");
  });

  it("holds for a day that has passed too, on a page left open", async () => {
    const expire = vi.fn();
    render(estimate({ arrives: "2027-01-04", onExpire: expire }));
    expect(seen()).toBe("Arrives today, 4 January");
    await pass(14 * HOUR);
    expect(read()).toBe("Working out the day");
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it("tells which of several ways it was", async () => {
    const expire = vi.fn();
    render(
      estimate({
        variant: "card",
        onExpire: expire,
        ways: [
          { title: "Standard", arrives: "2027-01-08", price: 0 },
          { title: "Express", arrives: "2027-01-05", orderBy: TWO, price: "9.90" },
        ],
      }),
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await pass(4 * HOUR);
    expect(expire.mock.calls).toEqual([[1]]);
    const [standard, express] = screen.getAllByRole("listitem");
    expect(standard).toHaveTextContent("Arrives Friday, 8 January");
    expect(express).toHaveTextContent("Working out the day");
    expect(express).toHaveTextContent("€9.90");
  });
});

describe("what it costs", () => {
  it("is part of the line, free from 0 and from an amount on", () => {
    const { rerender } = render(estimate({ arrives: "2027-01-07", price: "4.90", freeFrom: 50 }));
    expect(seen()).toBe("Arrives Thursday, 7 January · Delivery €4.90 · Free delivery from €50.00");
    rerender(estimate({ arrives: "2027-01-07", price: "0.00", freeFrom: 50 }));
    expect(seen()).toBe("Arrives Thursday, 7 January · Free delivery");
  });
});

describe("on a server", () => {
  const html = (props: DeliveryEstimateProps) => renderToString(estimate(props));

  it("claims no time left, and holds its place", () => {
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = html({ arrives: "2027-01-05", orderBy: TWO, now: NOW });
    expect(seen()).toBe("Arrives tomorrow, 5 January ·");
    expect(slot("delivery-estimate-end")).toHaveClass("invisible");
    expect(slot("delivery-estimate-end")).toHaveTextContent("Order within 3 hrs 12 mins");
    box.innerHTML = html({ arrives: "2027-01-05", orderBy: TWO });
    expect(seen()).toBe("Arrives Tuesday, 5 January ·");
    expect(slot("delivery-estimate-end")).toHaveClass("invisible");
    box.remove();
  });

  it("wakes without a difference, and shows the time then", async () => {
    const complain = vi.fn();
    const box = document.createElement("div");
    document.body.append(box);
    const element = estimate({ arrives: "2027-01-05", orderBy: TWO, now: NOW });
    box.innerHTML = renderToString(element);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(box, element, { onRecoverableError: complain });
    });
    expect(complain).not.toHaveBeenCalled();
    expect(seen()).toBe("Arrives tomorrow, 5 January · Order within 3 hrs 12 mins");
    act(() => root?.unmount());
    box.remove();
  });
});

/** A page that knows two postcodes. */
function Page({ onAsk, ...props }: DeliveryEstimateProps & { onAsk?: (text: string) => void }) {
  const [place, setPlace] = useState<string | undefined>("1010 Vienna");
  return estimate({
    arrives: place === "8010 Graz" ? "2027-01-07" : "2027-01-05",
    place,
    async onPlaceChange(text) {
      onAsk?.(text);
      await new Promise((done) => setTimeout(done, 300));
      if (text === "0000") throw new Error("offline");
      if (text !== "8010") return { error: "We don't know this postcode." };
      setPlace("8010 Graz");
    },
    ...props,
  });
}

describe("the place", () => {
  const opener = () => screen.getByRole("button", { name: /^Deliver to/ });
  const field = () => screen.getByRole("textbox", { name: "Postcode" });
  const open = async () => {
    fireEvent.click(opener());
    await pass(50);
  };
  const send = async (text: string) => {
    fireEvent.change(field(), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: "Show the day" }));
    await pass(400);
  };

  it("is only text without a way to change it", () => {
    render(estimate({ arrives: "2027-01-05", place: "1010 Vienna" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(seen("delivery-estimate-place")).toBe("Deliver to 1010 Vienna");
  });

  it("opens a form, takes the new one, and says the new day", async () => {
    const ask = vi.fn();
    render(<Page onAsk={ask} />);
    expect(opener()).toHaveAccessibleName("Deliver to 1010 Vienna, change");
    await open();
    expect(screen.getByRole("dialog", { name: "Where to deliver" })).toBeVisible();
    await send(" 8010 ");
    expect(ask.mock.calls).toEqual([["8010"]]);
    await pass(600);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener()).toHaveAccessibleName("Deliver to 8010 Graz, change");
    expect(seen()).toBe("Arrives Thursday, 7 January");
    expect(said()).toBe("Arrives Thursday, 7 January");
    await open();
    expect(field()).toHaveValue("8010");
  });

  it("keeps the form open with what is wrong", async () => {
    render(<Page />);
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Show the day" }));
    await pass(50);
    expect(field()).toHaveAccessibleDescription("Enter a postcode first.");
    await send("9999");
    expect(field()).toHaveAccessibleDescription("We don't know this postcode.");
    await send("0000");
    expect(field()).toHaveAccessibleDescription("That didn't work. Please try again.");
    expect(opener()).toHaveAccessibleName("Deliver to 1010 Vienna, change");
  });

  it("gives up a request once the form is closed", async () => {
    let signal: AbortSignal | undefined;
    render(
      <Page
        onPlaceChange={(_, given) => {
          signal = given;
          return new Promise(() => {});
        }}
      />,
    );
    await open();
    await send("8010");
    expect(signal?.aborted).toBe(false);
    fireEvent.keyDown(field(), { key: "Escape" });
    await pass(400);
    expect(signal?.aborted).toBe(true);
  });

  it("sends nothing that can't be a postcode there, and never the form around it", async () => {
    const [ask, order] = [vi.fn(), vi.fn()];
    render(
      <form onSubmit={order}>
        <Page
          onAsk={ask}
          form={
            <DeliveryEstimateForm
              label="PLZ"
              hint="Four digits, such as 1010"
              pattern="\d{4}"
              patternHint="A postcode here has four digits."
            />
          }
        />
      </form>,
    );
    await open();
    const own = screen.getByRole("textbox", { name: "PLZ" });
    expect(own).toHaveAttribute("inputmode", "numeric");
    fireEvent.change(own, { target: { value: "80101" } });
    fireEvent.submit(own);
    await pass(400);
    expect(own).toHaveAccessibleDescription(
      "Four digits, such as 1010 A postcode here has four digits.",
    );
    fireEvent.change(own, { target: { value: "8010" } });
    fireEvent.submit(own);
    await pass(400);
    expect(ask.mock.calls).toEqual([["8010"]]);
    expect(order).not.toHaveBeenCalled();
  });

  it("is asked for when it isn't known, beside the days there may be", async () => {
    const { rerender } = render(<Page status="unknown" place={undefined} arrives={undefined} />);
    expect(slot("delivery-estimate-body")).toBeNull();
    expect(screen.getByRole("button")).toHaveAccessibleName("Enter your postcode to see the day");
    rerender(<Page status="unknown" place={undefined} arrives={["2027-01-05", "2027-01-08"]} />);
    expect(seen()).toBe("Arrives 5–8 January");
    rerender(estimate({ status: "unknown" }));
    expect(seen()).toBe("The day is shown at the checkout");
  });
});

describe("where it stands", () => {
  it("keeps the length of the line while the day is worked out", () => {
    const { rerender } = render(estimate({ status: "loading", arrives: "2027-01-07" }));
    expect(read()).toBe("Working out the day");
    expect(slot("delivery-estimate-body")).toHaveAttribute("aria-busy", "true");
    expect(slot("delivery-estimate-waiting")?.querySelector(".invisible")).toHaveTextContent(
      "Arrives Thursday, 7 January",
    );
    rerender(estimate({ status: "loading" }));
    expect(slot("delivery-estimate-waiting")?.querySelector(".invisible")).toHaveTextContent(
      "Arrives Wednesday, 22 September",
    );
  });

  it("says that nothing is delivered there, or that it failed", () => {
    const retry = vi.fn();
    const { rerender } = render(
      estimate({ status: "not-delivered", place: "8001 Zürich", arrives: "2027-01-07" }),
    );
    expect(seen()).toBe("We don't deliver to 8001 Zürich");
    rerender(estimate({ status: "not-delivered" }));
    expect(seen()).toBe("We don't deliver there");
    rerender(estimate({ status: "error", onRetry: retry }));
    expect(seen()).toContain("The day couldn't be worked out");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

it("passes on its ref, its class and its other props, and holds what is put in it", () => {
  const ref = createRef<HTMLElement>();
  render(
    estimate({
      ref,
      id: "when",
      className: "mt-4",
      variant: "card",
      arrives: "2027-01-07",
      icon: null,
      children: <p>€12.00 to free delivery</p>,
    } as DeliveryEstimateProps),
  );
  expect(ref.current).toHaveAttribute("id", "when");
  expect(ref.current).toHaveClass("mt-4");
  expect(slot("delivery-estimate-icon")).toBeNull();
  expect(within(ref.current as HTMLElement).getByText("€12.00 to free delivery")).toBeVisible();
});

it("has no accessibility violations", async () => {
  vi.useRealTimers();
  const { container } = render(
    <>
      {estimate({ arrives: "2030-01-07", now: NOW, orderBy: TWO, price: "4.90" })}
      {estimate({
        variant: "card",
        now: NOW,
        place: "1010 Vienna",
        onPlaceChange: () => {},
        ways: [{ title: "Standard", arrives: "2030-01-08", price: 0 }, { arrives: "2030-01-05" }],
      })}
      {estimate({ status: "loading" })}
    </>,
  );
  await expectNoA11yViolations(container);
  fireEvent.click(screen.getByRole("button", { name: /^Deliver to/ }));
  await waitFor(() => screen.getByRole("dialog"));
  await expectNoA11yViolations(document.body);
});

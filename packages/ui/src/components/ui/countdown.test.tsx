import { act, render, screen } from "@testing-library/react";
import { createRef, type ReactElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Countdown, CountdownEnd, type CountdownProps, CountdownUnit } from "./countdown.js";

const NOON = Date.parse("2026-12-24T12:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** The computer sleeps: the clock goes on, and no timer comes. */
const sleep = (ms: number) =>
  act(() => {
    vi.setSystemTime(Date.now() + ms);
    window.dispatchEvent(new Event("focus"));
  });
const slot = (name: string) => document.querySelector(`[data-slot=countdown-${name}]`);
const face = () => slot("face")?.textContent;
const words = () => slot("words")?.textContent;
const tiles = () =>
  [...document.querySelectorAll("[data-slot=countdown-unit]")].map((unit) => unit.textContent);
/** What is said is there for five seconds, half a second after its time. */
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;

const Test = (props: Omit<CountdownProps, "to"> & { left?: number | null }) => {
  const { left = 2 * DAY + 4 * HOUR + 12 * MINUTE + 9 * SECOND, ...rest } = props;
  return <Countdown locale="en-US" to={left === null ? null : NOON + left} {...rest} />;
};

describe("the time left", () => {
  it("counts down to the full second of the target", () => {
    render(<Test left={2 * DAY + 4 * HOUR + 12 * MINUTE + 9 * SECOND + 400} />);
    expect(face()).toBe("2 days 04:12:10");
    wait(399);
    expect(face()).toBe("2 days 04:12:10");
    wait(1);
    expect(face()).toBe("2 days 04:12:09");
    wait(10 * SECOND);
    expect(face()).toBe("2 days 04:11:59");
  });

  it("is right after the clock jumped by an hour", () => {
    render(<Test />);
    sleep(HOUR);
    expect(face()).toBe("2 days 03:12:09");
    wait(SECOND);
    expect(face()).toBe("2 days 03:12:08");
  });

  it("puts what is left out into the largest unit", () => {
    const { rerender } = render(<Test units={["second", "hour", "minute"]} />);
    expect(face()).toBe("52:12:09");
    rerender(<Test units={["hour", "minute"]} />);
    // Rounded up, so that it is 0 only at the end.
    expect(face()).toBe("52 hr 13 min");
    rerender(<Test units={["minute", "second"]} left={90 * SECOND} />);
    expect(face()).toBe("01:30");
    rerender(<Test units={["day"]} />);
    expect(face()).toBe("3 days");
  });

  it("changes by the minute without seconds, and says when less than one is left", () => {
    const onRender = vi.fn((time: { minutes: number | null }) => time.minutes);
    const { rerender } = render(
      <Test units={["minute"]} left={3 * MINUTE + 10 * SECOND}>
        {onRender}
      </Test>,
    );
    wait(9 * SECOND);
    onRender.mockClear();
    wait(50 * SECOND);
    expect(onRender.mock.results.map(({ value }) => value)).toEqual([3]);
    rerender(<Test units={["minute"]} left={3 * MINUTE + 10 * SECOND} />);
    expect(face()).toBe("3 min");
    wait(MINUTE + 11 * SECOND);
    expect(face()).toBe("under a minute");
    expect(words()).toBe("under a minute left");
    rerender(<Test units={["minute"]} variant="tiles" left={3 * MINUTE + 10 * SECOND} />);
    expect(tiles()).toEqual(["<1minute"]);
    wait(MINUTE);
    expect(tiles()).toEqual(["00minutes"]);
  });

  it("drops the days and then the hours when it may", () => {
    const { rerender } = render(<Test showLeadingZeros={false} left={HOUR + SECOND} />);
    expect(face()).toBe("01:00:01");
    wait(2 * SECOND);
    expect(face()).toBe("59:59");
    rerender(<Test showLeadingZeros={false} left={9 * SECOND} />);
    expect(face()).toBe("00:07");
    rerender(<Test left={9 * SECOND} />);
    expect(face()).toBe("0 days 00:00:07");
  });

  it("starts again for a new target", () => {
    const onEnd = vi.fn();
    const { rerender } = render(<Test left={5 * SECOND} onEnd={onEnd} />);
    wait(20 * MINUTE);
    expect(face()).toBe("0 days 00:00:00");
    expect(onEnd).toHaveBeenCalledOnce();
    rerender(<Test left={20 * MINUTE + 5 * SECOND} onEnd={onEnd} />);
    expect(face()).toBe("0 days 00:00:05");
    wait(5 * SECOND);
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("has dashes while there is no target", () => {
    const { rerender } = render(<Test left={null} />);
    expect(face()).toBe("-- days --:--:--");
    expect(words()).toBe("");
    expect(screen.getByRole("timer")).toHaveAttribute("data-status", "waiting");
    rerender(<Test left={null} variant="flip" units={["hour", "minute"]} />);
    expect(slot("value")).toHaveTextContent("--");
    rerender(<Test left={HOUR} />);
    expect(face()).toBe("0 days 01:00:00");
  });

  it("refuses a plain date, which is another moment in each zone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => void vi.restoreAllMocks());
    expect(() => render(<Countdown to="2026-12-31" />)).toThrow(/with its zone/);
  });
});

describe("the end", () => {
  it("calls onEnd once, also in StrictMode and with a new function each time", () => {
    const onEnd = vi.fn();
    const page = () => (
      <StrictMode>
        <Test left={3 * SECOND} onEnd={(details) => onEnd(details)} />
      </StrictMode>
    );
    const { rerender } = render(page());
    wait(2999);
    expect(onEnd).not.toHaveBeenCalled();
    wait(1);
    rerender(page());
    wait(5 * MINUTE);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ overBy: 0 });
  });

  it("calls it when the end passed in a sleeping computer, and says how late", () => {
    const onEnd = vi.fn();
    render(<Test left={MINUTE} onEnd={onEnd} />);
    sleep(3 * MINUTE);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ overBy: 120 });
  });

  it("doesn't call it for a target already past", () => {
    const onEnd = vi.fn();
    const { rerender } = render(
      <Test left={-SECOND} onEnd={onEnd}>
        <CountdownEnd>Doors are open</CountdownEnd>
      </Test>,
    );
    expect(screen.getByText("Doors are open")).toBeInTheDocument();
    rerender(<Test left={-HOUR} onEnd={onEnd} />);
    wait(2 * MINUTE);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("shows CountdownEnd only then, as an element that fits where the countdown stands", () => {
    const end = createRef<HTMLElement>();
    const page = (props: Partial<CountdownProps>) => (
      <Test left={SECOND} {...props}>
        <CountdownEnd ref={end} className="text-primary">
          Doors are open
        </CountdownEnd>
      </Test>
    );
    const { rerender } = render(page({}));
    expect(end.current).toBeNull();
    wait(SECOND);
    expect(end.current?.tagName).toBe("SPAN");
    expect(end.current).toHaveClass("text-primary");
    rerender(page({ variant: "tiles" }));
    expect(end.current?.tagName).toBe("DIV");
  });
});

describe("for screen readers", () => {
  it("is a timer that says whole minutes and never the seconds", () => {
    render(<Test aria-label="Until the doors open" />);
    const timer = screen.getByRole("timer", { name: "Until the doors open" });
    expect(timer).not.toHaveAttribute("aria-live");
    expect(words()).toBe("2 days 4 hours 12 minutes left");
    wait(5 * SECOND);
    expect(words()).toBe("2 days 4 hours 12 minutes left");
  });

  it("announces only at ten minutes, at one and at the end", () => {
    render(<Test left={10 * MINUTE + 5 * SECOND} />);
    const heard: string[] = [];
    for (let second = 0; second < 10 * MINUTE + 20 * SECOND; second += 4 * SECOND) {
      wait(4 * SECOND);
      const text = said();
      if (text && text !== heard.at(-1)) heard.push(text);
    }
    expect(heard).toEqual(["10 minutes left", "1 minute left", "Time is up"]);
  });

  it("announces at marks of its own, also between two ticks", () => {
    render(<Test units={["hour"]} left={HOUR + 2 * MINUTE} announceAt={[30]} />);
    wait(32 * MINUTE);
    wait(600);
    expect(said()).toBe("30 minutes left");
    wait(30 * MINUTE);
    wait(600);
    expect(said()).toBe("");
  });

  it("speaks the language and your own words", () => {
    render(
      <Test
        locale="de"
        variant="tiles"
        labels={{ left: (time) => `noch ${time}`, unit: (unit) => unit[0] ?? "" }}
        units={["day", "hour"]}
      />,
    );
    expect(words()).toBe("noch 2 Tage, 5 Stunden");
    expect(tiles()).toEqual(["02d", "05h"]);
  });

  it("doesn't say two twice where the language has a word for a pair", () => {
    render(<Test locale="ar-EG-u-nu-latn" variant="tiles" units={["day"]} left={2 * DAY} />);
    expect(tiles()).toEqual(["02أيام"]);
  });

  it("has no accessibility violations in any variant", async () => {
    vi.useRealTimers();
    const to = Date.now() + 3 * DAY;
    const { container } = render(
      (["text", "tiles", "flip", "ring"] as const).map((variant) => (
        <Countdown key={variant} to={to} variant={variant} aria-label={`Sale, ${variant}`} />
      )),
    );
    await expectNoA11yViolations(container);
  });
});

describe("a form of one's own", () => {
  it("gets the numbers, and may use the units", () => {
    render(
      <Test variant="tiles">
        {({ days, hours, total, ended }) => (
          <>
            <b data-testid="own">{[days, hours, total, ended].join()}</b>
            <CountdownUnit unit="day" className="mt-4" />
          </>
        )}
      </Test>,
    );
    expect(screen.getByTestId("own")).toHaveTextContent("2,4,187929,false");
    expect(tiles()).toEqual(["02days"]);
    expect(slot("units")).toBeNull();
  });

  it("fills the first ring from the moment it began", () => {
    const rests = () =>
      [...document.querySelectorAll("[data-slot=countdown-ring-rest]")].map((ring) =>
        Math.round(100 - Number(ring.getAttribute("stroke-dashoffset"))),
      );
    const { rerender } = render(<Test variant="ring" left={DAY + 6 * HOUR} />);
    expect(rests()).toEqual([100, 25, 0, 0]);
    rerender(<Test variant="ring" left={DAY + 6 * HOUR} from={NOON - 90 * HOUR} />);
    expect(rests()).toEqual([25, 25, 0, 0]);
  });
});

describe("on a server", () => {
  const hydrate = async (page: ReactElement) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => errors.mockRestore());
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(page);
    const before = face();
    vi.setSystemTime(NOON + 5 * SECOND);
    const root = await act(async () => hydrateRoot(box, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(errors).not.toHaveBeenCalled();
    return [before, face()];
  };

  it("draws dashes, and hydrates cleanly", async () => {
    expect(await hydrate(<Test left={HOUR} />)).toEqual(["-- days --:--:--", "0 days 00:59:55"]);
  });

  it("draws the time it is told, and says nothing of what passed since", async () => {
    const onEnd = vi.fn();
    const page = <Test left={3 * SECOND} now={NOON} onEnd={onEnd} />;
    expect(await hydrate(page)).toEqual(["0 days 00:00:03", "0 days 00:00:00"]);
    wait(2 * SECOND);
    expect(onEnd).not.toHaveBeenCalled();
    expect(said()).toBe("");
  });
});

it("passes the ref, classes and handlers on, and stands in a paragraph", () => {
  const ref = createRef<HTMLElement>();
  render(
    <p>
      Ends in <Countdown ref={ref} to={NOON + HOUR} id="own" className="text-lg" />
    </p>,
  );
  expect(ref.current?.tagName).toBe("SPAN");
  expect(ref.current).toHaveClass("text-lg");
  expect(ref.current).toHaveAttribute("id", "own");
});

it("says where its parts belong", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => void vi.restoreAllMocks());
  expect(() => render(<CountdownEnd />)).toThrow("CountdownEnd must be inside a Countdown");
});

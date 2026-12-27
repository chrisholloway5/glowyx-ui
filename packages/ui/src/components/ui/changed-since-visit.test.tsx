import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import {
  ChangedBar,
  ChangedPart,
  ChangedSinceVisit,
  type ChangedSinceVisitProps,
} from "./changed-since-visit.js";

const NOW = "2026-05-10T12:00:00Z";
const VISIT = "2026-04-28T09:00:00Z";

interface Part {
  id: string;
  changedAt?: string | null;
  by?: string;
}
const parts: Part[] = [
  { id: "name", changedAt: "2026-04-20T10:00:00Z" },
  { id: "address", changedAt: "2026-05-03T10:00:00Z", by: "Ana" },
  { id: "prices", changedAt: "2026-05-04T10:00:00Z" },
  { id: "notes" },
];

const remember = (key: string, value: number) =>
  localStorage.setItem(
    `glowyx-visit:${key}`,
    JSON.stringify({ value: [value, value], at: Date.now() }),
  );

function App({ list = parts, ...props }: Partial<ChangedSinceVisitProps> & { list?: Part[] }) {
  return (
    <ChangedSinceVisit locale="en-US" timeZone="UTC" now={NOW} {...props}>
      <ChangedBar />
      {list.map(({ id, changedAt, by }) => (
        <ChangedPart key={id} id={id} label={id} changedAt={changedAt} by={by}>
          <input aria-label={id} />
        </ChangedPart>
      ))}
    </ChangedSinceVisit>
  );
}

const marked = () =>
  [...document.querySelectorAll("[data-slot=changed-part][data-changed]")].map((part) =>
    part.getAttribute("data-part"),
  );
const bar = () => document.querySelector("[data-slot=changed-bar]") as HTMLElement | null;
const at = () => document.querySelector("[data-slot=changed-bar-at]")?.textContent;
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
const part = (id: string) => document.querySelector(`[data-part=${id}]`) as HTMLElement;
const next = () => screen.getByRole("button", { name: "Next change" });
const previous = () => screen.getByRole("button", { name: "Previous change" });

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe("ChangedSinceVisit", () => {
  it("marks nothing on the first visit, and says it has been seen", () => {
    const onSeen = vi.fn();
    render(<App lastVisit={null} onSeen={onSeen} />);
    expect(marked()).toEqual([]);
    expect(bar()).toBeNull();
    expect(onSeen).toHaveBeenCalledExactlyOnceWith(Date.parse(NOW));
  });

  it("marks what changed since the last visit, with who and when", () => {
    render(<App lastVisit={VISIT} />);
    expect(marked()).toEqual(["address", "prices"]);
    expect(part("address")).toHaveTextContent("Changed on May 3 by Ana");
    expect(part("prices")).toHaveTextContent("Changed on May 4");
    expect(part("name")).not.toHaveTextContent("Changed");
    expect(screen.getByRole("group", { name: "Changes since April 28" })).toHaveTextContent(
      "2 changes since April 28",
    );
  });

  it("marks stay after the new visit is stored", async () => {
    remember("order", Date.parse(VISIT));
    const onSeen = vi.fn();
    const first = render(<App rememberKey="order" onSeen={onSeen} />);
    await waitFor(() => expect(marked()).toEqual(["address", "prices"]));
    await waitFor(() =>
      expect(localStorage.getItem("glowyx-visit:order")).toContain(String(Date.parse(NOW))),
    );
    first.rerender(<App rememberKey="order" onSeen={onSeen} />);
    expect(marked()).toEqual(["address", "prices"]);
    expect(onSeen).toHaveBeenCalledTimes(1);
    first.unmount();
    render(<App rememberKey="order" />);
    await waitFor(() => expect(bar()).toHaveTextContent("Nothing has changed since May 10"));
    expect(marked()).toEqual([]);
  });

  it("another tab's visit doesn't take the marks away", async () => {
    remember("tabs", Date.parse(VISIT));
    render(<App rememberKey="tabs" />);
    await waitFor(() => expect(marked()).toHaveLength(2));
    await act(async () => {
      remember("tabs", Date.parse(NOW) + 1000);
      window.dispatchEvent(new Event("storage"));
    });
    expect(marked()).toHaveLength(2);
  });

  it("another record begins anew with its own visit", async () => {
    remember("a", Date.parse(VISIT));
    const { rerender } = render(<App rememberKey="a" />);
    await waitFor(() => expect(marked()).toHaveLength(2));
    rerender(<App rememberKey="b" />);
    await waitFor(() => expect(bar()).toBeNull());
    expect(marked()).toEqual([]);
  });

  it("with seenAfter press stores the visit only on the press", async () => {
    const user = userEvent.setup();
    const onSeen = vi.fn();
    render(<App rememberKey="p" seenAfter="press" lastVisit={VISIT} onSeen={onSeen} />);
    await passTimeReal(300);
    expect(onSeen).not.toHaveBeenCalled();
    expect(localStorage.getItem("glowyx-visit:p")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Mark all as seen" }));
    expect(onSeen).toHaveBeenCalledExactlyOnceWith(Date.parse(NOW));
    await waitFor(() => expect(localStorage.getItem("glowyx-visit:p")).not.toBeNull());
  });

  it("with seenAfter press the first visit counts, as there is nothing to press", async () => {
    const onSeen = vi.fn();
    const first = render(
      <App rememberKey="first" seenAfter="press" onSeen={onSeen} list={parts.slice(0, 1)} />,
    );
    await passTimeReal(300);
    expect(bar()).toBeNull();
    expect(onSeen).toHaveBeenCalledTimes(1);
    first.unmount();
    render(<App rememberKey="first" seenAfter="press" onSeen={onSeen} />);
    await waitFor(() => expect(marked()).toEqual(["address", "prices"]));
    await passTimeReal(300);
    // Now there is something to press, and it waits for that.
    expect(onSeen).toHaveBeenCalledTimes(1);
  });

  it("Mark all as seen fades the marks, keeps the words and keeps the focus", async () => {
    const user = userEvent.setup();
    render(<App lastVisit={VISIT} />);
    await user.click(screen.getByRole("button", { name: "Mark all as seen" }));
    expect(part("address")).toHaveAttribute("data-seen");
    expect(part("address")).toHaveTextContent("Changed on May 3 by Ana");
    const done = screen.getByRole("button", { name: "All seen" });
    expect(done).toHaveFocus();
    expect(done).toHaveAttribute("aria-disabled", "true");
  });

  it("a change after Mark all as seen is marked again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App lastVisit={VISIT} />);
    await user.click(screen.getByRole("button", { name: "Mark all as seen" }));
    const later = [...parts.slice(0, 3), { id: "notes", changedAt: "2026-05-11T10:00:00Z" }];
    rerender(<App lastVisit={VISIT} list={later} />);
    expect(part("notes")).not.toHaveAttribute("data-seen");
    expect(part("address")).toHaveAttribute("data-seen");
    expect(screen.getByRole("button", { name: "Mark all as seen" })).toBeInTheDocument();
  });

  it("Next goes round in document order, moves the focus and says where", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<App lastVisit={VISIT} />);
    await user.click(next());
    expect(part("address")).toHaveFocus();
    expect(at()).toBe("1 of 2, address, changed on May 3 by Ana");
    await passTime(600);
    expect(said()).toBe("1 of 2, address, changed on May 3 by Ana");
    await user.click(next());
    expect(part("prices")).toHaveFocus();
    await user.click(next());
    expect(part("address")).toHaveFocus();
    await user.click(previous());
    expect(part("prices")).toHaveFocus();
  });

  it("Previous begins at the last", async () => {
    const user = userEvent.setup();
    render(<App lastVisit={VISIT} />);
    await user.click(previous());
    expect(part("prices")).toHaveFocus();
  });

  it("keeps document order when the list is sorted again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App lastVisit={VISIT} />);
    await user.click(next());
    rerender(<App lastVisit={VISIT} list={[...parts].reverse()} />);
    await user.click(next());
    expect(part("name")).not.toHaveFocus();
    // Reversed: notes, prices, address, name. After address comes prices again.
    expect(part("prices")).toHaveFocus();
  });

  it("keeps its place when the part one is at changes again, or gets another name", async () => {
    const user = userEvent.setup();
    const three = [...parts.slice(0, 3), { id: "notes", changedAt: "2026-05-05T10:00:00Z" }];
    const { rerender } = render(<App lastVisit={VISIT} list={three} />);
    await user.click(next());
    await user.click(next());
    expect(part("prices")).toHaveFocus();
    const again = three.map((one) => (one.id === "prices" ? { ...one, changedAt: NOW } : one));
    rerender(<App lastVisit={VISIT} list={again} />);
    expect(at()).toBe("2 of 3, prices, changed on May 10");
    await user.click(next());
    expect(part("notes")).toHaveFocus();
  });

  it("goes on from where a part has gone", async () => {
    const user = userEvent.setup();
    const three = [...parts.slice(0, 3), { id: "notes", changedAt: "2026-05-05T10:00:00Z" }];
    const without = (id: string) => three.filter((one) => one.id !== id);
    for (const [press, id] of [
      [next, "notes"],
      [previous, "address"],
    ] as const) {
      const { rerender, unmount } = render(<App lastVisit={VISIT} list={three} />);
      await user.click(next());
      await user.click(next());
      rerender(<App lastVisit={VISIT} list={without("prices")} />);
      await user.click(press());
      expect(part(id)).toHaveFocus();
      unmount();
    }
    const { rerender } = render(<App lastVisit={VISIT} list={three} />);
    await user.click(previous());
    rerender(<App lastVisit={VISIT} list={without("notes")} />);
    await user.click(next());
    expect(part("address")).toHaveFocus();
  });

  it("goes by the order as it is at the press", async () => {
    const user = userEvent.setup();
    const three = [...parts.slice(0, 3), { id: "notes", changedAt: "2026-05-05T10:00:00Z" }];
    const [name, address, prices, notes] = three as [Part, Part, Part, Part];
    const { rerender } = render(<App lastVisit={VISIT} list={three} />);
    await user.click(next());
    expect(part("address")).toHaveFocus();
    rerender(<App lastVisit={VISIT} list={[name, prices, address, notes]} />);
    await user.click(next());
    expect(part("notes")).toHaveFocus();
  });

  describe("two clocks", () => {
    // Another one for each test: a write may still be on its way.
    let key = "";
    beforeEach(({ task }) => {
      key = task.id;
    });
    const visitAgain = async (list: Part[], now: string) => {
      const view = render(<App rememberKey={key} list={list} now={now} />);
      await waitFor(() => expect(localStorage.getItem(`glowyx-visit:${key}`)).not.toBeNull());
      await passTimeReal(250);
      return view;
    };

    it.each([
      ["behind", "2026-05-10T11:50:00Z"],
      ["ahead", "2026-05-10T12:10:00Z"],
    ])("a browser %s neither marks again what was there nor loses what comes", async (_, now) => {
      const seen = { id: "name", changedAt: NOW };
      const first = await visitAgain([seen], now);
      first.unmount();
      const second = await visitAgain(
        [seen, { id: "notes", changedAt: "2026-05-10T12:05:00Z" }],
        now,
      );
      await waitFor(() => expect(marked()).toEqual(["notes"]));
      second.unmount();
    });

    it("counts what is loaded a moment later as there too", async () => {
      const first = await visitAgain([{ id: "name" }], "2026-05-10T12:10:00Z");
      first.rerender(<App rememberKey={key} list={parts.slice(0, 2)} now="2026-05-10T12:10:00Z" />);
      await passTimeReal(250);
      first.unmount();
      await visitAgain(parts.slice(0, 2), "2026-05-11T12:10:00Z");
      expect(bar()).toHaveTextContent("Nothing has changed since May 10");
    });

    it("a date far ahead doesn't hide what changes until then", async () => {
      const planned = { id: "name", changedAt: "2027-01-01T00:00:00Z" };
      const first = await visitAgain([planned], NOW);
      first.unmount();
      await visitAgain([planned, { id: "notes", changedAt: "2026-05-12T00:00:00Z" }], NOW);
      await waitFor(() => expect(marked()).toContain("notes"));
    });

    it("tells the server a time that covers what was seen", async () => {
      const user = userEvent.setup();
      const onSeen = vi.fn();
      const late = [{ id: "name", changedAt: "2026-05-10T12:03:00Z" }];
      render(<App lastVisit={VISIT} seenAfter="press" onSeen={onSeen} list={late} />);
      await user.click(screen.getByRole("button", { name: "Mark all as seen" }));
      expect(onSeen).toHaveBeenCalledExactlyOnceWith(Date.parse("2026-05-10T12:03:00Z"));
    });

    it("a change after the press is new, also when the browser is ahead", async () => {
      const user = userEvent.setup();
      const draw = (list: Part[]) => (
        <App lastVisit={VISIT} now="2026-05-10T12:10:00Z" list={list} />
      );
      const { rerender } = render(draw(parts));
      await user.click(screen.getByRole("button", { name: "Mark all as seen" }));
      rerender(draw([...parts.slice(0, 3), { id: "notes", changedAt: "2026-05-10T12:05:00Z" }]));
      expect(part("notes")).not.toHaveAttribute("data-seen");
    });
  });

  it.each([["yesterday"], [1e15], [[1, "2"]], [[1, 1e15]], [[1]], [{ a: 1 }], [true]])(
    "takes %j on the device for no visit",
    async (value) => {
      const key = `odd ${JSON.stringify(value)}`;
      localStorage.setItem(`glowyx-visit:${key}`, JSON.stringify({ value, at: Date.now() }));
      const onSeen = vi.fn();
      render(<App rememberKey={key} onSeen={onSeen} />);
      await waitFor(() => expect(onSeen).toHaveBeenCalledTimes(1));
      expect(bar()).toBeNull();
      expect(marked()).toEqual([]);
    },
  );

  it("stays when a time is outside every calendar", () => {
    render(<App lastVisit={VISIT} list={[{ id: "name", changedAt: 1e15 as never }]} />);
    expect(marked()).toEqual([]);
  });

  it("writes the year of a day of another year", () => {
    render(<App lastVisit="2025-04-28T09:00:00Z" list={[parts[1] as Part]} />);
    expect(bar()).toHaveTextContent("1 change since April 28, 2025");
    expect(part("address")).toHaveTextContent("Changed on May 3 by Ana");
  });

  it("a part that changes while one reads is marked too", () => {
    const { rerender } = render(<App lastVisit={VISIT} />);
    rerender(
      <App lastVisit={VISIT} list={[...parts.slice(0, 3), { id: "notes", changedAt: NOW }]} />,
    );
    expect(marked()).toEqual(["address", "prices", "notes"]);
    expect(bar()).toHaveTextContent("3 changes since April 28");
  });

  it("a part that goes while the focus is in it leaves the focus on the bar", async () => {
    const { rerender } = render(<App lastVisit={VISIT} />);
    act(() => screen.getByRole("textbox", { name: "prices" }).focus());
    rerender(<App lastVisit={VISIT} list={parts.filter(({ id }) => id !== "prices")} />);
    await waitFor(() => expect(bar()).toHaveFocus());
  });

  it("when nothing is new any more, the button's focus goes to the bar", async () => {
    const { rerender } = render(<App lastVisit={VISIT} />);
    act(() => next().focus());
    rerender(<App lastVisit={VISIT} list={[{ id: "name" }]} />);
    await waitFor(() => expect(bar()).toHaveFocus());
    expect(bar()).toHaveTextContent("Nothing has changed since April 28");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says nothing of a place that is gone", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<App lastVisit={VISIT} />);
    await user.click(next());
    rerender(<App lastVisit={VISIT} list={parts.filter(({ id }) => id !== "address")} />);
    expect(at()).toBeUndefined();
  });

  it("server and browser agree: no marks from the device's memory", () => {
    remember("order", Date.parse(VISIT));
    const html = renderToString(<App rememberKey="order" />);
    expect(html).not.toContain("data-changed");
    expect(html).not.toContain("changed-bar");
    expect(renderToString(<App lastVisit={VISIT} />)).toContain("Changed on May 3 by Ana");
  });

  it("a date without a key or lastVisit marks nothing", () => {
    render(<App />);
    expect(marked()).toEqual([]);
  });

  it("says one change, and nobody where nobody is named", () => {
    render(<App lastVisit={VISIT} list={[parts[2] as Part]} />);
    expect(bar()).toHaveTextContent("1 change since April 28");
    expect(part("prices").textContent).toBe("Changed on May 4");
  });

  it("takes a date that can't be read for none", () => {
    render(<App lastVisit={VISIT} list={[{ id: "name", changedAt: "soon" }]} />);
    expect(marked()).toEqual([]);
    expect(part("name")).not.toHaveAttribute("tabindex");
  });

  it("waits for a visit that comes later from the app", () => {
    const { rerender } = render(<App />);
    expect(bar()).toBeNull();
    rerender(<App lastVisit={VISIT} />);
    expect(marked()).toEqual(["address", "prices"]);
    rerender(<App lastVisit={NOW} />);
    expect(marked()).toEqual(["address", "prices"]);
  });

  it("another record has not been seen because this one was", async () => {
    const user = userEvent.setup();
    remember("c", Date.parse(VISIT));
    remember("d", Date.parse(VISIT));
    const { rerender } = render(<App rememberKey="c" />);
    await user.click(await screen.findByRole("button", { name: "Mark all as seen" }));
    rerender(<App rememberKey="d" />);
    await waitFor(() => expect(marked()).toHaveLength(2));
    expect(part("address")).not.toHaveAttribute("data-seen");
  });

  it("tells of one visit once, also in strict mode, by the clock without now", () => {
    const onSeen = vi.fn();
    render(
      <StrictMode>
        <ChangedSinceVisit lastVisit={VISIT} onSeen={onSeen}>
          <ChangedBar />
        </ChangedSinceVisit>
      </StrictMode>,
    );
    expect(onSeen).toHaveBeenCalledTimes(1);
    expect(Math.abs(onSeen.mock.calls[0]?.[0] - Date.now())).toBeLessThan(5000);
  });

  it("goes by the place in the page, and calls a part without a label by its id", async () => {
    const user = userEvent.setup();
    const draw = (first: string | null) => (
      <ChangedSinceVisit lastVisit={VISIT} locale="en-US" timeZone="UTC">
        <ChangedBar />
        <ChangedPart id="top" changedAt={first}>
          a
        </ChangedPart>
        <ChangedPart id="bottom" changedAt={NOW}>
          b
        </ChangedPart>
      </ChangedSinceVisit>
    );
    const { rerender } = render(draw(null));
    rerender(draw(NOW));
    await user.click(next());
    expect(part("top")).toHaveFocus();
    expect(at()).toBe("1 of 2, top, changed on May 10");
  });

  it("keeps the app's own handlers and names", async () => {
    const user = userEvent.setup();
    const heard = { onFocus: vi.fn(), onKeyDown: vi.fn() };
    render(
      <ChangedSinceVisit lastVisit={VISIT} aria-label="Page" {...heard}>
        <ChangedBar aria-label="News" {...heard} />
        <ChangedPart id="a" changedAt={NOW} aria-label="Part" {...heard}>
          <input aria-label="x" />
        </ChangedPart>
      </ChangedSinceVisit>,
    );
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("a");
    // The part's and the root's.
    expect(heard.onFocus).toHaveBeenCalledTimes(2);
    expect(heard.onKeyDown).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("group", { name: "News" })).toBeInTheDocument();
    for (const name of ["Page", "Part"]) {
      expect(document.querySelector(`[aria-label=${name}]`)).not.toBeNull();
    }
  });

  it("uses its words", () => {
    render(<App lastVisit={VISIT} labels={{ count: (n, since) => `${n} seit ${since}` }} />);
    expect(bar()).toHaveTextContent("2 seit April 28");
  });

  it("merges className last and forwards refs", () => {
    const root = createRef<HTMLDivElement>();
    const one = createRef<HTMLDivElement>();
    const two = createRef<HTMLDivElement>();
    render(
      <ChangedSinceVisit ref={root} className="opacity-50" lastVisit={VISIT}>
        <ChangedBar ref={two} sticky className="opacity-25" />
        <ChangedPart ref={one} id="a" className="opacity-75" changedAt={NOW}>
          x
        </ChangedPart>
      </ChangedSinceVisit>,
    );
    expect(root.current).toHaveClass("opacity-50");
    expect(one.current).toHaveClass("opacity-75");
    expect(two.current).toHaveClass("opacity-25", "sticky");
  });

  it("has no axe violations", async () => {
    render(<App lastVisit={VISIT} />);
    await expectNoA11yViolations(document.body);
  });
});

function passTimeReal(ms: number) {
  return act(() => new Promise<void>((done) => setTimeout(done, ms)));
}

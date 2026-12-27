import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type Alarm, AlarmStrip, type AlarmStripOwnProps, orderAlarms } from "./alarm-strip.js";

const alarm = (id: string, part: Partial<Alarm> = {}): Alarm => ({
  id,
  title: `Pump ${id}`,
  severity: "high",
  since: "2026-05-04T10:00:00Z",
  ...part,
});
const view = (alarms: Alarm[], props: Partial<AlarmStripOwnProps> = {}) => (
  <AlarmStrip alarms={alarms} locale="en-US" now="2026-05-04T10:05:00Z" {...props} />
);

const top = () => document.querySelector("[data-slot=alarm-strip-top]");
const seen = (id: string) => alarm(id, { seenBy: "Ana" });
const critical = (id: string) => alarm(id, { severity: "critical" });

/** Three, each marked at once. */
function Three({ onSeen }: { onSeen: (ids: string[]) => void }) {
  const [done, setDone] = useState<string[]>([]);
  const alarms = ["1", "2", "3"].map((id) => alarm(id, done.includes(id) ? { seenBy: "Ana" } : {}));
  return view(alarms, {
    onSeen: (ids) => {
      onSeen(ids);
      setDone([...done, ...ids]);
    },
  });
}

describe("AlarmStrip", () => {
  afterEach(() => void vi.useRealTimers());

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<AlarmStrip ref={ref} className="opacity-50" alarms={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view([alarm("1")]))).toContain("Pump 1");
  });

  it("has no axe violations", async () => {
    render(view([alarm("1"), alarm("2")], { onSeen: () => {}, onOpen: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it.each([
    [
      "unseen before seen",
      [alarm("a", { seenBy: "Ana", severity: "critical" }), alarm("b", { severity: "low" })],
      ["b", "a"],
    ],
    [
      "graver first",
      [alarm("a", { severity: "low" }), alarm("b", { severity: "critical" })],
      ["b", "a"],
    ],
    ["older first", [alarm("a", { since: "2026-05-04T10:01:00Z" }), alarm("b")], ["b", "a"]],
  ])("orders %s", (_, alarms, ids) => {
    expect(orderAlarms(alarms).map(({ id }) => id)).toEqual(ids);
  });

  it("says a new one once over 50 draws", async () => {
    vi.useFakeTimers();
    const onAlarm = vi.fn();
    const { rerender } = render(view([alarm("1")], { onAlarm }));
    for (let i = 0; i < 50; i += 1) rerender(view([alarm("1")], { onAlarm }));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("High: Pump 1");
    expect(onAlarm).toHaveBeenCalledTimes(1);
    await passTime(6000);
    rerender(view([alarm("1")], { onAlarm }));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("");
  });

  it("says many at once in one sentence", async () => {
    vi.useFakeTimers();
    render(view(Array.from({ length: 12 }, (_, i) => alarm(String(i)))));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("12 new alarms");
    expect(screen.getByRole("button", { name: "and 11 more" })).toBeInTheDocument();
  });

  it("marks what was on the graver one as seen while a new one comes", async () => {
    const onSeen = vi.fn();
    const { rerender } = render(view([alarm("1")], { onSeen }));
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    expect(onSeen).toHaveBeenCalledWith(["1"]);
    rerender(
      view([alarm("1", { seenBy: "Ana" }), alarm("2", { severity: "critical" })], { onSeen }),
    );
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 2");
  });

  it("gives the focus to the strip when nothing is left to see", async () => {
    const { rerender } = render(view([alarm("1")], { onSeen: () => {} }));
    screen.getByRole("button", { name: "Seen" }).focus();
    rerender(view([alarm("1", { seenBy: "Ana" })], { onSeen: () => {} }));
    expect(screen.getByRole("region", { name: "Alarms" })).toHaveFocus();
  });

  it("holds the order under the pointer", () => {
    const { rerender } = render(view([alarm("1")]));
    fireEvent.pointerEnter(screen.getByRole("region"));
    rerender(view([alarm("1"), alarm("2", { severity: "critical" })]));
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 1");
    fireEvent.pointerLeave(screen.getByRole("region"));
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 2");
  });

  it("shows an ended one for a while and then nothing", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const ended = [alarm("1", { endedAt: "2026-05-04T10:05:00Z" })];
    render(<AlarmStrip alarms={ended} locale="en-US" />);
    await act(async () => {});
    expect(screen.getByText("Pump 1 is fine again")).toBeInTheDocument();
    await passTime(11_000, 1000);
    expect(screen.queryByText("Pump 1 is fine again")).toBeNull();
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    vi.useRealTimers();
    const html = renderToString(
      <AlarmStrip alarms={Array.from({ length: 1001 }, (_, i) => alarm(String(i)))} />,
    );
    expect(html).toContain("and 1,000 more");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    // Else its clock would go on in the tests after this one.
    onTestFinished(() => act(() => root?.unmount()));
    await act(async () => {
      root = hydrateRoot(
        container,
        <AlarmStrip alarms={Array.from({ length: 1001 }, (_, i) => alarm(String(i)))} />,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("and 1.000 more");
    vi.restoreAllMocks();
  });

  it("draws no box without alarms, unless it is asked to say so or its news are old", () => {
    const { rerender } = render(view([]));
    const strip = screen.getByRole("region");
    expect(strip).toHaveTextContent(/^$/);
    expect(strip).not.toHaveClass("border-2");
    rerender(view([], { showCalm: true }));
    expect(strip).toHaveTextContent(/^No alarms$/);
    expect(strip).toHaveClass("border-2");
    rerender(view([], { updatedAt: "2000-01-01T00:00:00Z" }));
    expect(strip).toHaveTextContent(/^No news for [\d,]+ min$/);
    expect(strip).toHaveClass("border-2");
    rerender(view([alarm("1")], { showCalm: true }));
    expect(strip).not.toHaveTextContent("No alarms");
    rerender(view([alarm("1")]));
    expect(strip).toHaveClass("border-2");
    // Without a source no dot stands before the time.
    expect(strip).not.toHaveTextContent("·");
  });

  it("has a shape of its own for each gravity and for one that is over", () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const shape = (part: Partial<Alarm>) => {
      const { container, unmount } = render(view([alarm("1", part)]));
      const mark = container.querySelector("[data-slot=alarm-strip-mark]");
      const drawn = mark?.innerHTML;
      unmount();
      return drawn;
    };
    const over = { endedAt: "2026-05-04T10:05:00Z" };
    const shapes = [
      shape({ severity: "critical" }),
      shape({ severity: "high" }),
      shape({ severity: "low" }),
      shape(over),
    ];
    expect(new Set(shapes).size).toBe(4);
    // One that is over looks the same whatever it was.
    expect(shape({ ...over, severity: "critical" })).toBe(shapes[3]);
  });

  it("tells whoever styles it where it stands", () => {
    const { rerender } = render(view([]));
    const strip = screen.getByRole("region");
    expect(strip).toHaveAttribute("data-state", "calm");
    rerender(view([alarm("1")]));
    expect(strip).toHaveAttribute("data-state", "unseen");
    rerender(view([seen("1")]));
    expect(strip).toHaveAttribute("data-state", "seen");
  });

  it("names whoever has seen one, on top and in the list", async () => {
    const { rerender } = render(view([alarm("1"), alarm("2")]));
    const strip = screen.getByRole("region");
    await userEvent.click(screen.getByRole("button", { name: "and 1 more" }));
    expect(strip).not.toHaveTextContent("Seen by");
    rerender(view([alarm("1"), seen("2")]));
    expect(screen.getByRole("listitem")).toHaveTextContent("High: Pump 2 · Seen by Ana");
    rerender(view([seen("1")]));
    expect(top()).toHaveTextContent("Seen by Ana");
    expect(strip).not.toHaveTextContent("more");
  });

  it("only reads when the page has nothing to do with a press", () => {
    render(view([alarm("1")]));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    render(view([alarm("2", { href: "#pump" })]));
    expect(screen.getByRole("link", { name: "Pump 2" })).toHaveAttribute("href", "#pump");
  });

  it("makes no link of an address that runs a script", () => {
    const list = [alarm("1", { href: " java\nscript:alert(1)" })];
    const onOpen = vi.fn();
    const { rerender } = render(view(list));
    expect(document.querySelector("a")).toBeNull();
    expect(screen.getByText("Pump 1")).toBeInTheDocument();
    rerender(view(list, { onOpen }));
    fireEvent.click(screen.getByRole("button", { name: "Pump 1" }));
    expect(onOpen).toHaveBeenCalledWith("1");
  });

  it("names the source, and says when its news are old", () => {
    const { container, rerender } = render(view([alarm("1", { source: "Hall 2" })]));
    // The dot stands outside: inside, a page from right to left puts it at the wrong end.
    expect(container.querySelector("[data-slot=alarm-strip-detail] bdi")?.textContent).toBe(
      "Hall 2",
    );
    expect(container).toHaveTextContent("Hall 2 · ");
    expect(container).not.toHaveTextContent("No news");
    rerender(view([alarm("1")], { updatedAt: "2000-01-01T00:00:00Z" }));
    expect(container).not.toHaveTextContent("Hall 2");
    expect(container).toHaveTextContent("No news for");
  });

  it("says why Seen did not work", async () => {
    render(view([alarm("1")], { onSeen: () => Promise.reject(new Error("Offline")) }));
    expect(screen.queryByText("Offline")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    expect(await screen.findByText("Offline")).toBeInTheDocument();
    expect(screen.getByText("Offline")).toHaveAttribute("role", "alert");
  });

  it.each(["no", undefined])("has words of its own for a refusal with %o", async (reason) => {
    render(view([alarm("1")], { onSeen: () => Promise.reject(reason) }));
    expect(screen.queryByText("That didn’t work. Try again.")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    expect(await screen.findByText("That didn’t work. Try again.")).toBeInTheDocument();
  });

  it("follows its link, and tells the page which one", () => {
    const onOpen = vi.fn();
    render(view([alarm("1", { href: "#pump" })], { onOpen }));
    expect(fireEvent.click(screen.getByRole("link", { name: "Pump 1" }))).toBe(true);
    expect(onOpen).toHaveBeenCalledWith("1");
  });

  it("says that one is fine again, and counts its comings", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const ended = alarm("1", { endedAt: "2026-05-04T10:05:00Z" });
    const { container, rerender } = render(view([alarm("1")]));
    rerender(view([alarm("1")]));
    expect(container).not.toHaveTextContent("times in 10 min");
    rerender(view([ended]));
    await passTime(300);
    expect(screen.getByRole("status")).toHaveTextContent("Pump 1 is fine again");
    rerender(view([alarm("1")]));
    await passTime(1000);
    expect(container).toHaveTextContent("2 times in 10 min");
  });

  it("lets a graver one come up as soon as the one that was held is seen", async () => {
    const props = { onSeen: vi.fn() };
    const { rerender } = render(view([alarm("1")], props));
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    rerender(view([seen("1")], props));
    expect(screen.getByRole("region")).toHaveFocus();
    rerender(view([seen("1"), alarm("2")], props));
    expect(top()).toHaveTextContent("Pump 2");
    // And that one is held in its turn, with the graver one in sight below it.
    rerender(view([seen("1"), alarm("2"), critical("3")], props));
    expect(top()).toHaveTextContent("Pump 2");
    expect(screen.getByText("Critical: Pump 3")).toBeVisible();
    rerender(view([seen("1"), critical("3")], props));
    expect(top()).toHaveTextContent("Pump 3");
    expect(screen.queryByText("Critical: Pump 3")).toBeNull();
  });

  it("marks one alarm for a double press and for a held key", async () => {
    const onSeen = vi.fn();
    render(<Three onSeen={onSeen} />);
    const button = screen.getByRole("button", { name: "Seen" });
    await userEvent.dblClick(button);
    expect(onSeen.mock.calls).toEqual([[["1"]]]);
    expect(top()).toHaveTextContent("Pump 2");
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(button, { key: "Enter", repeat: true })).toBe(false);
  });

  it("calls again for one that comes back after ten minutes, and forgets the old count", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const onAlarm = vi.fn();
    const live = (alarms: Alarm[]) => (
      <AlarmStrip alarms={alarms} onAlarm={onAlarm} locale="en-US" />
    );
    const { container, rerender } = render(live([alarm("1")]));
    await act(async () => {});
    rerender(live([]));
    rerender(live([alarm("1")]));
    await passTime(1000, 1000);
    expect(onAlarm).toHaveBeenCalledTimes(1);
    expect(container).toHaveTextContent("2 times in 10 min");
    await passTime(600_000, 60_000);
    expect(container).not.toHaveTextContent("times in 10 min");
    rerender(live([]));
    rerender(live([alarm("1")]));
    expect(onAlarm).toHaveBeenCalledTimes(2);
  });

  it("keeps the focus when an alarm further down goes from under it", async () => {
    const props = { onOpen: () => {} };
    const { rerender } = render(view([alarm("1"), alarm("2"), alarm("3")], props));
    await userEvent.click(screen.getByRole("button", { name: "and 2 more" }));
    act(() => screen.getByRole("button", { name: "Pump 3" }).focus());
    rerender(view([alarm("1"), alarm("2")], props));
    expect(screen.getByRole("region")).toHaveFocus();
  });

  it("has a button for what the page opens, and a link for an address", () => {
    const onOpen = vi.fn();
    render(view([alarm("1")], { onOpen }));
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Pump 1" }));
    expect(onOpen).toHaveBeenCalledWith("1");
  });

  it("shows a refusal at the alarm that it was about, and at no other", async () => {
    const props = { onSeen: () => Promise.reject(new Error("Offline")) };
    const { rerender } = render(view([alarm("1")], props));
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    expect(await screen.findByText("Offline")).toBeInTheDocument();
    rerender(view([alarm("2")], props));
    expect(screen.queryByText("Offline")).toBeNull();
  });

  it("calls out nothing that somebody has seen already", async () => {
    vi.useFakeTimers();
    const onAlarm = vi.fn();
    render(view([alarm("1", { seenBy: "Ana" })], { onAlarm }));
    await passTime(200);
    expect(screen.getByRole("region")).toHaveTextContent("Pump 1");
    expect(screen.queryByRole("alert")?.textContent ?? "").toBe("");
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it("asks nobody to mark one that is over", () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    render(view([alarm("1", { endedAt: "2026-05-04T10:05:00Z" })], { onSeen: () => {} }));
    expect(screen.getByRole("region")).toHaveTextContent("Pump 1 is fine again");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says all that are fine again at once", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const over = (id: string) => alarm(id, { endedAt: "2026-05-04T10:05:00Z" });
    const { rerender } = render(view([alarm("1"), alarm("2")]));
    rerender(view([over("1"), over("2")]));
    // The page draws again before it is read out.
    rerender(view([over("1"), over("2")], { size: "lg" }));
    await passTime(200);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Pump 1 is fine again. Pump 2 is fine again",
    );
  });

  it("holds the order while the focus is in it, also when it moves from one to the next", () => {
    const props = { onSeen: () => {}, onOpen: () => {} };
    const { rerender } = render(view([alarm("1")], props));
    const [title, button] = screen.getAllByRole("button");
    act(() => title?.focus());
    act(() => button?.focus());
    rerender(view([alarm("1"), critical("2")], props));
    expect(top()).toHaveTextContent("Pump 1");
    act(() => title?.focus());
    expect(top()).toHaveTextContent("Pump 1");
    act(() => title?.blur());
    expect(top()).toHaveTextContent("Pump 2");
  });

  it("lets the page listen too, and give it another name", () => {
    const heard = { onFocus: vi.fn(), onBlur: vi.fn(), onPointerEnter: vi.fn() };
    const { rerender } = render(
      <AlarmStrip alarms={[alarm("1")]} aria-label="Hall 2" {...heard} />,
    );
    const strip = screen.getByRole("region", { name: "Hall 2" });
    act(() => strip.focus());
    fireEvent.pointerEnter(strip);
    // Still under the pointer or in focus: the order holds until both have left.
    rerender(<AlarmStrip alarms={[alarm("1"), critical("2")]} aria-label="Hall 2" {...heard} />);
    fireEvent.pointerLeave(strip);
    expect(top()).toHaveTextContent("Pump 1");
    act(() => strip.blur());
    expect(top()).toHaveTextContent("Pump 2");
    for (const each of Object.values(heard)) expect(each).toHaveBeenCalledTimes(1);
  });
});

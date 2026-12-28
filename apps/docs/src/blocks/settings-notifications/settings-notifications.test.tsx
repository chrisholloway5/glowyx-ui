// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type NotificationActions, SettingsNotifications } from "./settings-notifications";
import * as data from "./settings-notifications-data";

// jsdom has none of this. A real browser is asked in the browser's own tests.
const ask = vi.fn(async () => Notification.permission);
vi.stubGlobal("isSecureContext", true);
vi.stubGlobal(
  "Notification",
  Object.assign(vi.fn(), { permission: "default", requestPermission: ask }),
);

afterEach(() => {
  cleanup();
  window.location.hash = "";
});

const { groups, labels, locks, notifications, pauses, ways } = data;
const { form } = labels;

testSectionContract(SettingsNotifications, {
  landmark: "none",
  level: 2,
  looks: [
    { notifications: { ...notifications, pausedUntil: "2026-06-19T08:00:00Z" }, now: data.now },
    { bouncedSince: "2026-06-16T07:00:00Z", hasBrowser: false },
    { browserState: "denied" },
    { browserState: "granted" },
    { ways: ways.map((way) => ({ ...way, disabled: way.id === "phone", reason: "Get the app" })) },
  ],
  data,
  addresses: ["quiet", "browser"],
  later: [
    ...[labels.pausedText, labels.goOn, labels.wentOn, labels.notSaved, labels.you],
    ...[labels.mendAddress, labels.browserOn, labels.browserWhy, labels.browserWhyText],
    ...[labels.browserAllow, labels.browserLater, labels.browserBlocked, labels.browserHelp],
    ...[labels.browserClose, labels.browserLost, labels.noQuiet, labels.nextDay, labels.summaryAt],
    ...[labels.noSummaryAt, labels.summaryDays, labels.noSummaryDays],
    ...[
      labels.error,
      labels.warning,
      form.saved,
      form.nothing,
      form.failed,
      form.leaveTitle,
      form.leaveText,
    ],
    ...[form.stay, form.leave, labels.offline, labels.sample],
  ],
});

const actionsWith = (own: Partial<NotificationActions> = {}): NotificationActions => ({
  saveTicks: async () => {},
  pause: async () => ({ ok: true, data: { until: "2099-06-19T08:00:00Z" } }),
  goOn: async () => {},
  saveTimes: async () => {},
  ...own,
});
const tick = (name: string) => screen.getByRole("checkbox", { name });
const button = (name: string) => screen.getByRole("button", { name });

describe("a tick", () => {
  it("has a name of its way and its row, for each cell that is there", () => {
    render(<SettingsNotifications />);
    for (const { rows } of groups) {
      for (const { id, label, without = [] } of rows) {
        for (const way of ways) {
          const name = labels.tick(way.label, label);
          const is = screen.queryByRole("checkbox", { name });
          if (without.includes(way.id)) expect(is).not.toBeInTheDocument();
          else expect(is, `${id}:${way.id}`).toBeInTheDocument();
        }
      }
    }
  });

  it("is saved at once, and says who changed it", async () => {
    const saveTicks = vi.fn(async () => {});
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    await userEvent.setup().click(tick("Mail: Somebody answers my note"));
    expect(saveTicks).toHaveBeenCalledWith([{ row: "answer", way: "mail", isOn: true }]);
    expect(tick("Mail: Somebody answers my note")).toBeChecked();
    expect(await screen.findByText(/^Last changed .* by you$/)).toBeInTheDocument();
  });

  it("goes back alone when it was refused, and its row says why", async () => {
    const saveTicks: NotificationActions["saveTicks"] = async ([first]) =>
      first?.row === "due" ? { ok: false, message: "Ask Priyanka." } : undefined;
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    const user = userEvent.setup();
    await user.click(tick("Phone: Somebody gives me a task"));
    await user.click(tick("Phone: A task of mine is due"));
    expect(await screen.findByText("Ask Priyanka.")).toBeInTheDocument();
    expect(tick("Phone: A task of mine is due")).not.toBeChecked();
    expect(tick("Phone: A task of mine is due")).toHaveAccessibleDescription("Ask Priyanka.");
    expect(tick("Phone: Somebody gives me a task")).not.toBeChecked();
    expect(screen.getByText(/^Last changed .* by you$/)).toBeInTheDocument();
  });

  it("without an answer can be changed again after a while, and says that none came", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const saveTicks = vi.fn<NotificationActions["saveTicks"]>(() => new Promise(() => {}));
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    const name = "Phone: A task of mine is due";
    fireEvent.click(tick(name));
    fireEvent.click(tick(name));
    expect(tick(name)).toBeChecked();
    expect(saveTicks).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(tick(name)).not.toBeChecked();
    expect(tick(name)).toHaveAccessibleDescription(labels.offline);
    fireEvent.click(tick(name));
    expect(saveTicks).toHaveBeenCalledTimes(2);
  });

  it("over a way sends all that it changes together, and brings all of them back", async () => {
    let refuse = () => {};
    const saveTicks = vi.fn(
      () =>
        new Promise<never>((_, reject) => {
          refuse = () => reject(new Error("offline"));
        }),
    );
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    await userEvent.setup().click(tick("Phone: all"));
    const [ticks] = saveTicks.mock.calls[0] as unknown as [readonly { way: string }[]];
    expect(ticks.length).toBeGreaterThan(2);
    expect(ticks.every(({ way }) => way === "phone")).toBe(true);
    expect(tick("Phone: Somebody joins a plan")).toBeChecked();
    refuse();
    expect(await screen.findByText(labels.manyNotSaved(ticks.length))).toBeInTheDocument();
    expect(tick("Phone: Somebody joins a plan")).not.toBeChecked();
    expect(tick("Phone: Somebody mentions me")).toBeChecked();
  });

  it("that was refused says why in words, whatever shape the answer has", async () => {
    const answers = [
      { ok: false, errors: { due: "Only by day." } },
      { ok: false, retryAfter: 30 },
    ] as const;
    let at = 0;
    const saveTicks: NotificationActions["saveTicks"] = async () => answers[at++];
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    const user = userEvent.setup();
    await user.click(tick("Phone: A task of mine is due"));
    expect(await screen.findByText("Only by day.")).toBeInTheDocument();
    await user.click(tick("Phone: A task of mine is due"));
    expect(await screen.findByText(labels.wait)).toBeInTheDocument();
  });

  it("over a way says why as well, and not only how many", async () => {
    const saveTicks = async () => ({ ok: false, message: "Ask Priyanka." }) as const;
    render(<SettingsNotifications actions={actionsWith({ saveTicks })} />);
    await userEvent.setup().click(tick("Phone: all"));
    expect(await screen.findByText(/^Ask Priyanka\. \d ticks weren’t saved/)).toBeInTheDocument();
  });

  it("stays when the page draws itself again, and goes with news of that tick alone", async () => {
    const page = (on = notifications.on) => (
      <SettingsNotifications notifications={{ ...notifications, on }} actions={actionsWith()} />
    );
    const { rerender } = render(page());
    const user = userEvent.setup();
    await user.click(tick("Mail: Somebody answers my note"));
    await user.click(tick("Phone: A task of mine is due"));
    rerender(page());
    expect(tick("Mail: Somebody answers my note")).toBeChecked();
    // Another tab has turned another one on.
    rerender(page({ ...notifications.on, joined: { app: true, mail: true } }));
    expect(tick("Mail: Somebody joins a plan")).toBeChecked();
    expect(tick("Mail: Somebody answers my note")).toBeChecked();
    // The page has heard of one of the two, and another tab has taken it back since.
    const answer = { app: true, phone: true };
    rerender(page({ ...notifications.on, answer: { ...answer, mail: true } }));
    rerender(page({ ...notifications.on, answer }));
    expect(tick("Mail: Somebody answers my note")).not.toBeChecked();
    expect(tick("Phone: A task of mine is due")).toBeChecked();
  });

  it("goes back when it is refused after the page has drawn itself again", async () => {
    let refuse = (_: { ok: false }) => {};
    const actions = actionsWith({
      saveTicks: () => new Promise((resolve) => (refuse = resolve)),
    });
    const page = () => (
      <SettingsNotifications notifications={{ ...notifications }} actions={actions} />
    );
    const { rerender } = render(page());
    await userEvent.setup().click(tick("Mail: Somebody answers my note"));
    rerender(page());
    expect(tick("Mail: Somebody answers my note")).toBeChecked();
    await act(async () => refuse({ ok: false }));
    expect(tick("Mail: Somebody answers my note")).not.toBeChecked();
    expect(screen.getByText(labels.notSaved)).toBeInTheDocument();
  });

  it("that can't be changed says why", () => {
    // The server may leave it out: it is on all the same.
    render(<SettingsNotifications notifications={{ ...notifications, on: {} }} />);
    const locked = tick("Mail: A new sign-in");
    expect(locked).toBeChecked();
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).toHaveAccessibleDescription(locks[0]?.reason);
  });
});

it("puts the focus on the row that an email names", async () => {
  window.location.hash = "#due";
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  render(<SettingsNotifications />);
  expect(tick("In the app: A task of mine is due")).toHaveFocus();
  window.location.hash = "#tips";
  fireEvent(window, new HashChangeEvent("hashchange"));
  await waitFor(() => expect(tick("Mail: Tips, once a month")).toHaveFocus());
  expect(scroll).toHaveBeenCalled();
});

it("survives an address that is no address", () => {
  window.location.hash = "#%E0%A4%A";
  expect(() => render(<SettingsNotifications />)).not.toThrow();
});

describe("a pause", () => {
  it("that has begun says so, also when the answer forgot until when", async () => {
    render(
      <SettingsNotifications
        actions={actionsWith({ pause: async () => ({ ok: true }) as never })}
      />,
    );
    await userEvent.setup().click(button(pauses[0]?.label ?? ""));
    expect(await screen.findByText(labels.pausedUnknown)).toBeInTheDocument();
  });

  it("doesn't take the focus from somebody who has gone on", async () => {
    type Until = { ok: true; data: { until: string } };
    let answer = (_: Until) => {};
    const pause = () =>
      new Promise<Until>((resolve) => {
        answer = resolve;
      });
    render(<SettingsNotifications actions={actionsWith({ pause })} />);
    const user = userEvent.setup();
    await user.click(button(pauses[0]?.label ?? ""));
    tick("Mail: Somebody answers my note").focus();
    await act(async () => answer({ ok: true, data: { until: "2099-06-19T08:00:00Z" } }));
    expect(screen.getByRole("heading", { name: /^Paused until/ })).not.toHaveFocus();
    expect(tick("Mail: Somebody answers my note")).toHaveFocus();
  });

  it.each([
    [{ ok: false, errors: { until: "Not at the weekend." } }, "Not at the weekend."],
    [{ ok: false, retryAfter: 60 }, labels.wait],
  ] as const)("that was refused says why: %o", async (answer, why) => {
    render(<SettingsNotifications actions={actionsWith({ pause: async () => answer })} />);
    await userEvent.setup().click(button(pauses[0]?.label ?? ""));
    expect(await screen.findByText(why)).toBeInTheDocument();
  });

  it("says until when, keeps every tick, and ends with a press", async () => {
    render(<SettingsNotifications notifications={{ ...notifications }} actions={actionsWith()} />);
    const user = userEvent.setup();
    const before = screen.getAllByRole("checkbox").map((one) => one.ariaChecked);
    await user.click(button(pauses[1]?.label ?? ""));
    const title = await screen.findByRole("heading", { name: /^Paused until Friday, June 19/ });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getAllByRole("checkbox").map((one) => one.ariaChecked)).toEqual(before);
    await user.click(button(labels.goOn));
    expect(await screen.findByText(labels.wentOn)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: labels.pause })).toHaveFocus();
  });

  it("that is over isn't shown any more", () => {
    const over = { ...notifications, pausedUntil: "2020-01-01T09:00:00Z" };
    render(<SettingsNotifications notifications={over} actions={actionsWith()} />);
    expect(screen.getByRole("heading", { name: labels.pause })).toBeInTheDocument();
  });

  it("that couldn't begin says so", async () => {
    render(<SettingsNotifications actions={actionsWith({ pause: async () => ({ ok: false }) })} />);
    await userEvent.setup().click(button(pauses[0]?.label ?? ""));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: labels.pause })).toBeInTheDocument();
  });
});

describe("the times", () => {
  const page = (times = notifications.times) => (
    <SettingsNotifications
      notifications={{ ...notifications, times: { ...times } }}
      actions={actionsWith()}
    />
  );
  const summary = () => screen.getByRole("switch", { name: labels.summary });
  const weekends = () => screen.getByRole("switch", { name: labels.weekends });

  it("aren't lost while somebody enters them and the page draws itself again", async () => {
    const { rerender } = render(page());
    await userEvent.setup().click(summary());
    rerender(page());
    expect(summary()).toBeChecked();
    // Another tab has saved something else, and both count.
    rerender(page({ ...notifications.times, isQuietAtWeekends: false }));
    expect(summary()).toBeChecked();
    expect(weekends()).not.toBeChecked();
  });

  it("follow the page where nothing was entered", () => {
    const { rerender } = render(page());
    rerender(page({ ...notifications.times, isQuietAtWeekends: false, hasSummary: true }));
    expect(weekends()).not.toBeChecked();
    expect(summary()).toBeChecked();
  });

  it("keep what was entered while their switch is off", async () => {
    const saveTimes = vi.fn(async () => {});
    render(<SettingsNotifications actions={actionsWith({ saveTimes })} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("switch", { name: labels.quiet }));
    expect(screen.queryByText(labels.quietTimes)).not.toBeInTheDocument();
    await user.click(button(form.save));
    await waitFor(() =>
      expect(saveTimes).toHaveBeenCalledWith(
        { ...notifications.times, isQuiet: false },
        expect.anything(),
      ),
    );
    expect(await screen.findByText(form.saved, { selector: "[data-slot] *" })).toBeInTheDocument();
    await user.click(screen.getByRole("switch", { name: labels.quiet }));
    const times = within(screen.getByRole("group", { name: labels.quietTimes }));
    expect(times.getAllByRole("spinbutton").map((part) => part.ariaValueNow)).toEqual(
      expect.arrayContaining(["19", "8"]),
    );
  });
});

describe("this browser", () => {
  it("is asked only after a line that says why", async () => {
    render(<SettingsNotifications />);
    const user = userEvent.setup();
    await user.click(button(labels.browserAsk));
    // It is fetched with the press.
    expect(await screen.findByText(labels.browserWhyText)).toBeInTheDocument();
    expect(button(labels.browserAllow)).toHaveFocus();
    expect(ask).not.toHaveBeenCalled();
    await user.click(button(labels.browserLater));
    expect(button(labels.browserAsk)).toHaveFocus();
  });

  it("that says yes puts the focus on the title, as its button has gone", async () => {
    ask.mockImplementationOnce(async () => {
      Object.assign(Notification, { permission: "granted" });
      return Notification.permission;
    });
    const onBrowserAllowed = vi.fn();
    render(<SettingsNotifications onBrowserAllowed={onBrowserAllowed} />);
    const user = userEvent.setup();
    await user.click(button(labels.browserAsk));
    await user.click(await screen.findByRole("button", { name: labels.browserAllow }));
    expect(await screen.findByText(labels.browserOn)).toBeInTheDocument();
    expect(onBrowserAllowed).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: labels.browser })).toHaveFocus(),
    );
    Object.assign(Notification, { permission: "default" });
  });

  it("that has said no is told how to change that", async () => {
    render(<SettingsNotifications browserState="denied" />);
    expect(screen.getByText(labels.browserBlocked)).toBeInTheDocument();
    await userEvent.setup().click(button(labels.browserHelp));
    expect((await screen.findAllByRole("listitem")).length).toBeGreaterThan(1);
  });

  it("says so when the line can't be fetched, and tries again with the next press", async () => {
    vi.doMock("./settings-notifications-prompt", () => {
      throw new Error("offline");
    });
    render(<SettingsNotifications />);
    const user = userEvent.setup();
    await user.click(button(labels.browserAsk));
    expect(await screen.findByText(labels.browserLost)).toBeInTheDocument();
    expect(button(labels.browserAsk)).toHaveFocus();
    vi.doUnmock("./settings-notifications-prompt");
    await user.click(button(labels.browserAsk));
    expect(await screen.findByText(labels.browserWhyText)).toBeInTheDocument();
    expect(screen.queryByText(labels.browserLost)).toBeNull();
  });

  it("leaves the focus where somebody has gone on to meanwhile", async () => {
    render(<SettingsNotifications />);
    const user = userEvent.setup();
    let answer = () => {};
    const slow = new Promise<void>((done) => {
      answer = done;
    });
    vi.doMock("./settings-notifications-prompt", async (original) => {
      await slow;
      return original();
    });
    await user.click(button(labels.browserAsk));
    const other = tick(labels.tick("Mail", "Somebody answers my note"));
    act(() => other.focus());
    await act(async () => answer());
    expect(await screen.findByText(labels.browserWhyText)).toBeInTheDocument();
    expect(other).toHaveFocus();
    vi.doUnmock("./settings-notifications-prompt");
  });
});

// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { multiplyMoney } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsUsage, type UsageActions } from "./settings-usage";
import type { Metered, UsageMonth } from "./settings-usage-data";
import * as data from "./settings-usage-data";

afterEach(cleanup);

const { labels, usage } = data;
const { metered } = usage;
const withMetered = (own: Partial<Metered>): UsageMonth => ({
  ...usage,
  metered: { ...metered, ...own },
});
const over = withMetered({ used: 10640, extra: "1.28" });

testSectionContract(SettingsUsage, {
  landmark: "none",
  level: 2,
  looks: [
    { usage: over },
    { usage: withMetered({ used: 10000, extra: null, isStopped: true }) },
    { usage: withMetered({ days: [571, 634], used: 1205 }) },
    { usage: null, limits: null },
    { limits: { tellAt: null, stopAt: "20.00" }, planHref: null },
  ],
  data,
  addresses: ["usage", "limits"],
  // The second list is there once somebody asks for it.
  later: metered.by[1]?.rows.map(({ name }) => name),
});

/** A promise that is settled by hand. */
function later<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const actionsWith = (own: Partial<UsageActions> = {}): UsageActions => ({
  loadMonth: vi.fn(async () => null),
  saveLimits: vi.fn(async () => {}),
  ...own,
});
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const previous = () => button(/^Month before/);
const monthOf = (month: string, used: number): UsageMonth => ({
  month,
  countedUntil: null,
  metered: { ...metered, used, days: [used], forecast: null, startsAgain: null, by: [] },
  others: [],
});

describe("the numbers", () => {
  it("add up in the sample, to the cent", () => {
    expect(metered.days.reduce((sum, one) => sum + one, 0)).toBe(metered.used);
    const more = (metered.forecast?.used ?? 0) - (metered.included ?? 0);
    expect(metered.forecast?.extra).toBe(multiplyMoney("2.00", more / 1000, data.currency));
  });

  it("are written out for eyes and for screen readers, with the day it starts again", () => {
    render(<SettingsUsage />);
    expect(screen.getByRole("meter", { name: "Requests" })).toHaveAttribute(
      "aria-valuetext",
      "8,240 of 10,000 requests",
    );
    expect(screen.getByText(/Starts again on July 1, 2026\./)).toBeVisible();
    // 9 of 9 seats is no fault, and nothing there starts again.
    const people = screen.getByText("9 of 9 seats").closest("li") as HTMLElement;
    expect(within(people).getByText(labels.states.full)).toBeVisible();
    expect(people).toHaveTextContent(labels.stays);
    expect(screen.getAllByText(labels.states.near)).toHaveLength(1);
  });

  it("say how old they are", () => {
    render(<SettingsUsage />);
    expect(screen.getByText(/Counted up to June 18, 2026 at 10:30/)).toBeVisible();
  });

  it("have a rest, so that the shares are those of the whole", async () => {
    render(<SettingsUsage />);
    const list = () => screen.getByRole("figure", { name: /^By / });
    expect(list()).toHaveTextContent(/Harbour festival.*61%/);
    expect(list()).toHaveTextContent(/Everything else.*366/);
    await userEvent.click(screen.getByRole("radio", { name: "By person" }));
    expect(list()).toHaveTextContent(/Priyanka Venkataraghavan.*Ada Berg/);
    expect(list()).toHaveTextContent(/Everything else.*313/);
  });
});

describe("the forecast", () => {
  it("says what it will cost", () => {
    render(<SettingsUsage />);
    expect(
      screen.getByText(
        /about 13,700 requests by June 30, 2026\. That is 3,700 more .* costs \$7\.40\./,
      ),
    ).toBeVisible();
  });

  it("isn't there before the fifth day", () => {
    const early = withMetered({ days: [571, 634, 602, 588], used: 2395 });
    const { rerender } = render(<SettingsUsage usage={early} />);
    expect(screen.getByText(labels.tooEarly)).toBeVisible();
    expect(screen.queryByText(/At this pace/)).toBeNull();
    rerender(<SettingsUsage usage={withMetered({ days: [571, 634, 602, 588, 547] })} />);
    expect(screen.getByText(/At this pace/)).toBeVisible();
  });

  it("knows of a stop that comes first, and of a plan that ends at its limit", () => {
    const { rerender } = render(<SettingsUsage limits={{ tellAt: 80, stopAt: "5.00" }} />);
    expect(screen.getByText(/your stop at \$5\.00 comes first/)).toBeVisible();
    // As numbers: as texts "10.00" would be less than "7.40".
    rerender(<SettingsUsage limits={{ tellAt: 80, stopAt: "10.00" }} />);
    expect(screen.getByText(/costs \$7\.40/)).toBeVisible();
    const ends = withMetered({ extra: null, forecast: { used: 13700, extra: null } });
    rerender(<SettingsUsage usage={ends} />);
    expect(
      screen.getByText(/3,700 more than the plan holds, and those would be refused/),
    ).toBeVisible();
    expect(screen.queryByRole("switch", { name: labels.stop })).toBeNull();
  });
});

describe("above the limit", () => {
  it("says what it costs, or what is refused and until when", () => {
    const { rerender } = render(<SettingsUsage usage={over} />);
    expect(screen.getByText("The 10,000 included requests are used up")).toBeVisible();
    expect(
      screen.getByText(/on the next bill: \$1\.28 so far\. It starts again on July 1/),
    ).toBeVisible();
    expect(screen.getByRole("meter", { name: "Requests" })).toHaveAttribute(
      "aria-valuetext",
      "10,640 of 10,000 requests",
    );
    rerender(<SettingsUsage usage={withMetered({ used: 10000, extra: null, isStopped: true })} />);
    expect(screen.getAllByText("New requests are refused")[0]).toBeVisible();
    expect(screen.getByText(/no answer until July 1, 2026/)).toBeVisible();
    expect(screen.queryByText(/At this pace|Your stop/)).toBeNull();
  });

  it("names the own stop, and where to raise it", () => {
    render(
      <SettingsUsage
        usage={withMetered({ used: 20000, extra: "20.00", isStopped: true })}
        limits={{ tellAt: null, stopAt: "20.00" }}
      />,
    );
    expect(screen.getByText(/Your stop at \$20\.00 is reached\. You can raise it/)).toBeVisible();
  });
});

describe("another month", () => {
  it("shows no numbers under the wrong name while it is on its way", async () => {
    const answer = later<UsageMonth | null>();
    const loadMonth = vi.fn(() => answer.promise);
    render(<SettingsUsage actions={actionsWith({ loadMonth })} />);
    await userEvent.click(previous());
    expect(screen.queryByText("8,240 of 10,000 requests")).toBeNull();
    expect(screen.getByRole("heading", { name: "Used in May 2026" })).toBeVisible();
    await waitFor(() => expect(loadMonth).toHaveBeenCalledWith("2026-05", expect.anything()));
    await act(async () => answer.resolve(monthOf("2026-05", 9412)));
    expect(screen.getByText("9,412 of 10,000 requests")).toBeVisible();
    expect(screen.getByText(/9,412 requests in all\. The plan held that\./)).toBeVisible();
    expect(screen.getByText(labels.counted(null))).toBeVisible();
    // Neither a day to come nor a pace belongs to a month that is over.
    expect(screen.queryByText(/Starts again|At this pace/)).toBeNull();
    expect(screen.queryByText(labels.states.near)).toBeNull();
  });

  it("belongs to the last press, whatever answer comes last", async () => {
    const answers: Record<string, ReturnType<typeof later<UsageMonth | null>>> = {
      "2026-05": later(),
      "2026-04": later(),
    };
    const loadMonth = vi.fn((month: string) => answers[month]?.promise ?? Promise.resolve(null));
    render(<SettingsUsage actions={actionsWith({ loadMonth })} />);
    await userEvent.click(previous());
    await waitFor(() => expect(loadMonth).toHaveBeenCalledTimes(1));
    await userEvent.click(previous());
    await waitFor(() => expect(loadMonth).toHaveBeenCalledTimes(2));
    await act(async () => answers["2026-04"]?.resolve(monthOf("2026-04", 7265)));
    await act(async () => answers["2026-05"]?.resolve(monthOf("2026-05", 9412)));
    expect(screen.getByText("7,265 of 10,000 requests")).toBeVisible();
    expect(screen.queryByText(/9,412/)).toBeNull();
  });

  it("says when no answer came, and tries again with the same button", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const second = later<UsageMonth | null>();
    const loadMonth = vi
      .fn<UsageActions["loadMonth"]>()
      .mockRejectedValueOnce(new Error("No answer"))
      .mockReturnValueOnce(second.promise);
    render(<SettingsUsage actions={actionsWith({ loadMonth })} />);
    await userEvent.click(previous());
    expect(await screen.findByText(labels.noAnswer)).toBeVisible();
    await userEvent.click(button(labels.again));
    expect(button(labels.again)).toHaveFocus();
    await act(async () => second.resolve(null));
    expect(screen.getByText(labels.none)).toBeVisible();
    expect(screen.getByRole("heading", { name: "Used in May 2026" })).toHaveFocus();
    quiet.mockRestore();
  });

  it("makes room for the next one when it begins while the page is open", async () => {
    const actions = actionsWith({ loadMonth: async (month) => monthOf(month, 9412) });
    const { rerender } = render(<SettingsUsage actions={actions} />);
    await userEvent.click(previous());
    await screen.findByText("9,412 of 10,000 requests");
    await userEvent.click(button(labels.thisMonth));
    expect(button(labels.thisMonth)).toHaveFocus();
    expect(screen.getByText("8,240 of 10,000 requests")).toBeVisible();
    const july = { ...withMetered({ used: 12, days: [12] }), month: "2026-07" };
    rerender(<SettingsUsage actions={actions} usage={july} />);
    expect(screen.getByText("12 of 10,000 requests")).toBeVisible();
  });
});

describe("the stop", () => {
  const stop = () => screen.getByRole("switch", { name: labels.stop });
  const save = () => button(/^Save/);
  const sum = () => screen.getByRole("textbox", { name: /At most on top/ });

  it("is off at first, asks once, and says what will stop", async () => {
    const actions = actionsWith();
    render(<SettingsUsage actions={actions} />);
    expect(stop()).not.toBeChecked();
    await userEvent.click(stop());
    await userEvent.click(save());
    const question = await screen.findByRole("alertdialog", { name: "Stop at $20.00?" });
    expect(question).toHaveTextContent(/new requests are refused until the next month/);
    expect(actions.saveLimits).not.toHaveBeenCalled();
    await userEvent.click(within(question).getByRole("button", { name: labels.ask }));
    await waitFor(() =>
      expect(actions.saveLimits).toHaveBeenCalledWith(
        { tellAt: 80, stopAt: "20.00" },
        expect.anything(),
      ),
    );
    // Another sum is no new stop.
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await userEvent.clear(sum());
    await userEvent.type(sum(), "32.50");
    await userEvent.click(save());
    await waitFor(() => expect(actions.saveLimits).toHaveBeenCalledTimes(2));
    expect(actions.saveLimits).toHaveBeenLastCalledWith(
      { tellAt: 80, stopAt: "32.50" },
      expect.anything(),
    );
  });

  it("saves nothing when somebody leaves it, and says nothing went wrong", async () => {
    const actions = actionsWith();
    render(<SettingsUsage actions={actions} />);
    await userEvent.click(stop());
    await userEvent.click(save());
    await userEvent.click(await screen.findByRole("button", { name: labels.cancel }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(actions.saveLimits).not.toHaveBeenCalled();
    expect(stop()).toBeChecked();
    expect(screen.queryByText(labels.form.failed)).toBeNull();
    expect(save()).toBeEnabled();
  });

  it("asks again for a sum that is spent already, as it holds at once", async () => {
    const actions = actionsWith();
    render(
      <SettingsUsage usage={over} limits={{ tellAt: null, stopAt: "20.00" }} actions={actions} />,
    );
    await userEvent.clear(sum());
    await userEvent.type(sum(), "1");
    await userEvent.click(save());
    const question = await screen.findByRole("alertdialog", { name: "Stop at $1.00?" });
    expect(question).toHaveTextContent(
      /has cost \$1\.28 on top already, so new requests are refused at once/,
    );
    await userEvent.click(within(question).getByRole("button", { name: labels.ask }));
    await waitFor(() =>
      expect(actions.saveLimits).toHaveBeenCalledWith(
        { tellAt: null, stopAt: "1.00" },
        expect.anything(),
      ),
    );
  });

  it("below what is spent already counts for the whole page once it is saved", async () => {
    render(
      <SettingsUsage
        usage={over}
        limits={{ tellAt: null, stopAt: "20.00" }}
        actions={actionsWith()}
      />,
    );
    expect(screen.getByText(/on the next bill: \$1\.28 so far/)).toBeVisible();
    await userEvent.clear(sum());
    await userEvent.type(sum(), "1");
    await userEvent.click(save());
    await userEvent.click(await screen.findByRole("button", { name: labels.ask }));
    expect(await screen.findByText(/Your stop at \$1\.00 is reached/)).toBeVisible();
    // Nothing goes on any more, so no bill and no pace may say so.
    expect(screen.queryByText(/on the next bill: |At this pace/)).toBeNull();
  });

  it("that was raised is reached no more, and changes the forecast", async () => {
    const stopped = withMetered({ used: 10640, extra: "1.28", isStopped: true });
    const { rerender } = render(
      <SettingsUsage
        usage={stopped}
        limits={{ tellAt: null, stopAt: "1.00" }}
        actions={actionsWith()}
      />,
    );
    await userEvent.clear(sum());
    await userEvent.type(sum(), "5");
    await userEvent.click(save());
    expect(await screen.findByText(/your stop at \$5\.00 comes first/)).toBeVisible();
    expect(screen.queryByText(/is reached|New requests are refused/)).toBeNull();
    // Your server has the last word once the page hands in what it says.
    rerender(<SettingsUsage usage={stopped} limits={{ tellAt: null, stopAt: "5.00" }} />);
    expect(screen.getByText(/Your stop at \$5\.00 is reached/)).toBeVisible();
  });

  it("is the one that your server keeps, when that is another", async () => {
    const saveLimits = async () => ({ ok: true as const, data: { stopAt: "15.00" } });
    render(
      <SettingsUsage
        limits={{ tellAt: 80, stopAt: "20.00" }}
        actions={actionsWith({ saveLimits })}
      />,
    );
    await userEvent.clear(sum());
    await userEvent.type(sum(), "500");
    await userEvent.click(save());
    expect(await screen.findByText(labels.form.saved)).toBeVisible();
    await waitFor(() => expect(sum()).toHaveValue("$15.00"));
    expect(screen.getByText(labels.form.saved)).toBeVisible();
  });

  it("stays on your server when the plan has no use for it, and isn't asked for once more", async () => {
    const actions = actionsWith();
    const share = () => screen.getByRole("textbox", { name: /At this share/ });
    const page = (metered: Partial<Metered>) => (
      <SettingsUsage
        usage={withMetered(metered)}
        limits={{ tellAt: 80, stopAt: "1" }}
        actions={actions}
      />
    );
    const { rerender } = render(page({ extra: null, forecast: null }));
    await userEvent.clear(share());
    await userEvent.type(share(), "70");
    await userEvent.click(save());
    const saved = { tellAt: 70, stopAt: "1" };
    expect(actions.saveLimits).toHaveBeenLastCalledWith(saved, expect.anything());
    // The same sum in other digits is no new stop, also where it is spent.
    rerender(page({ used: 10640, extra: "1.28", isStopped: true }));
    await userEvent.clear(share());
    await userEvent.type(share(), "60");
    await userEvent.click(save());
    await waitFor(() => expect(actions.saveLimits).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("isn't lost while it is typed and another tab saves a notice", async () => {
    const page = (tellAt: number) => (
      <SettingsUsage limits={{ tellAt, stopAt: "20.00" }} actions={actionsWith()} />
    );
    const { rerender } = render(page(80));
    await userEvent.clear(sum());
    await userEvent.type(sum(), "32.50");
    rerender(page(60));
    expect(sum()).toHaveValue("32.50");
    expect(screen.getByRole("textbox", { name: /At this share/ })).toHaveValue("60%");
  });

  it("needs a sum, and a notice needs a share", async () => {
    const actions = actionsWith();
    render(<SettingsUsage actions={actions} limits={{ tellAt: 80, stopAt: "20.00" }} />);
    await userEvent.clear(sum());
    await userEvent.clear(screen.getByRole("textbox", { name: /At this share/ }));
    await userEvent.click(save());
    expect(await screen.findByText(labels.noStopAt)).toBeVisible();
    expect(screen.getByText(labels.noTellAt)).toBeVisible();
    expect(actions.saveLimits).not.toHaveBeenCalled();
  });

  it("goes no further than a sum that can be counted to the cent", async () => {
    const actions = actionsWith();
    render(<SettingsUsage actions={actions} limits={{ tellAt: 80, stopAt: "20.00" }} />);
    await userEvent.clear(sum());
    await userEvent.type(sum(), "99999999999999999");
    await userEvent.click(save());
    await waitFor(() => expect(actions.saveLimits).toHaveBeenCalledTimes(1));
    const kept = { tellAt: 80, stopAt: "1000000000.00" };
    expect(actions.saveLimits).toHaveBeenLastCalledWith(kept, expect.anything());
    expect(sum()).toHaveValue("$1,000,000,000.00");
    expect(screen.queryByText(labels.form.failed)).toBeNull();
  });

  it("keeps what is chosen when no answer came", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const saveLimits = async () => Promise.reject(new Error("No answer"));
    render(<SettingsUsage actions={actionsWith({ saveLimits })} />);
    await userEvent.click(screen.getByRole("switch", { name: labels.tell }));
    await userEvent.click(save());
    expect(await screen.findByText(labels.form.failed)).toBeVisible();
    expect(screen.getByRole("switch", { name: labels.tell })).not.toBeChecked();
    quiet.mockRestore();
  });
});

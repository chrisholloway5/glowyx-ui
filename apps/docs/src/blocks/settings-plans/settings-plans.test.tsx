// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type PlanPickerOption, sumMoney } from "glowyx-ui";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type PlanActions, SettingsPlans } from "./settings-plans";
import * as data from "./settings-plans-data";
import { pretend } from "./settings-plans-sample";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const { labels, current } = data;
const { signal } = new AbortController();
const coming = { plan: "studio", period: "month", seats: 8, date: "2026-07-15" } as const;

testSectionContract(SettingsPlans, {
  landmark: "region",
  level: 2,
  looks: [
    { current: { plan: "studio", period: "year", seats: 412 }, people: 400 },
    { coming },
    { locked: { reason: "Ada Berg looks after the plan." } },
  ],
  data,
  addresses: ["plans", "seats"],
  // The picker has a radio button in place of their links.
  later: ["Choose Starter", "Choose Studio"],
});

const now: data.PlanQuote = {
  startsAt: "now",
  lines: [
    { text: "Studio for 10 people, until July 15", amount: "108.00" },
    { text: "Credit for the rest of your plan", amount: "-97.20" },
  ],
  dueNow: "10.80",
  next: { amount: "120.00", date: "2026-07-15" },
};
const onItsDay: data.PlanQuote = {
  startsAt: "2026-07-15",
  lines: [],
  dueNow: "0.00",
  next: { amount: "45.00", date: "2026-07-15" },
};
/** An answer that comes when the test says so. */
function later() {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
const actionsWith = (own: Partial<PlanActions> = {}) => ({
  quote: vi.fn(async (): Promise<data.PlanQuote> => now),
  change: vi.fn(async () => {}),
  ...own,
});
const more = () => userEvent.click(screen.getByRole("button", { name: labels.moreSeats }));
const choose = (name: RegExp) => userEvent.click(screen.getByRole("radio", { name }));
const button = (name: string) => screen.findByRole("button", { name }, { timeout: 3000 });

describe("what one has", () => {
  it("is chosen at first, and nothing can be pressed or asked", () => {
    const actions = actionsWith();
    render(<SettingsPlans actions={actions} />);
    expect(screen.getByRole("radio", { name: /Studio.*Your plan now/ })).toBeChecked();
    expect(screen.getByText(labels.unchanged)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pay|Change/ })).toBeNull();
    expect(actions.quote).not.toHaveBeenCalled();
  });

  it("stands beside what the others have more or less", () => {
    render(<SettingsPlans />);
    const starter = screen.getByText(labels.less).parentElement as HTMLElement;
    expect(within(starter).getByText("Files: 5 GB")).toBeInTheDocument();
    expect(within(starter).getByText("Without: Roles of your own")).toBeInTheDocument();
    const company = screen.getByText(labels.more).parentElement as HTMLElement;
    expect(within(company).getByText("Files: 1 TB")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Talk to us/ })).toBeInTheDocument();
  });

  it("shows the sum of a year beside the sum of a month", async () => {
    render(<SettingsPlans actions={actionsWith()} />);
    await choose(/By the year/);
    expect(screen.getByText("$1,080 once a year")).toBeInTheDocument();
    expect(screen.getByText("$90")).toBeInTheDocument();
  });

  it("has one switch for the period, in its own words, also when a plan has no price for a year", async () => {
    const plans = data.plans.map(
      (plan): PlanPickerOption =>
        plan.id === "starter" ? { ...plan, price: undefined, prices: { month: "5.00" } } : plan,
    );
    render(<SettingsPlans plans={plans} actions={actionsWith()} />);
    await choose(/^By the year/);
    expect(await screen.findByText(data.pickerLabels.shown("year"))).toBeInTheDocument();
    expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    expect(screen.getAllByText(/less by the year/)).toHaveLength(1);
    expect(screen.queryByText(/Save|Monthly|Yearly/)).toBeNull();
  });

  it("can't be switched to another period while the change is on its way", async () => {
    const { promise, resolve } = later();
    render(<SettingsPlans actions={actionsWith({ change: vi.fn(() => promise) })} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    const year = screen.getByRole("radio", { name: /^By the year/ });
    expect(year).toHaveAttribute("aria-disabled", "true");
    await act(async () => resolve());
  });
});

describe("the sum", () => {
  it("on the button is the one in the lines", async () => {
    const actions = actionsWith();
    render(<SettingsPlans actions={actions} />);
    await more();
    const pay = await button("Pay $10.80 and change");
    expect(sumMoney(["108.00", "-97.20"], "USD")).toBe("10.80");
    expect(screen.getByText(labels.said("$10.80"))).toBeInTheDocument();
    await userEvent.click(pay);
    expect(actions.change).toHaveBeenCalledWith(
      { ...current, seats: 10, dueNow: "10.80", key: expect.any(String) },
      expect.anything(),
    );
    expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    expect(screen.getByText(/You have Studio for 10 people/)).toBeInTheDocument();
  });

  it("adds up in the sample too", async () => {
    for (const choice of [
      { ...current, seats: 11 },
      { ...current, period: "year" as const },
    ]) {
      const { lines, dueNow } = await pretend.quote(choice, { signal });
      const amounts = lines.map(({ amount }) => amount);
      expect(sumMoney(amounts, "USD")).toBe(dueNow);
      expect(dueNow).toBe(choice.period === "year" ? "982.80" : "21.60");
    }
  });

  it("of an older choice is dropped when it comes late", async () => {
    const answers: ((quote: data.PlanQuote) => void)[] = [];
    const quote = vi.fn(() => new Promise<data.PlanQuote>((resolve) => void answers.push(resolve)));
    render(<SettingsPlans actions={actionsWith({ quote })} />);
    await more();
    await waitFor(() => expect(answers).toHaveLength(1));
    await more();
    await waitFor(() => expect(answers).toHaveLength(2));
    answers[1]?.({ ...now, dueNow: "21.60" });
    await button("Pay $21.60 and change");
    answers[0]?.(now);
    await Promise.resolve();
    expect(screen.queryByRole("button", { name: "Pay $10.80 and change" })).toBeNull();
    expect(await button("Pay $21.60 and change")).toBeInTheDocument();
  });

  it("can be asked for again, and without it there is no button", async () => {
    const quote = vi
      .fn<PlanActions["quote"]>()
      .mockRejectedValueOnce(new Error("no answer"))
      .mockResolvedValue(now);
    render(<SettingsPlans actions={actionsWith({ quote })} />);
    await more();
    expect(await screen.findByText(labels.notWorkedOut)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pay|Change/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: labels.retry }));
    expect(await button("Pay $10.80 and change")).toBeInTheDocument();
  });
});

describe("a smaller plan", () => {
  it("lists what is over its limits, each with a way to clear it, and has no button", async () => {
    render(<SettingsPlans />);
    await choose(/Starter/);
    expect(await screen.findByText(labels.over, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText("9 people, and Starter holds 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Remove people" })).toHaveAttribute("href", "#members");
    expect(screen.getByText(labels.losses)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pay|Change/ })).toBeNull();
  });

  it("starts on its day, says so, and can be taken back until then", async () => {
    const quote = vi.fn(async () => onItsDay);
    const actions = actionsWith({ quote });
    render(<SettingsPlans actions={actions} people={4} />);
    await choose(/Starter/);
    await userEvent.click(await button("Change on July 15, 2026"));
    expect(await screen.findByText(labels.doneOn("July 15, 2026"))).toBeInTheDocument();
    expect(screen.getByText(/From July 15, 2026 you have Starter for 9 people/)).toBeVisible();
    expect(screen.getByText(labels.alreadyChosen)).toBeInTheDocument();
    quote.mockResolvedValue({ ...onItsDay, startsAt: "now" });
    await choose(/Studio/);
    await userEvent.click(await button("Stay with Studio"));
    expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
    expect(screen.queryByText(/From July 15, 2026/)).toBeNull();
  });
});

describe("a payment", () => {
  it("that is refused says why, asks for the sum again and is a new try after that", async () => {
    const keys: string[] = [];
    const change = vi.fn(async ({ key }: { key: string }) => {
      keys.push(key);
      return { ok: false as const, message: "Your bank said no." };
    });
    const actions = actionsWith({ change });
    render(<SettingsPlans actions={actions} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText("Your bank said no.")).toBeInTheDocument();
    await waitFor(() => expect(actions.quote).toHaveBeenCalledTimes(2));
    await userEvent.click(await button("Pay $10.80 and change"));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).not.toBe(keys[1]);
    expect(screen.getByRole("textbox", { name: labels.seats })).toHaveValue("10");
  });

  it("can be sent from a page without https, which has no `randomUUID`", async () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    onTestFinished(() => void vi.unstubAllGlobals());
    const actions = actionsWith();
    render(<SettingsPlans actions={actions} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
    expect(actions.change).toHaveBeenCalledWith(
      expect.objectContaining({ key: expect.stringMatching(/.{12,}/) }),
      expect.anything(),
    );
  });

  it("without an answer claims nothing, and is tried again as the same one", async () => {
    const keys: string[] = [];
    const change = vi.fn(async ({ key }: { key: string }) => {
      keys.push(key);
      throw new Error("no answer");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<SettingsPlans actions={actionsWith({ change })} />);
    await more();
    const pay = await button("Pay $10.80 and change");
    await userEvent.click(pay);
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    await userEvent.click(pay);
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toBe(keys[1]);
    vi.restoreAllMocks();
  });
});

describe("a change without an answer", () => {
  it("is the same one also after another change was refused in between", async () => {
    const sent: { seats: number; key: string }[] = [];
    const change = vi.fn(async ({ seats, key }: { seats: number; key: string }) => {
      sent.push({ seats, key });
      if (seats === 11) return { ok: false as const, message: "Your bank said no." };
      throw new Error("no answer");
    });
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => quiet.mockRestore());
    render(<SettingsPlans actions={actionsWith({ change })} />);
    const pay = async () => userEvent.click(await button("Pay $10.80 and change"));
    await more();
    await pay();
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    await more();
    expect(await screen.findByText(labels.unsure)).toBeInTheDocument();
    await pay();
    await screen.findByText("Your bank said no.");
    // Nobody knows about the first one yet: it is still said, and sent as the same one.
    await userEvent.click(screen.getByRole("button", { name: labels.fewerSeats }));
    await pay();
    await waitFor(() => expect(sent.map(({ seats }) => seats)).toEqual([10, 11, 10]));
    expect(sent[2]?.key).toBe(sent[0]?.key);
    expect(sent[1]?.key).not.toBe(sent[0]?.key);
  });

  it("is the same one also when somebody has joined in between", async () => {
    const change = vi
      .fn<PlanActions["change"]>()
      .mockRejectedValueOnce(new Error("no answer"))
      .mockResolvedValueOnce(undefined);
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => quiet.mockRestore());
    const actions = actionsWith({ change });
    const { rerender } = render(<SettingsPlans actions={actions} people={8} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    await screen.findByText(labels.offline);
    rerender(<SettingsPlans actions={actions} people={9} />);
    await userEvent.click(await button("Pay $10.80 and change"));
    await waitFor(() => expect(change).toHaveBeenCalledTimes(2));
    expect(change.mock.calls[1]?.[0].key).toBe(change.mock.calls[0]?.[0].key);
  });

  it("is the same one also after a reload, once it has a name to be kept as", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => quiet.mockRestore());
    const keys: string[] = [];
    const visit = async (keepAs: string | undefined, isLost: boolean) => {
      cleanup();
      const change = vi.fn(async ({ key }: { key: string }) => {
        keys.push(key);
        if (isLost) throw new Error("no answer");
      });
      render(<SettingsPlans actions={actionsWith({ change })} keepAs={keepAs} />);
      await more();
      await userEvent.click(await button("Pay $10.80 and change"));
      await screen.findByText(isLost ? labels.offline : labels.done("Studio"));
    };
    await visit("plan-7", true);
    expect(JSON.stringify({ ...sessionStorage })).toContain(keys[0]);
    // Another workspace pays for itself.
    await visit("plan-8", true);
    expect(keys[1]).not.toBe(keys[0]);
    await visit("plan-7", false);
    expect(keys[2]).toBe(keys[0]);
    // It has an answer by now.
    await visit("plan-7", true);
    expect(keys[3]).not.toBe(keys[0]);
    // The page says that it went through, so the same change is a new one once somebody has gone back.
    cleanup();
    render(<SettingsPlans keepAs="plan-7" current={{ ...current, seats: 10 }} />);
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(keys[3]);
    await visit("plan-7", true);
    expect(keys[4]).not.toBe(keys[3]);
    // Without a name nobody knows whose change it was.
    sessionStorage.clear();
    await visit(undefined, true);
    await visit(undefined, true);
    expect(keys[6]).not.toBe(keys[5]);
    expect(sessionStorage).toHaveLength(0);
  }, 30_000);

  it("is still spoken of once another change was refused", async () => {
    const change = vi
      .fn<PlanActions["change"]>()
      .mockRejectedValueOnce(new Error("no answer"))
      .mockResolvedValueOnce({ ok: false, message: "Your bank said no." });
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => quiet.mockRestore());
    render(<SettingsPlans actions={actionsWith({ change })} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    await screen.findByText(labels.offline);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    await screen.findByText("Your bank said no.");
    await more();
    expect(await screen.findByText(labels.unsure)).toBeInTheDocument();
  });
});

describe("a page that hands in something newer", () => {
  const seats = () => screen.getByRole("textbox", { name: labels.seats });

  it("offers nothing to pay as long as nothing was chosen here", async () => {
    const actions = actionsWith();
    const { rerender } = render(<SettingsPlans actions={actions} />);
    // Somebody else took a tenth person meanwhile.
    rerender(<SettingsPlans actions={actions} current={{ ...current, seats: 10 }} />);
    expect(seats()).toHaveValue("10");
    expect(screen.getByText(labels.unchanged)).toBeVisible();
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(actions.quote).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Pay|Change/ })).toBeNull();
  });

  it("has the sum worked out anew, as it stood for a change from something else", async () => {
    const quote = vi.fn(async (): Promise<data.PlanQuote> => now);
    const actions = actionsWith({ quote });
    const { rerender } = render(<SettingsPlans actions={actions} />);
    await choose(/By the year/);
    await button("Pay $10.80 and change");
    quote.mockResolvedValue({ ...now, dueNow: "982.80" });
    rerender(<SettingsPlans actions={actions} current={{ ...current, seats: 10 }} people={10} />);
    expect(screen.queryByRole("button", { name: "Pay $10.80 and change" })).toBeNull();
    await userEvent.click(await button("Pay $982.80 and change"));
    // The year was chosen here, and the ten people are those that are there now.
    expect(actions.change).toHaveBeenCalledWith(
      { plan: "studio", period: "year", seats: 10, dueNow: "982.80", key: expect.any(String) },
      expect.anything(),
    );
  });

  it("isn't overruled by an older change, and the same change is a new one then", async () => {
    const keys: string[] = [];
    const change = vi.fn(async ({ key }: { key: string }) => void keys.push(key));
    const actions = actionsWith({ change });
    const { rerender } = render(<SettingsPlans actions={actions} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
    rerender(<SettingsPlans actions={actions} current={{ ...current, seats: 10 }} />);
    // Somebody else went back to nine.
    rerender(<SettingsPlans actions={actions} current={{ ...current }} />);
    expect(seats()).toHaveValue("9");
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).not.toBe(keys[1]);
  });

  it("while a payment is under way changes neither the button nor what was bought", async () => {
    const answer = later();
    const change = vi.fn(() => answer.promise);
    const actions = actionsWith({ change });
    const { rerender } = render(<SettingsPlans actions={actions} />);
    await more();
    const pay = await button("Pay $10.80 and change");
    await userEvent.click(pay);
    rerender(<SettingsPlans actions={actions} current={{ ...current, period: "year" }} />);
    expect(pay).toBeVisible();
    expect(screen.getByRole("radio", { name: /Starter/ })).toHaveAttribute("aria-disabled", "true");
    answer.resolve();
    expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
    expect(screen.getByText(labels.now("Studio", 10, "month"), { exact: false })).toBeVisible();
  });
});

describe("an answer without words", () => {
  it.each([
    [{ ok: false as const, retryAfter: 60 }, labels.wait],
    [{ ok: false as const, errors: { seats: "Eleven at most." } }, "Eleven at most."],
    [{ ok: false as const }, labels.offline],
  ])("%j is still told", async (answer, words) => {
    render(<SettingsPlans actions={actionsWith({ change: vi.fn(async () => answer) })} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText(words)).toBeInTheDocument();
  });

  it("keeps the reason when the sum can't be worked out after it", async () => {
    const quote = vi
      .fn<PlanActions["quote"]>()
      .mockResolvedValueOnce(now)
      .mockRejectedValue(new Error("no answer"));
    const change = vi.fn(async () => ({ ok: false as const, message: "Your bank said no." }));
    render(<SettingsPlans actions={actionsWith({ quote, change })} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText(labels.notWorkedOut)).toBeInTheDocument();
    expect(screen.getByText("Your bank said no.")).toBeInTheDocument();
  });

  it("goes on warning when something else is chosen after no answer at all", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const change = vi.fn(async () => {
      throw new Error("no answer");
    });
    const actions = actionsWith({ change });
    const { rerender } = render(<SettingsPlans actions={actions} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    await more();
    expect(screen.getByText(labels.unsure)).toBeVisible();
    // It went through after all, and the page has heard of it.
    rerender(<SettingsPlans actions={actions} current={{ ...current, seats: 10 }} />);
    expect(screen.queryByText(labels.unsure)).toBeNull();
    vi.restoreAllMocks();
  });
});

describe("a long wait", () => {
  it("for the payment is said, and nothing can be pressed twice", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const change = vi.fn(() => new Promise<never>(() => {}));
    render(<SettingsPlans actions={actionsWith({ change })} />);
    await user.click(screen.getByRole("button", { name: labels.moreSeats }));
    const pay = await button("Pay $10.80 and change");
    await user.click(pay);
    expect(screen.queryByText(labels.slow)).toBeNull();
    await act(async () => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(labels.slow)).toBeVisible();
    await user.click(pay);
    expect(change).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("for the sum ends, and leaves the button to ask again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const quote = vi
      .fn<PlanActions["quote"]>()
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValue(now);
    render(<SettingsPlans actions={actionsWith({ quote })} />);
    await user.click(screen.getByRole("button", { name: labels.moreSeats }));
    await act(async () => vi.advanceTimersByTime(25_000));
    expect(screen.getByText(labels.notWorkedOut)).toBeVisible();
    await user.click(screen.getByRole("button", { name: labels.retry }));
    await button("Pay $10.80 and change");
    // The button that was pressed has gone.
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: labels.summary })).toHaveFocus(),
    );
    vi.useRealTimers();
  });
});

it("leaves the focus where somebody has gone meanwhile", async () => {
  const answer = later();
  const change = vi.fn(() => answer.promise);
  render(<SettingsPlans actions={actionsWith({ change })} />);
  await more();
  await userEvent.click(await button("Pay $10.80 and change"));
  const link = screen.getByRole("link", { name: labels.fewer });
  link.focus();
  answer.resolve();
  expect(await screen.findByText(labels.done("Studio"))).toBeInTheDocument();
  expect(link).toHaveFocus();
});

it("names a plan that isn't sold any more", () => {
  render(<SettingsPlans current={{ ...current, plan: "early", name: "Early bird" }} />);
  expect(screen.getByText(labels.now("Early bird", 9, "month"), { exact: false })).toBeVisible();
});

it("can't have fewer seats than people", () => {
  render(<SettingsPlans />);
  expect(screen.getByRole("button", { name: labels.fewerSeats })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(screen.getByRole("link", { name: labels.fewer })).toHaveAttribute("href", "#members");
});

// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { sumMoney } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type PlanActions, SettingsPlans } from "./settings-plans";
import * as data from "./settings-plans-data";
import { pretend } from "./settings-plans-sample";

afterEach(cleanup);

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
const later: data.PlanQuote = {
  startsAt: "2026-07-15",
  lines: [],
  dueNow: "0.00",
  next: { amount: "45.00", date: "2026-07-15" },
};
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
});

describe("the sum", () => {
  it("on the button is the one in the lines", async () => {
    const actions = actionsWith();
    render(<SettingsPlans actions={actions} />);
    await more();
    await userEvent.click(await button("Pay $10.80 and change"));
    expect(sumMoney(["108.00", "-97.20"], "USD")).toBe("10.80");
    expect(screen.getByText(labels.said("$10.80"))).toBeInTheDocument();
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
    const quote = vi.fn(async () => later);
    const actions = actionsWith({ quote });
    render(<SettingsPlans actions={actions} people={4} />);
    await choose(/Starter/);
    await userEvent.click(await button("Change on July 15, 2026"));
    expect(await screen.findByText(labels.doneOn("July 15, 2026"))).toBeInTheDocument();
    expect(screen.getByText(/From July 15, 2026 you have Starter for 9 people/)).toBeVisible();
    expect(screen.getByText(labels.alreadyChosen)).toBeInTheDocument();
    quote.mockResolvedValue({ ...later, startsAt: "now" });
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

it("can't have fewer seats than people", () => {
  render(<SettingsPlans />);
  expect(screen.getByRole("button", { name: labels.fewerSeats })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(screen.getByRole("link", { name: labels.fewer })).toHaveAttribute("href", "#members");
});

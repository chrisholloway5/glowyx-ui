// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ReportPage, type ReportPageProps } from "./report-page";
import * as data from "./report-page-data";
import { sampleFirst, sampleFound, sampleServer, sampleWeeks } from "./report-page-sample";
import { totalOf, writer } from "./report-page-write";

const { labels } = data;
const reportOf = (period: string) => (sampleFound(period) as { report: data.Report }).report;
const sample = reportOf("2026-Q1");
const never = () => new Promise<never>(() => {});
const Q1 = labels.title(data.subject, "First quarter of 2026");
const Q4 = labels.title(data.subject, "Fourth quarter of 2025");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

testSectionContract(ReportPage, {
  level: 1,
  looks: [
    { first: { missing: "unknown" } },
    { first: { missing: "later", day: "2026-07-09" } },
    { first: { missing: "making" } },
    { first: { missing: "denied" } },
    { first: { report: { ...sample, isDraft: true, version: 1 } } },
    { server: { ...sampleServer, open: never } },
  ],
  data: { ...data, first: sampleFirst("2026-Q1") },
  // Links lead to them. Two reports on one page get a `prefix`.
  addresses: Object.keys(labels.chapters),
  // The other reports stand in the list once it is open.
  later: data.periods.map(({ label }) => label),
});

let page = 0;
/** Each test has an address of its own, or what one writes late would come into the next. */
beforeEach(() => window.history.replaceState(null, "", `/report-page-${page++}`));
const at = (search: string) => window.history.replaceState(null, "", search);

function server() {
  return {
    open: vi.fn<data.ReportServer["open"]>(async (period) => sampleFound(period)),
    weeks: vi.fn<data.ReportServer["weeks"]>(async (period, chart) => sampleWeeks(period, chart)),
  };
}
const draw = async (props: ReportPageProps = {}) => {
  const drawn = render(<ReportPage first={{ report: sample }} server={server()} {...props} />);
  await act(async () => {});
  return drawn;
};
const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("button", { name }));
const choose = async (name: string) => {
  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.click(await screen.findByRole("option", { name }));
};
const title = (name: string) => screen.findByRole("heading", { level: 1, name });
const chapters = () =>
  screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
/** Somebody comes back to the window after a while. */
const comeBack = async () => {
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now);
  fireEvent.blur(window);
  vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
  await act(async () => {
    fireEvent.focus(window);
  });
};

describe("the figures", () => {
  it.each(["2026-Q1", "2025-Q4"])("adds up in %s, wherever a sum stands twice", (period) => {
    const report = reportOf(period);
    for (const chart of ["visits", "heat"] as const) {
      const weeks = sampleWeeks(period, chart);
      expect(weeks[0]?.week).toBe(report.from);
      for (const when of ["now", "before"] as const) {
        expect(weeks.reduce((sum, week) => sum + (week[when] ?? 0), 0)).toBe(report[chart]?.[when]);
      }
    }
    const repairs = report.repairs?.reduce((sum, { cost }) => sum + (cost ?? 0), 0);
    expect(repairs).toBe(report.costs?.find(({ id }) => id === "repairs")?.now);
  });

  it("says in words what the charts and the tables show", async () => {
    await draw();
    screen.getByText("The hall counted 44,330 visits, 0.3% fewer than a year before.");
    screen.getByText(
      /took in €258,550 and cost €285,150 .* pays the difference of €26,600\. A year/,
    );
    screen.getByText(/took 482 megawatt hours of heat, 21\.4% less than a year before/);
    screen.getByText("28 repairs were done, for €40,300 in all.");
    const money = screen.getByRole("table", { name: /Income and costs/ });
    const result = within(money).getByRole("row", { name: /^Result/ });
    expect(
      within(result)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["-€26,600", "-€11,040", "-€15,560"]);
  });

  it("finds words for a gain, for the same again and for nothing to compare with", async () => {
    const half = (id: string, now: number, before: number) => [{ id, label: id, now, before }];
    await draw({
      first: {
        report: {
          ...sample,
          visits: { now: 100, before: 100 },
          heat: { now: 5, before: 0 },
          income: half("tickets", 300, 200),
          costs: half("staff", 100, 150),
          repairs: [],
        },
      },
    });
    screen.getByText("The hall counted 100 visits, as many as a year before.");
    screen.getByText("Water and air took 5 megawatt hours of heat.");
    screen.getByText(/That leaves €200\. A year before it was a gain of €50\./);
    screen.getByText(labels.noRepairs);
    screen.getByText(labels.noEarlier);
    expect(screen.queryByRole("table", { name: /Every repair/ })).toBeNull();
  });

  it("sums up and compares without a wrong sign", () => {
    expect(totalOf([])).toEqual({ now: 0, before: 0 });
    const words = labels.compared.heat;
    const { compared } = writer("en-US", "EUR");
    expect(compared({ now: 50, before: 100 }, words)).toBe("50% less than");
    expect(compared({ now: 150, before: 100 }, words)).toBe("50% more than");
    expect(compared({ now: 100_001, before: 100_000 }, words)).toBe(words.same);
    expect(compared({ now: 1, before: 0 }, words)).toBeUndefined();
  });
});

describe("the charts, each by itself", () => {
  it("keeps the name of one that fails, and the rest of the report, and tries that one again", async () => {
    const own = server();
    own.weeks.mockImplementation(async (period, chart) => {
      if (chart === "visits") throw new TypeError("Failed to fetch");
      return sampleWeeks(period, chart);
    });
    await draw({ server: own });
    await screen.findByText(labels.failedChart);
    screen.getByText(`Figure 1. ${labels.visitsChart}`);
    expect(screen.getAllByText(labels.failedChart)).toHaveLength(1);
    screen.getByRole("figure", { name: labels.heatChart });
    own.weeks.mockImplementation(async (period, chart) => sampleWeeks(period, chart));
    await press(labels.retry);
    await screen.findByRole("figure", { name: labels.visitsChart });
    expect(screen.queryByText(labels.failedChart)).toBeNull();
    expect(own.weeks).toHaveBeenCalledTimes(3);
    expect(own.open).not.toHaveBeenCalled();
  });

  it("prints only once they are there", async () => {
    let answer = (_: data.Week[]) => {};
    const own = server();
    own.weeks.mockImplementation((period, chart) =>
      chart === "heat"
        ? new Promise((resolve) => {
            answer = resolve;
          })
        : Promise.resolve(sampleWeeks(period, chart)),
    );
    await draw({ server: own });
    const print = screen.getByRole("button", { name: labels.print });
    expect(print).toHaveProperty("disabled", true);
    await act(async () => answer(sampleWeeks("2026-Q1", "heat")));
    expect(print).toHaveProperty("disabled", false);
  });
});

describe("another report", () => {
  it("shows the one that was chosen last, whichever answer comes first", async () => {
    const answers = new Map<string, (found: data.Found) => void>();
    const signals: AbortSignal[] = [];
    const own = server();
    own.open.mockImplementation((period, { signal }) => {
      signals.push(signal);
      return new Promise((resolve) => answers.set(period, resolve));
    });
    await draw({ server: own });
    await choose("Fourth quarter of 2025");
    await title(Q4);
    // Nothing of the last one stands under the new name.
    expect(screen.queryByText(/44,330/)).toBeNull();
    await choose("Second quarter of 2026");
    expect(signals[0]?.aborted).toBe(true);
    await act(async () => answers.get("2026-Q2")?.(sampleFound("2026-Q2")));
    await act(async () => answers.get("2025-Q4")?.(sampleFound("2025-Q4")));
    await title(labels.later);
    screen.getByText(labels.laterDay("July 9, 2026"));
    expect(screen.queryByText(/visits,/)).toBeNull();
  });

  it("stands in the address, so that Back leads to the one before", async () => {
    await draw();
    await choose("Fourth quarter of 2025");
    await title(Q4);
    await waitFor(() => expect(window.location.search).toBe("?period=2025-Q4"));
    act(() => window.history.back());
    await title(Q1);
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("opens the one that a link names, at its chapter", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    at("?period=2025-Q4#heat");
    await draw({ first: undefined as never, address: "?period=2025-Q4" });
    await title(Q4);
    const chapters = () =>
      scroll.mock.contexts.filter((element) => (element as Element).matches("h2"));
    expect(chapters()).toEqual([screen.getByRole("heading", { name: "Heat" })]);
    await choose("First quarter of 2026");
    await title(Q1);
    expect(chapters()).toHaveLength(1);
  });

  it("leads from a link that names none to the newest", async () => {
    at("?period=1999-Q9");
    await draw({ first: { missing: "unknown" }, address: "?period=1999-Q9" });
    await title(labels.unknown);
    await press(labels.toNewest);
    await title(Q1);
  });

  it("copies a link that names the report, also the newest", async () => {
    const user = userEvent.setup();
    at("?team=3#heat");
    await draw();
    await user.click(screen.getByRole("button", { name: labels.copyLink }));
    await screen.findByText(labels.copied);
    const link = new URL(await navigator.clipboard.readText());
    expect(link.search).toBe("?team=3&period=2026-Q1");
    expect(link.hash).toBe("");
  });
});

describe("a server that takes its time", () => {
  it("says that the report could not be loaded, and tries again", async () => {
    const own = server();
    own.open.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ server: own, first: undefined as never });
    await screen.findByText(labels.failed);
    await title(Q1);
    await press(labels.retry);
    await screen.findByText(/44,330 visits/);
  });

  it("asks again for a report that is being made, also when asking fails once", async () => {
    vi.useFakeTimers();
    const own = server();
    own.open
      .mockResolvedValueOnce({ missing: "making" })
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ server: own, first: { missing: "making" } });
    screen.getByRole("heading", { level: 1, name: labels.making });
    for (let round = 1; round <= 3; round++) {
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(own.open).toHaveBeenCalledTimes(round);
    }
    screen.getByRole("heading", { level: 1, name: Q1 });
    // Once it is there, nobody asks any more.
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(own.open).toHaveBeenCalledTimes(3);
  });

  it("offers a newer version, and changes nothing until somebody wants it", async () => {
    const own = server();
    const newer = { ...sample, version: 3, visits: { now: 45_000, before: 44_445 } };
    own.open.mockResolvedValue({ report: newer });
    await draw({ server: own });
    await comeBack();
    await screen.findByText(labels.newer(3));
    screen.getByText(/44,330 visits/);
    await press(labels.showNewer);
    await screen.findByText(/45,000 visits/);
    expect(screen.queryByText(labels.newer(3))).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
    expect(own.weeks).toHaveBeenLastCalledWith(
      "2026-Q1",
      "heat",
      expect.objectContaining({ version: 3 }),
    );
  });

  it("leaves the report alone when asking again fails or brings the same", async () => {
    const own = server();
    own.open.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ server: own });
    await comeBack();
    await comeBack();
    expect(own.open).toHaveBeenCalledTimes(2);
    expect(own.weeks).toHaveBeenCalledTimes(2);
    screen.getByText(/44,330 visits/);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("people who may not see all", () => {
  it("has no trace of the money that the server left out", async () => {
    const { income: _income, costs: _costs, ...rest } = sample;
    const repairs = sample.repairs?.map(({ cost: _cost, ...repair }) => repair) ?? [];
    const words = { ...rest.words, summary: [], money: [] };
    const { container } = await draw({ first: { report: { ...rest, repairs, words } } });
    expect(chapters()).not.toContain(labels.chapters.money);
    expect(screen.queryByRole("link", { name: labels.chapters.money })).toBeNull();
    expect(container.textContent).not.toContain("€");
    expect(screen.queryByRole("columnheader", { name: labels.cost })).toBeNull();
    // The tables are numbered as they come.
    screen.getByText(`Table 1. ${labels.repairsTable}`);
    screen.getByText("28 repairs were done.");
  });

  it("shows nothing to somebody who may not read it", async () => {
    await draw({ first: { missing: "denied" } });
    await title(labels.denied);
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByRole("button", { name: labels.print })).toHaveProperty("disabled", true);
  });
});

describe("taking it away", () => {
  it("saves the rows of a chart or a table as a file", async () => {
    const files: Blob[] = [];
    const names: string[] = [];
    URL.createObjectURL = (file) => {
      files.push(file as Blob);
      return "blob:report";
    };
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    await draw();
    for (const name of [labels.visitsChart, labels.moneyTable, labels.repairsTable]) {
      await press(labels.download(name));
    }
    expect(names).toEqual(["2026-Q1-visits.csv", "2026-Q1-money.csv", "2026-Q1-repairs.csv"]);
    const [visits, money, repairs] = await Promise.all(files.map((file) => file.text()));
    expect(visits).toContain("2026-02-09,0,3240");
    expect(money?.trimEnd().split("\r\n").at(-1)).toBe("Result,-26600,-11040,-15560");
    expect(repairs).toContain('2026-02-11,"Main pool emptied in part, joints renewed",Main pool');
  });

  it("prints in the light colours at night, and is dark again after that", async () => {
    const { documentElement: html } = document;
    html.classList.add("dark");
    html.style.colorScheme = "dark";
    await draw();
    fireEvent(window, new Event("beforeprint"));
    expect(html.classList.contains("dark")).toBe(false);
    expect(html.style.colorScheme).toBe("light");
    fireEvent(window, new Event("afterprint"));
    expect(html.classList.contains("dark")).toBe(true);
    expect(html.style.colorScheme).toBe("dark");
    html.removeAttribute("class");
    html.removeAttribute("style");
  });
});

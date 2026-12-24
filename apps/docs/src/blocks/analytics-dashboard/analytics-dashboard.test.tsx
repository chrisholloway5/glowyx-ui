// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import { AnalyticsDashboard } from "./analytics-dashboard";
import { type PeriodKey, periods, recentOrders } from "./analytics-dashboard-data";

const { "7d": week, "30d": month, "12m": year } = periods;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  periods["7d"] = week;
});

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const pressed = (name: string) =>
  screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true";
const texts = (elements: Iterable<Element>) => Array.from(elements, (el) => el.textContent);
const total = <T,>(rows: readonly T[], read: (row: T) => number) =>
  rows.reduce((sum, row) => sum + read(row), 0);

/** The card of one key number, found by its term. */
function tile(term: string): HTMLElement {
  return screen.getByText(term, { selector: "dt" }).parentElement as HTMLElement;
}

/** The badge that states one key number's change: its text, its tone and its arrow. */
function change(term: string) {
  const badge = tile(term).querySelector("[data-slot=badge]") as HTMLElement;
  return {
    text: badge.textContent,
    tone: badge.dataset.variant,
    arrow: badge.querySelector("svg"),
  };
}

/** Each key number's change, as "+12.4% success". */
const changes = () =>
  ["Revenue", "Orders", "Average order", "Refund rate"].map((term) => {
    const { text, tone } = change(term);
    return `${text} ${tone}`;
  });

/** The words a chart's figure is described by. */
function descriptionOf(name: string): string | null | undefined {
  const id = screen.getByRole("figure", { name }).getAttribute("aria-describedby");
  return id ? document.getElementById(id)?.textContent : undefined;
}

const columnsOf = (table: string) =>
  texts(within(screen.getByRole("table", { name: table })).getAllByRole("columnheader"));

describe("AnalyticsDashboard", () => {
  // axe reads the whole page, which takes over two seconds, and longer on a busy machine.
  it("renders one h1 and an h2 per card, and has no axe violations", {
    timeout: 20_000,
  }, async () => {
    render(<AnalyticsDashboard />);
    expect(texts(screen.getAllByRole("heading", { level: 1 }))).toEqual(["Overview"]);
    expect(texts(screen.getAllByRole("heading", { level: 2 }))).toEqual([
      "Revenue",
      "Sales by channel",
      "New and returning customers",
      "Top products",
      "Target",
      "Recent orders",
    ]);
    await expectNoA11yViolations(document.body);
  });

  it("reads each key number as a term and its value", () => {
    render(<AnalyticsDashboard />);
    const values = ["Revenue", "Orders", "Average order", "Refund rate"];
    expect(texts(screen.getAllByRole("term"))).toEqual(values);
    expect(texts(within(tile("Revenue")).getAllByRole("definition"))).toEqual([
      "$48,920",
      "+12.4% vs the previous 30 days",
    ]);
    const read = (term: string) => within(tile(term)).getAllByRole("definition")[0]?.textContent;
    expect(values.map(read)).toEqual(["$48,920", "612", "$79.93", "2.1%"]);
  });

  it("colours each change by its meaning, not its sign", async () => {
    render(<AnalyticsDashboard />);
    const revenue = change("Revenue");
    expect(revenue.text).toBe("+12.4%");
    expect(revenue.tone).toBe("success");
    expect(revenue.arrow?.classList).toContain("lucide-arrow-up");
    expect(revenue.arrow?.getAttribute("aria-hidden")).toBe("true");

    const average = change("Average order");
    expect(average.text).toBe("No change");
    expect(average.tone).toBe("secondary");
    expect(average.arrow).toBeNull();

    const refunds = change("Refund rate");
    expect(refunds.text).toBe("-0.4 pts");
    expect(refunds.tone).toBe("success");
    expect(refunds.arrow?.classList).toContain("lucide-arrow-down");

    await press("7 days");
    expect(changes()).toEqual(["-17.5% error", "-20.9% error", "+4.3% success", "+1.3 pts error"]);
    expect(change("Revenue").arrow?.classList).toContain("lucide-arrow-down");
    expect(change("Refund rate").arrow?.classList).toContain("lucide-arrow-up");
  });

  it("the period switch changes the subtitle, key numbers and charts", async () => {
    render(<AnalyticsDashboard />);
    const subtitle = screen.getByText("Sales for the last 30 days, against the 30 days before");
    expect(subtitle.getAttribute("aria-live")).toBe("polite");
    const before = tile("Revenue").textContent;

    await press("7 days");
    expect(subtitle.textContent).toBe("Sales for the last 7 days, against the 7 days before");
    expect(tile("Revenue").textContent).not.toBe(before);
    expect(tile("Revenue").textContent).toContain("vs the previous 7 days");
    expect(screen.getByRole("slider", { name: "Revenue" }).getAttribute("max")).toBe("6");
    expect(screen.getByRole("progressbar", { name: "Weekly target" })).toBeTruthy();
  });

  // A screen reader reads only the text that changed, so in pieces it would lose the sentence.
  it("announces a new period once, as a whole sentence", () => {
    render(<AnalyticsDashboard />);
    const live = document.querySelectorAll("[aria-live], [role=status], [role=alert], output");
    expect(live).toHaveLength(1);
    expect(live[0]?.childNodes).toHaveLength(1);
  });

  it("the view switch shows the revenue as a table", async () => {
    render(<AnalyticsDashboard />);
    await press("Table");
    expect(screen.queryByRole("slider", { name: "Revenue" })).toBeNull();
    expect(columnsOf("Revenue")).toEqual(["Date", "This period", "Previous period"]);
    // The box that scrolls is a stop in the Tab order, so it has a name too.
    expect(screen.getByRole("region", { name: "Revenue" }).dataset.slot).toBe(
      "scroll-area-viewport",
    );
    const [, body] = within(screen.getByRole("table", { name: "Revenue" })).getAllByRole(
      "rowgroup",
    );
    const rows = within(body as HTMLElement).getAllByRole("row");
    expect(rows).toHaveLength(30);
    expect(texts(rows[12]?.children ?? [])).toEqual(["13 Dec", "$1,987", "$1,353"]);
    expect(within(body as HTMLElement).getAllByRole("rowheader")).toHaveLength(30);

    // The view outlasts a change of period.
    await press("12 months");
    expect(columnsOf("Revenue")).toEqual(["Month", "This period", "Previous period"]);
  });

  // Base UI's ToggleGroup unpresses a pressed toggle. That would leave no period, and neither view.
  it("keeps a period and a view selected when the selected one is pressed again", async () => {
    render(<AnalyticsDashboard />);
    await press("30 days");
    expect(pressed("30 days")).toBe(true);
    expect(screen.getByText("Sales for the last 30 days, against the 30 days before")).toBeTruthy();

    await press("Chart");
    expect(pressed("Chart")).toBe(true);
    expect(screen.getByRole("slider", { name: "Revenue" })).toBeTruthy();
  });

  it("describes every chart in words worked out from its rows", async () => {
    render(<AnalyticsDashboard />);
    expect(descriptionOf("Revenue")).toBe(
      "Revenue was $48,920 in the last 30 days, up 12.4% on the 30 days before",
    );
    expect(descriptionOf("Sales by channel")).toBe(
      "Online store brought in the most, $22,984 of $48,920 in the last 30 days",
    );
    expect(descriptionOf("New and returning customers")).toBe(
      "330 new and 241 returning customers in the last 30 days",
    );
    expect(descriptionOf("Top products")).toBe(
      "Best seller: Twelve-piece stoneware dinner set, $8,640 in the last 30 days",
    );
    expect(screen.getByText("Best day: 13 Dec, $1,987")).toBeTruthy();

    await press("7 days");
    expect(descriptionOf("Revenue")).toBe(
      "Revenue was $10,023 in the last 7 days, down 17.5% on the 7 days before",
    );
    await press("12 months");
    expect(screen.getByText("Best month: Dec, $48,920")).toBeTruthy();
  });

  it("names each chart's rows, and gives only money a currency", async () => {
    render(<AnalyticsDashboard />);
    expect(columnsOf("Revenue")).toEqual(["Date", "This period", "Previous period"]);
    expect(columnsOf("Sales by channel")).toEqual(["Channel", "Sales", "Share"]);
    expect(columnsOf("New and returning customers")).toEqual(["Date", "New", "Returning"]);
    const products = screen.getByRole("figure", { name: "Top products" });
    expect(texts(within(products).getAllByRole("listitem"))[0]).toBe(
      "Twelve-piece stoneware dinner set$8,640",
    );
    const channels = screen.getByRole("figure", { name: "Sales by channel" });
    expect(channels.querySelector("[data-slot=donut-chart-center-value]")?.textContent).toBe(
      "$48,920",
    );
    const store = within(channels).getByRole("rowheader", { name: "Online store" }).closest("tr");
    expect(texts(store?.children ?? [])).toEqual(["Online store", "$22,984", "47%"]);
    const reads = (name: string) =>
      screen.getByRole("slider", { name }).getAttribute("aria-valuetext");
    expect(reads("Revenue")).toBe("30 Dec: This period $1,498, Previous period $1,806");
    expect(reads("New and returning customers")).toBe("26–30 Dec: New 49, Returning 44");

    await press("12 months");
    expect(columnsOf("Revenue")[0]).toBe("Month");
    expect(columnsOf("New and returning customers")[0]).toBe("Month");
  });

  it("draws each key number's trend, evened out over a sixth of the period", () => {
    render(<AnalyticsDashboard />);
    const lines = document.querySelectorAll("dl [data-slot=sparkline][aria-hidden=true] path");
    // An area and a line in each of four tiles.
    expect(lines).toHaveLength(8);
    // Of 30 days, 26 end a run of five. A curve joins each point to the next.
    for (const line of lines) expect(line.getAttribute("d")?.match(/C/g)).toHaveLength(25);
  });

  it("measures the revenue against the period's target", () => {
    render(<AnalyticsDashboard />);
    const bar = screen.getByRole("progressbar", { name: "Monthly target" });
    expect(bar.getAttribute("aria-valuenow")).toBe("48920");
    expect(bar.getAttribute("aria-valuemax")).toBe("60000");
    expect(bar.querySelector("[data-slot=progress-value]")?.textContent).toBe("82%");
    expect(screen.getByText("$48,920 of $60,000")).toBeTruthy();
  });

  it("says how much is still missing to the target, until it is reached", async () => {
    periods["7d"] = { ...week, target: 10_000 };
    render(<AnalyticsDashboard />);
    const card = screen
      .getByRole("heading", { name: "Target" })
      .closest("[data-slot=card]") as HTMLElement;
    const figure = () => card.querySelector("[data-slot=card-content] > p")?.textContent;
    expect(figure()).toBe("$11,080 to go");

    await press("7 days");
    expect(figure()).toBe("Target reached");
    // A bar can't be more than full.
    const bar = within(card).getByRole("progressbar", { name: "Weekly target" });
    expect(bar.getAttribute("aria-valuenow")).toBe("10000");
    expect(within(card).getByText("$10,023 of $10,000")).toBeTruthy();
  });

  it("states every order's status in words", () => {
    render(<AnalyticsDashboard />);
    const table = screen.getByRole("table", { name: "Recent orders" });
    expect(columnsOf("Recent orders")).toEqual(["Order", "Customer", "Status", "Amount"]);
    const tones = { Paid: "success", Pending: "warning", Refunded: "secondary", Failed: "error" };
    for (const [status, tone] of Object.entries(tones)) {
      const badges = within(table).getAllByText(status, { selector: "[data-slot=badge]" });
      for (const badge of badges) expect(badge.dataset.variant).toBe(tone);
    }
    // Someone who moves down a column hears whose order each cell is in.
    expect(texts(within(table).getAllByRole("rowheader"))).toEqual(
      recentOrders.map(({ id }) => id),
    );
    // The initials are decoration beside the name.
    for (const avatar of table.querySelectorAll("[data-slot=avatar]"))
      expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(within(table).getByRole("cell", { name: "Maya Lindqvist" })).toBeTruthy();
    expect(within(table).getByRole("cell", { name: "$61.50" })).toBeTruthy();
  });

  it("shows a period with no sales as zeros, not as errors", async () => {
    periods["7d"] = { ...week, revenue: [], customers: [], channels: [], products: [] };
    render(<AnalyticsDashboard />);
    await press("7 days");
    expect(
      ["Revenue", "Orders", "Average order", "Refund rate"].map(
        (term) => within(tile(term)).getAllByRole("definition")[0]?.textContent,
      ),
    ).toEqual(["$0", "0", "$0.00", "0.0%"]);
    expect(new Set(changes())).toEqual(new Set(["No change secondary"]));
    expect(screen.getAllByText("No data")).toHaveLength(4);
    expect(document.body.textContent).not.toMatch(/NaN|undefined|∞/);
  });

  // A new shop has nothing to compare with, and a percentage of nothing is infinite.
  it("says so when the period before had no sales, and gives no percentage", async () => {
    const none = { previousRevenue: 0, previousOrders: 0, previousRefunds: 0 };
    periods["7d"] = { ...week, revenue: week.revenue.map((row) => ({ ...row, ...none })) };
    render(<AnalyticsDashboard />);
    await press("7 days");
    expect(texts(within(tile("Revenue")).getAllByRole("definition"))).toEqual([
      "$10,023",
      "No earlier sales",
    ]);
    expect(new Set(changes())).toEqual(new Set(["No earlier sales secondary"]));
    expect(change("Revenue").arrow).toBeNull();
    expect(descriptionOf("Revenue")).toBe(
      "Revenue was $10,023 in the last 7 days, with no sales in the 7 days before",
    );
  });

  it("still compares a refund rate with a period that had sales and no refunds", async () => {
    const revenue = week.revenue.map((row) => ({ ...row, previousRefunds: 0 }));
    periods["7d"] = { ...week, revenue };
    render(<AnalyticsDashboard />);
    await press("7 days");
    expect(changes().at(-1)).toBe("+3.3 pts error");
  });

  it("puts a class name and any other prop on its root", () => {
    const { container } = render(<AnalyticsDashboard id="sales" className="mx-auto" />);
    expect(container.firstElementChild?.id).toBe("sales");
    expect(container.firstElementChild?.className).toBe("@container mx-auto");
  });

  it("adds up: each period's channel sales equal its revenue", () => {
    for (const key of Object.keys(periods) as PeriodKey[]) {
      const { channels, revenue } = periods[key];
      expect(
        total(channels, (row) => row.sales),
        key,
      ).toBe(total(revenue, (row) => row.revenue));
    }
  });

  it("tells one story: the week ends the month, and the month ends the year", () => {
    const days = month.revenue;
    week.revenue.forEach((row, i) => {
      const { label, revenue, orders, refunds } = days[23 + i] ?? {};
      const { revenue: before } = days[16 + i] ?? {};
      expect(row).toMatchObject({ label, revenue, orders, refunds, previousRevenue: before });
    });
    expect(year.revenue.at(-1)?.revenue).toBe(total(days, (row) => row.revenue));
    expect(year.revenue.at(-2)?.revenue).toBe(total(days, (row) => row.previousRevenue));
  });

  it("server-renders without touching window", () => {
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = renderToString(<AnalyticsDashboard />);
    expect(html).toContain("Overview");
    expect(html).toContain("$48,920");
  });
});

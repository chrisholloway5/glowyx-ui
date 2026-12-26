import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import { Button } from "./button.js";
import {
  Transaction,
  type TransactionItem,
  TransactionList,
  TransactionListDay,
  type TransactionListProps,
  TransactionListSkeleton,
} from "./transaction-list.js";

const bakery: TransactionItem = {
  id: "bakery",
  at: "2026-12-24T09:12:00Z",
  amount: "-4.80",
  name: "Corner bakery",
  detail: "Card payment",
  status: "pending",
};
const salary: TransactionItem = {
  id: "salary",
  at: "2026-12-23T08:00:00Z",
  amount: "2480.00",
  name: "Quarry Lane Studio",
};
const tram: TransactionItem = {
  id: "tram",
  at: "2026-12-23T07:00:00Z",
  amount: "-3.20",
  name: "Tram 28",
};

// React 18 hands no ref on in the props.
const Router = forwardRef<HTMLAnchorElement, { children?: ReactNode }>(function Router(props, ref) {
  return (
    <a ref={ref} data-router="" {...props}>
      {props.children}
    </a>
  );
});

function List(props: TransactionListProps) {
  return <TransactionList currency="EUR" locale="en-IE" timeZone="Europe/Dublin" {...props} />;
}

const rows = () => screen.getAllByRole("listitem");
const headings = () =>
  screen
    .getAllByRole("heading")
    .map((one) => one.querySelector("[data-slot=day-heading-day]")?.textContent ?? one.textContent);
/** What stands at the end of the headings, as it is seen. */
const totals = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-slot=transaction-list-total]")].map(
    (one) => (one.querySelector("[data-slot=transaction-seen]") ?? one).textContent,
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-12-24T18:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("TransactionList", () => {
  it("has a heading for each day with a list after it", async () => {
    const { container } = render(<List items={[tram, bakery, salary]} />);
    expect(headings()).toEqual(["Today", "Yesterday"]);
    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(2);
    expect(within(lists[1] as HTMLElement).getAllByRole("listitem")).toHaveLength(2);
    expect(rows()[1]).toHaveTextContent("Quarry Lane Studio");
    expect(screen.getByRole("group", { name: "Payments" })).toBe(container.firstChild);
    await expectNoA11yViolations(container);
  });

  it("cuts the days where the account is, and not in UTC", () => {
    const late = { ...tram, at: "2026-12-24T01:30:00Z" };
    const { rerender } = render(<List items={[late]} timeZone="America/New_York" />);
    expect(headings()).toEqual(["Yesterday"]);
    rerender(<List items={[late]} timeZone="Europe/Dublin" />);
    expect(headings()).toEqual(["Today"]);
  });

  it("says in or out, and what is pending, in words", () => {
    render(<List items={[bakery, salary]} />);
    const [out, income] = rows();
    expect(out?.querySelector("[data-slot=transaction-amount]")).toHaveTextContent(
      /^minus €4\.80−€4\.80$/,
    );
    expect(out).toHaveTextContent(/Pending · Card payment/);
    expect(income?.querySelector("[data-slot=transaction-amount]")).toHaveTextContent(
      /^plus €2,480\.00\+€2,480\.00$/,
    );
    expect(income).not.toHaveTextContent("·");
  });

  it("is a button with all of it in its name, said once", async () => {
    const onItemClick = vi.fn();
    const { container } = render(
      <List items={[bakery]} onItemClick={onItemClick} selectedValue="bakery" />,
    );
    const button = screen.getByRole("button", {
      name: "Corner bakery, Card payment, minus €4.80, Pending",
    });
    expect(button).toHaveAttribute("aria-current", "true");
    expect(container.querySelector("[data-slot=item-meta]")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(button);
    expect(onItemClick).toHaveBeenCalledExactlyOnceWith(bakery, expect.anything());
    await expectNoA11yViolations(container);
  });

  it("is a link, the page's router's too, and keeps a link in the detail in reach", async () => {
    const items = [
      { ...tram, href: "/p/tram" },
      { ...salary, href: "/p/salary", detail: <a href="/p/tram">For the tram</a> },
    ];
    const { container, rerender } = render(<List items={items} />);
    expect(screen.getByRole("link", { name: "Tram 28, minus €3.20" })).toHaveAttribute(
      "href",
      "/p/tram",
    );
    expect(screen.getByRole("link", { name: "For the tram" })).toBeVisible();
    await expectNoA11yViolations(container);
    rerender(<List items={items} renderLink={() => <Router />} />);
    expect(screen.getByRole("link", { name: /^Tram 28/ })).toHaveAttribute("data-router");
  });

  it("shows all of a long name where nothing opens, and cuts it where something does", () => {
    const { container, rerender } = render(<List items={[tram]} />);
    const title = () => container.querySelector("[data-slot=item-title]");
    expect(title()).not.toHaveClass("truncate");
    rerender(<List items={[tram]} onItemClick={() => {}} />);
    expect(title()).toHaveClass("truncate");
  });

  it("sums a day without what is pending or declined, and says so", () => {
    const items: TransactionItem[] = [
      bakery,
      { ...bakery, id: "a", amount: 0.1, status: "done" },
      { ...bakery, id: "b", amount: 0.2, status: "returned" },
      { ...bakery, id: "c", amount: -99, status: "declined" },
      tram,
    ];
    const { container } = render(<List items={items} groupTotal="sum" />);
    expect(totals(container)).toEqual(["+€0.30 without pending", "−€3.20"]);
    expect(screen.getByText("Total plus €0.30 without pending")).toBeInTheDocument();
    const refused = container.querySelector(
      "[data-status=declined] [data-slot=transaction-amount]",
    );
    expect(refused).toHaveClass("line-through");
  });

  it("has no sum for a day with two currencies", () => {
    const { container } = render(
      <List items={[salary, { ...tram, currency: "CHF" }]} groupTotal="sum" />,
    );
    expect(totals(container)).toEqual([]);
    expect(rows()[1]).toHaveTextContent("−CHF 3.20");
  });

  it("says what was left, also below zero", () => {
    const { container } = render(
      <List
        items={[
          { ...tram, balance: "-12.00" },
          { ...bakery, status: "done", balance: "1204.50" },
        ]}
        groupTotal="balance"
      />,
    );
    expect(totals(container)).toEqual(["Balance €1,204.50", "Balance −€12.00"]);
    expect(screen.getByText("Balance minus €12.00")).toBeInTheDocument();
  });

  it("has no sum for the oldest day while a part of it may not be loaded", () => {
    const lost = { ...tram, id: "lost", at: "soon" };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const paid = { ...bakery, status: "done" as const };
    const shown = (props: TransactionListProps) => {
      const { container, unmount } = render(
        <List items={[paid, salary, tram, lost]} onLoadMore={async () => {}} {...props} />,
      );
      const found = totals(container);
      unmount();
      return found;
    };
    expect(shown({ groupTotal: "sum" })).toEqual(["−€4.80", "+€2,476.80", "−€3.20"]);
    expect(shown({ groupTotal: "sum", hasMore: true })).toEqual(["−€4.80", "−€3.20"]);
    expect(shown({ groupTotal: "sum", hasMore: true, group: "month" })).toEqual(["−€3.20"]);
    // What was left in the evening doesn't change with what is older.
    const items = [paid, { ...salary, balance: 2500 }];
    expect(shown({ groupTotal: "balance", hasMore: true, items })).toEqual(["Balance €2,500.00"]);
    warn.mockRestore();
  });

  it("writes each currency and each language its own way", () => {
    const yen = { ...tram, amount: -500, currency: "JPY" };
    const { container, rerender } = render(<List items={[yen]} locale="ja-JP" />);
    const seen = () =>
      container.querySelector("[data-slot=transaction-seen]")?.textContent?.replace(/\s/g, " ");
    expect(seen()).toMatch(/^−[¥\uffe5]500$/);
    rerender(<List items={[{ ...yen, amount: "-1.5", currency: "KWD" }]} locale="en" />);
    expect(seen()).toBe("−KWD 1.500");
    rerender(<List items={[{ ...yen, amount: "-1234.5", currency: "EUR" }]} locale="de-DE" />);
    expect(seen()).toBe("−1.234,50 €");
    rerender(<List items={[{ ...yen, currency: "SAR" }]} locale="ar-SA" />);
    expect(container.querySelector("[data-slot=transaction-amount]")).toHaveAttribute("dir", "rtl");
    rerender(<List items={[{ ...yen, currency: "USD" }]} locale="en-CA" currencyDisplay="code" />);
    expect(seen()).toBe("−USD 500.00");
  });

  it("gives nothing a sign that is no money, and draws what can't be read without falling over", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <List
        items={[
          { ...tram, amount: 0 },
          { ...tram, id: "less", amount: "-0.001" },
          { ...tram, id: "wrong", amount: Number.NaN, at: "soon" },
        ]}
        groupTotal="sum"
        showTime
      />,
    );
    const amounts = [...container.querySelectorAll("[data-slot=transaction-amount]")];
    expect(amounts.map((one) => one.textContent)).toEqual(["€0.00", "€0.00", ""]);
    expect(headings()).toEqual(["Yesterday", "No date"]);
    vi.restoreAllMocks();
  });

  it("shows what it cost elsewhere, and reads it", () => {
    render(
      <List
        items={[{ ...tram, original: { amount: 550, currency: "JPY" } }]}
        onItemClick={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Tram 28, minus €3.20, originally JP¥550" }),
    ).toBeVisible();
  });

  it("puts the day into the rows where the heading doesn't have it", () => {
    const { rerender } = render(<List items={[bakery, tram]} group="month" showTime />);
    expect(headings()).toEqual(["December 2026"]);
    expect(rows()[1]).toHaveTextContent("23 Dec, 07:00");
    expect(rows()[1]?.querySelector("time")).toHaveAttribute(
      "datetime",
      "2026-12-23T07:00:00.000Z",
    );
    rerender(<List items={[bakery, tram]} group="none" />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(rows()[1]).toHaveTextContent("23 Dec 2026");
    rerender(<List items={[{ ...tram, at: "2026-12-23" }]} showTime />);
    expect(rows()[0]?.querySelector("time")).toBeNull();
  });

  it("draws an icon, a picture or the initials", () => {
    const { container } = render(
      <List
        items={[
          { ...tram, icon: <svg data-testid="icon" /> },
          { ...tram, id: "2", image: <svg data-testid="picture" /> },
          { ...tram, id: "3", name: "Ana Silva" },
        ]}
      />,
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.getByTestId("picture")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-slot=item-media]")[2]).toHaveTextContent("AS");
  });
});

function Paged({ next, ...props }: { next: TransactionItem[] } & TransactionListProps) {
  const [items, setItems] = useState([bakery, salary]);
  return (
    <List
      items={items}
      hasMore={items.length < 4}
      onLoadMore={async () => setItems([bakery, salary, ...next])}
      {...props}
    />
  );
}

describe("Load more", () => {
  const older = { ...tram, id: "older", name: "Garden centre", at: "2026-12-20T09:00:00Z" };

  it("adds to the last day instead of beginning it again, and leads a keyboard to the first new row", async () => {
    render(<Paged next={[tram, older]} />);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Load more" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(headings()).toEqual(["Today", "Yesterday", "Sunday"]);
    await waitFor(() => expect(rows()[2]).toHaveFocus());
    expect(await screen.findByText("2 more loaded, 4 loaded")).toBeInTheDocument();
    expect(rows()[2]).toHaveFocus();
  });

  it("leads it to the row's own button, in a day that is new too", async () => {
    render(<Paged next={[older]} onItemClick={() => {}} total={9} />);
    expect(screen.getByText("2 of 9")).toBeInTheDocument();
    screen.getByRole("button", { name: "Load more" }).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /^Garden centre/ })).toHaveFocus(),
    );
  });

  it("draws it over an empty list when there is more to come, and not without it", () => {
    const { rerender } = render(<List items={[]} hasMore onLoadMore={async () => {}} />);
    expect(screen.getByRole("button", { name: "Load more" })).toBeInTheDocument();
    expect(screen.queryByText("No payments yet")).toBeNull();
    rerender(<List items={[]} onLoadMore={async () => {}} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("No payments yet")).toBeInTheDocument();
  });
});

describe("its other states", () => {
  it("says that it is empty or on its way", async () => {
    const { container, rerender } = render(<List />);
    expect(screen.getByText("No payments yet")).toBeInTheDocument();
    rerender(<List empty={<b>Your first payment will stand here</b>} />);
    expect(screen.getByText("Your first payment will stand here")).toBeInTheDocument();
    rerender(<List loading />);
    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-slot=transaction-list-skeleton-row]")).toHaveLength(5);
    await expectNoA11yViolations(container);
    // What is there stays while more is on its way.
    rerender(<List items={[tram]} loading />);
    expect(rows()).toHaveLength(1);
    expect(screen.queryByText("Loading")).toBeNull();
  });

  it("has grey rows of its own", () => {
    const { container } = render(<TransactionListSkeleton rows={2} label="Un momento" />);
    expect(screen.getByText("Un momento")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-slot=transaction-list-skeleton-row]")).toHaveLength(2);
  });

  it("speaks another language in every word", () => {
    const { container } = render(
      <List
        locale="de-DE"
        items={[bakery, { ...tram, at: "2026-12-24T07:00:00Z" }]}
        groupTotal="sum"
        onItemClick={() => {}}
        label="Zahlungen"
        labels={{
          pending: "Ausstehend",
          moneyOut: (amount) => `minus ${amount}`,
          sum: (amount, pending) => `Zusammen ${amount}, ${pending} ausstehend`,
          sumShort: (amount) => amount,
          row: ({ name, amount, status }) => [name, amount, status].filter(Boolean).join("; "),
        }}
      />,
    );
    expect(
      screen.getByRole("button", { name: /^Corner bakery; minus 4,80\s€; Ausstehend$/ }),
    ).toBeVisible();
    expect(screen.getByText(/^Zusammen minus 3,20\s€, 1 ausstehend$/)).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/pending|total/i);
  });

  it("only leaves days undrawn once there are hundreds of rows", () => {
    const many = Array.from({ length: 201 }, (_, i) => ({ ...tram, id: String(i) }));
    const { container, rerender } = render(<List items={many} />);
    const day = () => container.querySelector("[data-slot=transaction-list-day]") as HTMLElement;
    expect(day().className).toContain("content-visibility:auto");
    rerender(<List items={many.slice(1)} />);
    expect(day().className).not.toContain("content-visibility");
  });

  it("takes over what a server of another age wrote, without a word", async () => {
    const page = (
      <List
        items={[bakery, { ...tram, original: { amount: 550, currency: "JPY" } }]}
        now="2026-12-24T12:00:00Z"
        group="none"
        showTime
        onItemClick={() => {}}
      />
    );
    const root = document.createElement("div");
    root.innerHTML = renderToString(page).replaceAll("€", "EUR ").replaceAll(" Dec", " Dec.");
    const onRecoverableError = vi.fn();
    const button = root.querySelector("button");
    await act(async () => {
      hydrateRoot(root, page, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(root.querySelector("button")).toBe(button);
  });

  it("is the same on the server and in the browser, and knows today from the server's clock", async () => {
    const page = <List items={[bakery, tram]} now="2026-12-24T12:00:00Z" />;
    const html = renderToString(page);
    expect(html).toContain("Today");
    expect(renderToString(<List items={[bakery]} />)).not.toContain("Today");
    const root = document.createElement("div");
    root.innerHTML = html;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(root, page);
    });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("rows by hand", () => {
  it("takes days and rows with buttons of their own", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <MoneyProvider currency="GBP" locale="en-GB">
        <TransactionList>
          <TransactionListDay ref={ref} date="2026-12-24" total="Two payments">
            <Transaction name="Corner bakery" amount="-4.80" id="row" className="mine">
              <Button>Split</Button>
            </Transaction>
          </TransactionListDay>
        </TransactionList>
      </MoneyProvider>,
    );
    expect(ref.current).toHaveAttribute("data-slot", "transaction-list-day");
    expect(rows()[0]).toHaveAttribute("id", "row");
    expect(rows()[0]).toHaveClass("mine");
    expect(rows()[0]).toHaveTextContent("−£4.80");
    expect(screen.getByRole("button", { name: "Split" })).toBeInTheDocument();
    expect(screen.getByText("Two payments")).toBeInTheDocument();
    expect(screen.queryByText("No payments yet")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("says where a part belongs", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Transaction name="Tram" amount={1} />)).toThrow(
      "Transaction must be inside a TransactionList.",
    );
    error.mockRestore();
  });
});

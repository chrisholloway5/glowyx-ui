import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { BalanceCard, BalanceCardActions, type BalanceCardProps } from "./balance-card.js";

const now = "2026-12-26T12:00:00Z";
const iban = "IE29AIBK93115212345678";

const card = (props: Partial<BalanceCardProps> = {}) => (
  <BalanceCard name="Everyday" balance="1240.50" currency="EUR" locale="en-IE" {...props} />
);

/** What each term is said to be. */
const said = () =>
  Object.fromEntries(
    screen
      .getAllByRole("term")
      .map((term) => [
        term.textContent,
        term.nextElementSibling?.textContent?.replaceAll("\u00a0", " "),
      ]),
  );
const eye = () => screen.getByRole("button", { name: "Hide amounts" });
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the figures", () => {
  it("names the account, and tells the balance from what can be spent", () => {
    render(card({ kind: "Current account", available: 1190.5, pending: -50 }));
    const article = screen.getByRole("article", { name: "Everyday" });
    expect(within(article).getByRole("heading", { level: 3 })).toHaveTextContent("Everyday");
    expect(article).toHaveTextContent("Current account");
    expect(said()).toEqual({
      Balance: "€1,240.50",
      Available: "€1,190.50",
      Pending: "-€50.00",
    });
  });

  it("says nothing twice when all of it can be spent", () => {
    render(card({ available: 1240.5 }));
    expect(said()).toEqual({ Balance: "€1,240.50" });
  });

  it("writes a sign where it is asked for", () => {
    render(
      card({
        pending: "200",
        figures: [
          { label: "This month", amount: 120, signed: true },
          { label: "Limit", amount: 500 },
        ],
      }),
    );
    expect(said()).toMatchObject({
      Pending: "+€200.00",
      "This month": "+€120.00",
      Limit: "€500.00",
    });
  });

  it("says in a word that an account is overdrawn", () => {
    const { rerender } = render(card({ balance: "-40.00" }));
    expect(said()).toEqual({ BalanceOverdrawn: "-€40.00" });
    rerender(card({ balance: -0.001 }));
    expect(said()).toEqual({ Balance: "€0.00" });
  });

  it("doesn't take a balance that nobody knows for none", () => {
    const { rerender } = render(card({ balance: null, available: 10 }));
    expect(said()).toEqual({ Balance: "Not available", Available: "€10.00" });
    rerender(card({ balance: 0 }));
    expect(said()).toEqual({ Balance: "€0.00" });
  });

  it("doesn't leave a word without a figure", () => {
    render(card({ pending: "", figures: [{ label: "This month", amount: "n/a" }] }));
    expect(said()).toMatchObject({ Pending: "Not available", "This month": "Not available" });
  });

  it("takes its words in another language", () => {
    render(
      card({
        locale: "de-DE",
        balance: -40,
        labels: { balance: "Kontostand", overdrawn: "Überzogen", cover: "Beträge verbergen" },
      }),
    );
    expect(said()).toEqual({ KontostandÜberzogen: "-40,00 €" });
    expect(screen.getByRole("button", { name: "Beträge verbergen" })).toBeVisible();
  });
});

describe("covered", () => {
  const all: Partial<BalanceCardProps> = {
    balance: "-7351.42",
    available: "8246.13",
    pending: "-9137.55",
    figures: [{ label: "This month", amount: "6428.31" }],
    number: iban,
    fullNumber: true,
    chart: <svg role="img" aria-label="From 5311 to 7351" />,
  };

  it("takes every figure out of the page, and all that tells of one", () => {
    const { container } = render(card(all));
    expect(container.innerHTML).toMatch(/7,351/);
    fireEvent.click(eye());
    expect(eye()).toHaveAttribute("aria-pressed", "true");
    // Whatever is left of a figure would have three digits in a row, or a comma between them.
    const left = container.innerHTML.replaceAll("5678", "");
    expect(left).not.toMatch(/7,?351|8,?246|9,?137|6,?428|5311|IE29|Overdrawn/);
    expect(Object.values(said()).every((text) => text === "••••••hidden")).toBe(true);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("button", { name: "Copy the account number" })).toBeNull();
    fireEvent.click(eye());
    expect(said()).toHaveProperty("BalanceOverdrawn", "-€7,351.42");
  });

  it("looks the same for every amount", () => {
    const htmlOf = (balance: BalanceCardProps["balance"]) => {
      const { container, unmount } = render(card({ balance, covered: true }));
      const { innerHTML } = container;
      unmount();
      // The ids of React 19 and of React 18.
      return innerHTML.replaceAll(/_r_\w+_|:r\w+:/g, "");
    };
    expect(htmlOf(5)).toBe(htmlOf("-123456789.12"));
    expect(htmlOf(5)).toBe(htmlOf(null));
  });

  it("is yours to hold, and then has a button only where you listen", () => {
    const onCoveredChange = vi.fn();
    const { rerender } = render(card({ covered: true, onCoveredChange }));
    fireEvent.click(eye());
    expect(onCoveredChange).toHaveBeenCalledWith(false);
    expect(said()).toEqual({ Balance: "••••••hidden" });
    rerender(card({ covered: false }));
    expect(said()).toEqual({ Balance: "€1,240.50" });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("covers all cards of one name together, and at the next visit too", () => {
    vi.useFakeTimers();
    const two = (
      <>
        {card({ storageKey: "figures" })}
        {card({ name: "Savings", balance: 900, storageKey: "figures" })}
      </>
    );
    const { unmount } = render(two);
    expect(screen.getByText("€900.00")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Hide amounts" })[0] as HTMLElement);
    expect(screen.queryByText("€900.00")).toBeNull();
    expect(screen.queryByText("€1,240.50")).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    unmount();
    render(two);
    expect(screen.queryByText("€900.00")).toBeNull();
    vi.useRealTimers();
  });

  it("isn't open in what a server sends until the browser has said so", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = <StrictMode>{card({ storageKey: "figures" })}</StrictMode>;
    const html = renderToString(page);
    expect(html).not.toContain("1,240");
    expect(renderToString(card())).toContain("1,240");
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = html;
    act(() => {
      hydrateRoot(host, page);
    });
    expect(host).toHaveTextContent("€1,240.50");
    expect(complain).not.toHaveBeenCalled();
    host.remove();
  });
});

describe("the foot", () => {
  it("shows the end of the number, and says what it is", () => {
    render(card({ number: "12-34-56 7890 5678" }));
    expect(slot("balance-card-number")).toHaveTextContent("Account number ending in 5678•••• 5678");
    expect(document.body.innerHTML).not.toContain("7890");
  });

  it("writes a whole IBAN by fours, and copies it without spaces", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const { rerender } = render(card({ number: iban, fullNumber: true }));
    expect(screen.getByText("IE29 AIBK 9311 5212 3456 78")).toBeVisible();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy the account number" }));
    });
    expect(writeText).toHaveBeenCalledWith(iban);
    // A sort code and an account would be one wrong number without the space between them.
    rerender(card({ number: "12-34-56 7890", fullNumber: true }));
    expect(screen.getByText("12-34-56 7890")).toBeVisible();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy the account number" }));
    });
    expect(writeText).toHaveBeenLastCalledWith("12-34-56 7890");
    vi.unstubAllGlobals();
  });

  it("says how old the figures are, and that they may be wrong after a day", () => {
    vi.useFakeTimers({ now: new Date(now) });
    const { rerender } = render(card({ updatedAt: "2026-12-26T10:00:00Z", now }));
    const line = slot("balance-card-updated");
    expect(line).toHaveTextContent("Updated 2 hours ago");
    expect(line).not.toHaveAttribute("data-stale");
    rerender(card({ updatedAt: "2026-12-23T10:00:00Z", now }));
    expect(line).toHaveTextContent("Updated 3 days ago, may be out of date");
    rerender(card({ updatedAt: "2026-12-26T10:00:00Z", now, staleAfter: 3_600_000 }));
    expect(line).toHaveAttribute("data-stale");
    vi.useRealTimers();
  });
});

it("rests without a time to watch, and warns of one that is none", () => {
  vi.useFakeTimers({ now: new Date(now) });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { rerender } = render(card());
  expect(vi.getTimerCount()).toBe(0);
  rerender(card({ updatedAt: "yesterday" }));
  expect(slot("balance-card-foot")).toBeNull();
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"yesterday"'));
  vi.useRealTimers();
});

it("is a link as a whole, with its buttons above", () => {
  const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  render(
    card({
      href: "/accounts/1",
      onClick,
      children: (
        <BalanceCardActions className="mt-2">
          <button type="button">Send</button>
        </BalanceCardActions>
      ),
    }),
  );
  expect(screen.getByRole("link", { name: "Everyday" })).toHaveAttribute("href", "/accounts/1");
  expect(slot("balance-card-actions")).toContainElement(
    screen.getByRole("button", { name: "Send" }),
  );
  expect(slot("balance-card-actions")).toHaveClass("mt-2");
});

it("hands on its ref, its classes and its attributes", () => {
  const ref = createRef<HTMLElement>();
  render(card({ ref, className: "max-w-xs", id: "one", "aria-label": "My account" } as never));
  expect(ref.current).toBe(screen.getByRole("article", { name: "My account" }));
  expect(ref.current).toHaveClass("max-w-xs");
  expect(ref.current).toHaveAttribute("id", "one");
});

it("has nothing that axe complains about", async () => {
  const { container } = render(
    <>
      {card({ balance: -40, available: 100, number: iban, fullNumber: true, updatedAt: now, now })}
      {card({ name: "Savings", href: "/savings", covered: true, onCoveredChange: () => {} })}
      {card({ name: "Joint", variant: "primary", balance: null })}
    </>,
  );
  await expectNoA11yViolations(container);
});

import { act, render, screen } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import {
  Price,
  PriceGroup,
  PriceLowest,
  PriceNote,
  type PriceProps,
  PriceSaving,
  PriceUnit,
} from "./price.js";

const plain = (text: string | null | undefined) => (text ?? "").replace(/\s/g, " ");

/** What is seen and what a screen reader reads, each with plain spaces. */
function both(element: ReactElement) {
  const { container, unmount } = render(
    <MoneyProvider currency="EUR" locale="en-IE">
      {element}
    </MoneyProvider>,
  );
  const without = (selector: string) => {
    const copy = container.cloneNode(true) as Element;
    for (const part of copy.querySelectorAll(selector)) part.remove();
    return plain(copy.textContent);
  };
  const found = { seen: without(".sr-only"), read: without("[aria-hidden=true]") };
  unmount();
  return found;
}
const price = (props: Omit<PriceProps, "ref">) => both(<Price {...props} />);
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Price", () => {
  it("writes an amount as its language does", () => {
    expect(price({ value: 1234.5 }).seen).toBe("€1,234.50");
    expect(price({ value: "1234.5", locale: "de-DE" }).seen).toBe("1.234,50 €");
    expect(price({ value: 1234.5, currency: "JPY", locale: "ja-JP" }).seen).toBe("￥1,235");
    expect(price({ value: 20, trimZeros: true }).seen).toBe("€20");
    expect(price({ value: -5 }).seen).toBe("-€5.00");
  });

  it("reads as now and was, and says neither without a sale", () => {
    expect(price({ value: 20 })).toEqual({ seen: "€20.00", read: "€20.00" });
    expect(price({ value: 20, was: "25.00" })).toEqual({
      seen: "€20.00 €25.00",
      read: "Now €20.00 Was €25.00",
    });
    render(<Price value={20} was={25} currency="EUR" locale="en-IE" />);
    expect(slot("price-was")?.tagName).toBe("S");
  });

  it("drops a former price that isn't higher, or isn't one", () => {
    for (const was of [20, "20.00", 15, 0, null, undefined, Number.NaN, ""]) {
      expect(price({ value: 20, was }), String(was)).toEqual({ seen: "€20.00", read: "€20.00" });
    }
    // Two that are written the same.
    expect(price({ value: 20, was: 20.004 }).seen).toBe("€20.00");
    // Over a range it has to be above all of it.
    expect(price({ value: 20, to: 35, was: 30 }).seen).toBe("€20.00 – €35.00");
    expect(price({ value: 20, to: 35, was: 40 }).seen).toBe("€20.00 – €35.00 €40.00");
  });

  it("draws a range, and one price without a tilde when its ends are equal", () => {
    expect(price({ value: 20, to: 35 }).seen).toBe("€20.00 – €35.00");
    expect(price({ value: 35, to: 20 }).seen).toBe("€20.00 – €35.00");
    expect(price({ value: 3, to: "3.00" }).seen).toBe("€3.00");
    expect(price({ value: 3, to: null }).seen).toBe("€3.00");
  });

  it("says from, but not where there is only one price", () => {
    expect(price({ value: 20, from: true }).seen).toBe("From €20.00");
    expect(price({ value: 20, to: 35, from: true }).seen).toBe("From €20.00");
    expect(price({ value: 20, to: 20, from: true }).seen).toBe("€20.00");
    expect(price({ value: 20, was: 25, from: true }).read).toBe("From €20.00 Was €25.00");
  });

  it("shows Free at 0, other words, or the amount", () => {
    expect(price({ value: 0 }).seen).toBe("Free");
    expect(price({ value: "0.00", free: "Gratis" }).seen).toBe("Gratis");
    expect(price({ value: 0, free: false }).seen).toBe("€0.00");
    expect(price({ value: 0, was: 5 }).read).toBe("Now Free Was €5.00");
    expect(price({ value: 0, to: 5 }).seen).toBe("€0.00 – €5.00");
    expect(price({ value: 0, period: "month" }).seen).toBe("Free");
    // "From Free" is no price.
    expect(price({ value: 0, from: true }).seen).toBe("From €0.00");
    expect(price({ value: 0, to: 5, from: true }).seen).toBe("From €0.00");
  });

  it("draws nothing for a price that is missing", () => {
    for (const value of [null, undefined, Number.NaN, "", "on request"]) {
      expect(price({ value }).seen, String(value)).toBe("");
      expect(slot("price")).toBeNull();
    }
  });

  it("draws a period short and reads it in full", () => {
    expect(price({ value: 12, period: "month" })).toEqual({
      seen: "€12.00/month",
      read: "€12.00 per month",
    });
    expect(price({ value: 12, was: 15, from: true, period: "seat" }).read).toBe(
      "From €12.00 per seat Was €15.00",
    );
  });

  it("speaks another language, wherever its words stand", () => {
    expect(
      price({
        value: 12,
        was: 15,
        period: "Monat",
        locale: "de-DE",
        labels: {
          now: (amount) => `${amount} jetzt`,
          was: (amount) => `Vorher ${amount}`,
          per: (amount, period) => `${amount} pro ${period}`,
        },
      }).read,
    ).toBe("12,00 € pro Monat jetzt Vorher 15,00 €");
    expect(price({ value: 12, from: true, labels: { from: (amount) => `${amount}~` } }).seen).toBe(
      "€12.00~",
    );
  });

  it("passes on attributes, a ref and another element", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Price
        ref={ref}
        value={3}
        currency="EUR"
        locale="en-IE"
        size="lg"
        tone="sale"
        className="font-normal"
        data-testid="price"
        render={<strong />}
      />,
    );
    const root = screen.getByTestId("price");
    expect(root).toBe(ref.current);
    expect(root.tagName).toBe("STRONG");
    expect(root).toHaveAttribute("data-size", "lg");
    expect(root).toHaveAttribute("data-tone", "sale");
    expect(root).toHaveClass("font-normal");
    expect(root).not.toHaveClass("font-semibold");
  });

  it("hydrates without a mismatch, and then follows the visitor's language", async () => {
    const page = (
      <PriceGroup>
        <Price value={1234.5} was={1500} currency="EUR" period="month" />
        <PriceSaving now={1234.5} was={1500} />
        <PriceUnit value={2.4} per={100} unit="gram" currency="EUR" />
      </PriceGroup>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    expect(container).toHaveTextContent("€1,234.50");
    document.body.append(container);
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, page, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(plain(container.textContent)).toContain("1.234,50 €");
  });
});

describe("PriceSaving", () => {
  it("says what is saved, rounded down", () => {
    expect(both(<PriceSaving now={80.1} was={100} />).seen).toBe("Save 19%");
    expect(both(<PriceSaving now="0.10" was="0.30" as="amount" />).seen).toBe("Save €0.20");
    expect(
      both(<PriceSaving now={75} was={100} locale="de-DE" label={(saving) => `−${saving}`} />).seen,
    ).toBe("−25 %");
  });

  it("draws nothing when nothing is saved, or a price is missing", () => {
    for (const [now, was] of [
      [100, 80],
      [80, 80],
      [80, null],
      [undefined, 80],
      ["soon", 80],
    ] as const) {
      expect(both(<PriceSaving now={now} was={was} />).seen).toBe("");
      expect(both(<PriceSaving now={now} was={was} as="amount" />).seen).toBe("");
    }
    // Half a per cent isn't worth a word. The cents are.
    expect(both(<PriceSaving now={99.5} was={100} />).seen).toBe("");
    expect(both(<PriceSaving now={99.5} was={100} as="amount" />).seen).toBe("Save €0.50");
  });
});

describe("PriceUnit", () => {
  it("draws the unit short and reads it in full", () => {
    expect(both(<PriceUnit value={2.4} per={100} unit="gram" />)).toEqual({
      seen: "€2.40/100 g",
      read: "€2.40 per 100 grams",
    });
    expect(both(<PriceUnit value={24} unit="kilogram" />)).toEqual({
      seen: "€24.00/kg",
      read: "€24.00 per kilogram",
    });
    expect(both(<PriceUnit value={24} unit="liter" locale="de-DE" />)).toEqual({
      seen: "24,00 €/l",
      read: "24,00 € per Liter",
    });
  });

  it("takes a word that Intl doesn't know as it is", () => {
    expect(both(<PriceUnit value={0.31} unit="wash" />).read).toBe("€0.31 per wash");
    expect(both(<PriceUnit value={3.1} per={10} unit="washes" />).seen).toBe("€3.10/10 washes");
  });

  it("draws nothing without a value", () => {
    expect(both(<PriceUnit value={null} unit="gram" />).seen).toBe("");
  });
});

describe("PriceLowest and PriceNote", () => {
  it("names the lowest price and the days it is of", () => {
    expect(both(<PriceLowest value={18} />).seen).toBe("Lowest price in the last 30 days: €18.00");
    expect(
      both(<PriceLowest value={18} days={60} label={(amount, days) => `${amount} (${days})`} />)
        .seen,
    ).toBe("€18.00 (60)");
    expect(both(<PriceLowest value={null} />).seen).toBe("");
  });

  it("says what the provider says of the tax, or the words it is given", () => {
    const tax = (included: "included" | "excluded" | undefined, note = <PriceNote />) =>
      both(<MoneyProvider tax={included}>{note}</MoneyProvider>).seen;
    expect(tax("included")).toBe("incl. tax");
    expect(tax("excluded")).toBe("excl. tax");
    expect(tax(undefined)).toBe("");
    expect(tax("included", <PriceNote labels={{ included: "incl. VAT" }} />)).toBe("incl. VAT");
    expect(tax(undefined, <PriceNote>plus delivery</PriceNote>)).toBe("plus delivery");
  });
});

it("has no accessibility violations as a group", async () => {
  const { container } = render(
    <MoneyProvider currency="EUR" locale="en-IE" tax="included">
      <PriceGroup layout="stacked">
        <Price value={39} was={52} size="lg" tone="sale" />
        <PriceSaving now={39} was={52} />
        <PriceLowest value={42} />
        <PriceNote />
      </PriceGroup>
    </MoneyProvider>,
  );
  expect(slot("price-group")).toHaveAttribute("data-layout", "stacked");
  await expectNoA11yViolations(container);
});

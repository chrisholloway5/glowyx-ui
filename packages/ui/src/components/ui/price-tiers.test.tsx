import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type PriceTier, PriceTiers, type PriceTiersProps } from "./price-tiers.js";

const tiers: PriceTier[] = [
  { upTo: null, unitAmount: 8 },
  { upTo: 10, unitAmount: 10 },
  { upTo: 49, unitAmount: 9 },
];
const Tiers = (props: Partial<Omit<PriceTiersProps, "ref">>) => (
  <PriceTiers currency="EUR" locale="en-IE" tiers={tiers} {...props} />
);
const part = (name: string) =>
  document.querySelector(`[data-slot=price-tiers-${name}]`)?.textContent?.replace(/\u00a0/g, " ");
const texts = (role: string) => screen.getAllByRole(role).map((each) => each.textContent);
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;

afterEach(() => vi.useRealTimers());

describe("the steps", () => {
  it("are sorted, without gaps, and the last goes on", () => {
    render(<Tiers />);
    expect(screen.getByRole("table", { name: "Prices by quantity" })).toBeInTheDocument();
    expect(texts("columnheader")).toEqual(["Quantity", "Price each", "You save"]);
    expect(texts("rowheader")).toEqual(["1 to 10", "11 to 49", "50 or more"]);
    expect(texts("cell")).toEqual(["€10.00", "", "€9.00", "10%", "€8.00", "20%"]);
  });

  it("write a step of one piece as one number, and begin at the least", () => {
    render(
      <Tiers
        min={5}
        tiers={[
          { upTo: 4, unitAmount: 12 },
          { upTo: 5, unitAmount: 10 },
          { upTo: 1000, unitAmount: 9 },
        ]}
      />,
    );
    expect(texts("rowheader")).toEqual(["5", "6 to 1,000"]);
  });

  it("keep 0.0045 as it is", () => {
    render(
      <Tiers
        tiers={[
          { upTo: 1000, unitAmount: "0.0060" },
          { upTo: null, unitAmount: "0.0045" },
        ]}
        showSaving="amount"
        quantity={2000}
      />,
    );
    expect(texts("cell")).toEqual(["€0.006", "", "€0.0045", "€0.0015"]);
    expect(part("total")).toBe("Total for 2,000: €9.00");
  });

  it("show a flat amount as one of its own, and claim no saving with it", () => {
    render(
      <Tiers
        tiers={[
          { upTo: 10, unitAmount: 10 },
          { upTo: null, unitAmount: 5, flatAmount: 20 },
        ]}
        quantity={12}
      />,
    );
    expect(texts("columnheader")).toHaveLength(2);
    expect(part("flat")).toBe("plus €20.00 once");
    expect(part("total")).toBe("Total for 12: 12 × €5.00 + €20.00 = €80.00");
  });

  it("say Ask us for a price that isn't there, and have no total then", () => {
    render(
      <Tiers quantity={60} tiers={[tiers[1] as PriceTier, { upTo: null, unitAmount: null }]} />,
    );
    expect(texts("cell")).toEqual(["€10.00", "Ask us"]);
    expect(part("total")).toBeUndefined();
  });

  it("are a plain price when there is one", () => {
    render(<Tiers tiers={[{ upTo: null, unitAmount: 5 }]} quantity={3} />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(part("only")).toBe("€5.00 each");
    expect(part("total")).toBe("Total for 3: €15.00");
    expect(part("mode")).toBeUndefined();
  });
});

describe("the total", () => {
  it.each([
    [1, "€10.00", "€10.00"],
    [10, "€100.00", "€100.00"],
    [11, "€99.00", "10 × €10.00 + 1 × €9.00 = €109.00"],
    [1000, "€8,000.00", "10 × €10.00 + 39 × €9.00 + 951 × €8.00 = €8,059.00"],
  ])("for %i follows the mode", (quantity, volume, graduated) => {
    const { rerender } = render(<Tiers quantity={quantity} />);
    const written = quantity.toLocaleString("en");
    expect(part("total")).toBe(`Total for ${written}: ${volume}`);
    expect(part("mode")).toBe("The price of the step you reach holds for all of them.");
    rerender(<Tiers quantity={quantity} mode="graduated" />);
    expect(part("total")).toBe(`Total for ${written}: ${graduated}`);
    expect(part("mode")).toBe("Each step's price holds for those within it, not for all.");
  });

  it("counts from the first piece when it is graduated, whatever the least is", () => {
    const onQuantityChange = vi.fn();
    render(
      <Tiers
        mode="graduated"
        min={5}
        quantity={12}
        onQuantityChange={onQuantityChange}
        tiers={[{ upTo: 3, unitAmount: 20 }, ...tiers]}
      />,
    );
    expect(texts("rowheader")).toEqual(["1 to 3", "4 to 10", "11 to 49", "50 or more"]);
    expect(part("total")).toBe("Total for 12: 3 × €20.00 + 7 × €10.00 + 2 × €9.00 = €148.00");
    // Its lowest quantity is less than can be ordered.
    fireEvent.click(screen.getByRole("radio", { name: /^4 to 10/ }));
    expect(onQuantityChange.mock.calls).toEqual([[5]]);
  });

  it("marks the step in words too", () => {
    render(<Tiers quantity={12} />);
    expect(screen.getAllByRole("row")[2]).toHaveAttribute("data-selected");
    expect(texts("rowheader")[1]).toBe("11 to 49 applies to your quantity");
  });

  it("says from how many the price holds below the least", () => {
    render(<Tiers min={5} quantity={2} unit={(_, written) => `${written} boxes`} />);
    expect(part("total")).toBe("From 5 boxes up");
    expect(part("current")).toBeUndefined();
  });

  it("has none above a list that ends", () => {
    render(<Tiers tiers={tiers.slice(1)} quantity={60} />);
    expect(texts("rowheader")).toEqual(["1 to 10", "11 to 49"]);
    expect(part("total")).toBeUndefined();
  });
});

describe("the hint", () => {
  const near = [
    { upTo: 9, unitAmount: 10 },
    { upTo: null, unitAmount: "9.50" },
  ];

  it("comes when the next step is within half of the quantity", () => {
    const { rerender } = render(<Tiers tiers={near} quantity={5} />);
    expect(part("hint")).toBeUndefined();
    rerender(<Tiers tiers={near} quantity={7} />);
    expect(part("hint")).toBe("3 more and each costs €9.50");
    rerender(<Tiers tiers={near} quantity={7} mode="graduated" />);
    expect(part("hint")).toBe("From 10 on, each further one costs €9.50");
    rerender(<Tiers tiers={near} quantity={7} hint={false} />);
    expect(part("hint")).toBeUndefined();
  });

  it("says when more would cost less in all, but not for graduated prices", () => {
    const { rerender } = render(<Tiers quantity={48} />);
    expect(part("hint")).toBe("50 would cost €400.00 in all, which is less");
    rerender(<Tiers quantity={48} mode="graduated" />);
    expect(part("hint")).toBe("From 50 on, each further one costs €8.00");
  });

  it("is said once the quantity rests, and not when the page opens", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Tiers quantity={48} />);
    act(() => vi.advanceTimersByTime(2000));
    expect(spoken()).toBe("");
    rerender(<Tiers quantity={47} />);
    rerender(<Tiers quantity={46} />);
    act(() => vi.advanceTimersByTime(999));
    expect(spoken()).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(spoken()).toBe("50 would cost €400.00 in all, which is less");
  });
});

describe("choosing a step", () => {
  it.each(["table", "chips", "cards"] as const)("gives its lowest number, in %s", (variant) => {
    const onQuantityChange = vi.fn();
    render(<Tiers variant={variant} quantity={3} onQuantityChange={onQuantityChange} />);
    expect(screen.getByRole("radiogroup", { name: "Prices by quantity" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { checked: true })).toHaveAccessibleName(
      "1 to 10, €10.00 each",
    );
    fireEvent.click(screen.getByRole("radio", { name: "11 to 49, €9.00 each, Save 10%" }));
    expect(onQuantityChange.mock.calls).toEqual([[11]]);
  });

  it("isn't there without a handler", () => {
    render(<Tiers variant="chips" quantity={3} />);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("list", { name: "Prices by quantity" })).toBeInTheDocument();
    expect(texts("listitem")[0]).toBe("1 to 10€10.00applies to your quantity");
  });
});

it("passes on the rest of its props, and a ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<PriceTiers ref={ref} id="prices" className="max-w-sm" tiers={tiers} currency="EUR" />);
  expect(ref.current).toHaveAttribute("id", "prices");
  expect(ref.current).toHaveClass("max-w-sm");
});

it("is accessible, and draws on a server", async () => {
  const { container } = render(
    <>
      <Tiers quantity={12} />
      <Tiers quantity={12} onQuantityChange={() => {}} />
      <Tiers quantity={12} variant="cards" onQuantityChange={() => {}} />
    </>,
  );
  await expectNoA11yViolations(container);
  expect(renderToString(<Tiers quantity={12} />)).toContain("11 to 49");
});

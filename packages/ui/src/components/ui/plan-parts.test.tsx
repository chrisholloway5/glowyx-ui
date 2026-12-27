import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import type { Plan } from "../../lib/pricing-math.js";
import {
  type BillingPeriod,
  BillingPeriodProvider,
  type BillingPeriodProviderProps,
  BillingPeriodSwitch,
  PlanAction,
  PlanFeatures,
  PlanPrice,
} from "./plan-parts.js";

const base = {
  description: "For a small team",
  currency: "USD",
  features: [],
  action: { label: "Choose", href: "/start" },
};
const starter: Plan = {
  ...base,
  id: "starter",
  name: "Starter",
  prices: { month: 10, year: 108 },
};
const studio: Plan = {
  ...base,
  id: "studio",
  name: "Studio",
  unit: "person",
  prices: { month: 30, year: 288 },
};
const monthlyOnly: Plan = { ...base, id: "pass", name: "Pass", prices: { month: 15 } };
const free: Plan = { ...base, id: "free", name: "Hobby", price: "free" };
const custom: Plan = { ...base, id: "custom", name: "Chain", price: "custom" };

function Prices({ plans, ...props }: BillingPeriodProviderProps & { plans: Plan[] }) {
  return (
    <MoneyProvider locale="en-US">
      <BillingPeriodProvider {...props}>
        <BillingPeriodSwitch plans={plans} />
        {plans.map((plan) => (
          <article key={plan.id} aria-label={plan.name}>
            <PlanPrice plan={plan} />
            <PlanAction plan={plan} />
          </article>
        ))}
      </BillingPeriodProvider>
    </MoneyProvider>
  );
}

const card = (name: string) => screen.getByRole("article", { name });
const amount = (name: string) =>
  card(name).querySelector("[data-slot=plan-price-line]")?.textContent;
const charge = (name: string) =>
  card(name).querySelector("[data-slot=plan-price-charge]")?.textContent;
const radio = (name: string) => screen.getByRole("radio", { name });

/** A parent that says no. */
function Refusing({ asked }: { asked: (period: BillingPeriod) => void }) {
  const [value] = useState<BillingPeriod>("month");
  return <Prices plans={[starter]} value={value} onValueChange={asked} />;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("the period", () => {
  it("changes with the arrow keys, and all plans follow", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(<Prices plans={[starter, studio]} onValueChange={changed} />);
    expect(screen.getByRole("radiogroup", { name: "Billing period" })).toBeInTheDocument();
    expect(radio("Monthly")).toBeChecked();
    expect(amount("Starter")).toBe("$10 per month");
    expect(amount("Studio")).toBe("$30 per person, per month");
    expect(charge("Starter")).toBe("Billed monthly, cancel any time");

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(changed.mock.calls).toEqual([["year"]]);
    expect(radio("Yearly")).toBeChecked();
    expect(amount("Starter")).toBe("$9 per month");
    expect(charge("Starter")).toBe("Billed $108 once a year");
    expect(amount("Studio")).toBe("$24 per person, per month");
    expect(charge("Studio")).toBe("Billed $288 per person once a year");
  });

  it("stays as it is when the parent refuses the change", async () => {
    const user = userEvent.setup();
    const asked = vi.fn();
    render(<Refusing asked={asked} />);
    await user.click(radio("Yearly"));
    expect(asked).toHaveBeenCalledWith("year");
    expect(radio("Monthly")).toBeChecked();
    expect(amount("Starter")).toBe("$10 per month");
  });

  it("is the same in two switches", async () => {
    const user = userEvent.setup();
    render(
      <BillingPeriodProvider>
        <BillingPeriodSwitch label="Top" />
        <BillingPeriodSwitch label="Bottom" />
      </BillingPeriodProvider>,
    );
    const inside = (name: string) => within(screen.getByRole("radiogroup", { name }));
    await user.click(inside("Top").getByRole("radio", { name: "Yearly" }));
    expect(inside("Bottom").getByRole("radio", { name: "Yearly" })).toBeChecked();
  });

  it("is spoken once for each change, and not at first", () => {
    vi.useFakeTimers();
    const page = (value: BillingPeriod) => (
      <StrictMode>
        <Prices plans={[starter, studio]} value={value} />
      </StrictMode>
    );
    const { rerender } = render(page("month"));
    const region = screen.getByRole("status");
    const spoken: string[] = [];
    const wait = () => {
      act(() => void vi.advanceTimersByTime(1000));
      spoken.push(region.textContent ?? "");
      act(() => void vi.advanceTimersByTime(6000));
    };
    wait();
    rerender(page("year"));
    wait();
    // Drawn again for another reason.
    rerender(page("year"));
    wait();
    rerender(page("month"));
    wait();
    expect(spoken).toEqual([
      "",
      "Prices for yearly billing shown",
      "",
      "Prices for monthly billing shown",
    ]);
  });

  it("is shared by the providers inside another one", async () => {
    const user = userEvent.setup();
    const [changed, asked] = [vi.fn(), vi.fn()];
    render(
      <BillingPeriodProvider defaultValue="year" onValueChange={changed}>
        <Prices plans={[starter]} onValueChange={asked} />
        <Prices plans={[studio]} />
      </BillingPeriodProvider>,
    );
    expect(charge("Starter")).toBe("Billed $108 once a year");
    expect(charge("Studio")).toBe("Billed $288 per person once a year");
    await user.click(screen.getAllByRole("radio", { name: "Monthly" })[0] as HTMLElement);
    expect(amount("Starter")).toBe("$10 per month");
    expect(amount("Studio")).toBe("$30 per person, per month");
    expect([changed.mock.calls, asked.mock.calls]).toEqual([[["month"]], [["month"]]]);
  });

  it("belongs to the provider inside that begins with one, or is given one", async () => {
    const user = userEvent.setup();
    render(
      <BillingPeriodProvider>
        <BillingPeriodSwitch />
        <Prices plans={[starter]} defaultValue="month" />
        <Prices plans={[studio]} value="month" />
      </BillingPeriodProvider>,
    );
    await user.click(screen.getAllByRole("radio", { name: "Yearly" })[0] as HTMLElement);
    expect(amount("Starter")).toBe("$10 per month");
    expect(amount("Studio")).toBe("$30 per person, per month");
  });

  it.each([
    ["its own words", () => "Changed for all", "Changed for all"],
    ["the words of a provider inside", undefined, "Jahrespreise"],
  ])("is spoken once for all that share it, in %s", (_, changeLabel, said) => {
    vi.useFakeTimers();
    render(
      <BillingPeriodProvider changeLabel={changeLabel}>
        <Prices plans={[starter]} changeLabel={() => "Jahrespreise"} />
        <Prices plans={[studio]} />
      </BillingPeriodProvider>,
    );
    // In the one that has no words of its own.
    fireEvent.click(screen.getAllByRole("radio", { name: "Yearly" })[1] as HTMLElement);
    act(() => void vi.advanceTimersByTime(1000));
    const spoken = screen.getAllByRole("status").map((region) => region.textContent);
    expect(spoken.filter(Boolean)).toEqual([said]);
  });

  it("is in the first paint of the server", () => {
    const html = renderToString(<Prices plans={[starter]} defaultValue="year" />);
    expect(html).toContain("Billed $108 once a year");
  });
});

describe("BillingPeriodSwitch", () => {
  it("writes the largest saving, and describes the yearly choice with it", () => {
    render(<Prices plans={[starter, studio, free, custom]} />);
    expect(radio("Yearly")).toHaveAccessibleDescription("Save up to 20%");
  });

  it("doesn't say up to when all plans save the same", () => {
    render(<Prices plans={[studio, free, custom]} />);
    expect(radio("Yearly")).toHaveAccessibleDescription("Save 20%");
  });

  it("doesn't say up to for a plan whose prices are 0 or that is paid once", () => {
    const zero: Plan = { ...base, id: "zero", name: "Zero", prices: { month: 0, year: 0 } };
    const once: Plan = { ...base, id: "once", name: "Once", prices: { once: 900 } };
    render(<Prices plans={[studio, zero, once]} />);
    expect(radio("Yearly")).toHaveAccessibleDescription("Save 20%");
  });

  it("says nothing of a saving when there is none", () => {
    render(<Prices plans={[monthlyOnly]} />);
    expect(screen.queryByText(/save/i)).toBeNull();
    expect(radio("Yearly")).not.toHaveAttribute("aria-describedby");
  });

  it("says what is missing when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<BillingPeriodSwitch />)).toThrow(/inside a BillingPeriodProvider/);
    vi.restoreAllMocks();
  });
});

describe("PlanPrice", () => {
  it.each([
    [free, "Free", "Nothing to pay"],
    [{ ...starter, prices: { month: 0, year: 0 } } as Plan, "Free", "Nothing to pay"],
    [custom, "Let's talk", "Price on request"],
    [monthlyOnly, "$15 per month", "Billed monthly only"],
    [
      { ...starter, prices: { year: "290" } } as Plan,
      "$24.17 per month",
      "Billed $290 once a year only",
    ],
    [{ ...starter, prices: { once: 900 } } as Plan, "$900", "Paid once"],
    [{ ...studio, prices: { once: 900 } } as Plan, "$900 per person", "Paid once"],
  ])("shows %o in both periods", (plan, seen, under) => {
    const { rerender } = render(<Prices plans={[plan]} value="month" />);
    for (const value of ["month", "year"] as const) {
      rerender(<Prices plans={[plan]} value={value} />);
      expect([amount(plan.name), charge(plan.name)]).toEqual([seen, under]);
    }
  });

  it("shows the price a plan has without a provider", () => {
    render(
      <>
        <PlanPrice plan={monthlyOnly} locale="en-US" />
        <PlanPrice plan={{ ...starter, prices: { year: 108 } } as Plan} locale="en-US" />
      </>,
    );
    expect(screen.getByText("Billed monthly, cancel any time")).toBeInTheDocument();
    expect(screen.getByText("Billed $108 once a year")).toBeInTheDocument();
  });

  it("takes other words and another language", () => {
    render(
      <PlanPrice
        plan={{ ...starter, currency: "EUR", prices: { year: 294 } } as Plan}
        locale="de-DE"
        labels={{ perMonth: () => "im Monat", yearly: (price) => `${price} im Jahr` }}
      />,
    );
    expect(screen.getByText("24,50 €")).toBeInTheDocument();
    expect(screen.getByText("im Monat")).toBeInTheDocument();
    expect(screen.getByText("294 € im Jahr")).toBeInTheDocument();
  });
});

describe("PlanFeatures", () => {
  it("is a list named by its heading, and says in words what is missing", async () => {
    const { container } = render(
      <PlanFeatures
        heading="Everything in Starter, and"
        features={[
          { text: "Storage", value: "10 GB", note: "from March" },
          { text: "Audit log", included: false },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Everything in Starter, and" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Storage 10 GB from March",
      "Not included: Audit log",
    ]);
    await expectNoA11yViolations(container);
  });

  it("draws nothing without features", () => {
    const { container } = render(<PlanFeatures heading="In it" features={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("PlanAction", () => {
  const to = (href: string, plan: Plan = starter): Plan => ({
    ...plan,
    action: { label: "Choose", href },
  });

  it("adds period and quantity, and leaves the rest of the address alone", () => {
    render(
      <BillingPeriodProvider defaultValue="year">
        <PlanAction plan={to("/start?from=a%20b+c&period=month&sig=x==#pay")} quantity={5} />
      </BillingPeriodProvider>,
    );
    expect(screen.getByRole("link", { name: "Choose Starter" })).toHaveAttribute(
      "href",
      "/start?from=a%20b+c&sig=x==&period=year&quantity=5#pay",
    );
  });

  it.each([
    [
      "the period that a plan has",
      to("https://example.com/a", monthlyOnly),
      undefined,
      "https://example.com/a?period=month",
    ],
    ["no period for a free plan", to("/a?b=1", free), undefined, "/a?b=1"],
    ["no quantity while its field is empty", to("/a", free), Number.NaN, "/a"],
    [
      "to a query with names that every object has",
      to("/a?constructor=x&toString=1", monthlyOnly),
      undefined,
      "/a?constructor=x&toString=1&period=month",
    ],
    ["nothing to a mail address", to("mailto:sales@example.com"), 3, "mailto:sales@example.com"],
    ["nothing to a place on the page", to("#contact"), 3, "#contact"],
  ])("adds %s", (_, plan, quantity, href) => {
    render(
      <BillingPeriodProvider defaultValue="year">
        <PlanAction plan={plan} quantity={quantity} />
      </BillingPeriodProvider>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", href);
  });

  it("doesn't say the plan twice", () => {
    const named = { ...starter, action: { label: "Choose Starter", href: "/a" } };
    render(<PlanAction plan={named} />);
    expect(screen.getByRole("link", { name: "Choose Starter" })).not.toHaveAttribute("aria-label");
  });
});

it("has no accessibility violations", async () => {
  const { container } = render(<Prices plans={[starter, studio, free, custom]} />);
  await expectNoA11yViolations(container);
});

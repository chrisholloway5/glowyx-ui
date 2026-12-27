import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { Plan } from "../../lib/pricing-math.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  PlanPicker,
  PlanPickerChange,
  type PlanPickerChangeProps,
  PlanPickerPlan,
  type PlanPickerProps,
} from "./plan-picker.js";

const action = { label: "Talk to us", href: "/contact" };

const starter: Plan = {
  id: "starter",
  name: "Starter",
  description: "For one person.",
  currency: "EUR",
  price: "free",
  features: [{ text: "3 projects" }],
  action,
};
const studio: Plan = {
  id: "studio",
  name: "Studio",
  description: "For a small team.",
  currency: "EUR",
  prices: { month: 24, year: 240 },
  features: [{ text: "Unlimited projects" }, { text: "History", value: "30 days" }],
  action,
};
const agency: Plan = {
  id: "agency",
  name: "Agency",
  description: "For many clients.",
  currency: "EUR",
  prices: { month: 79, year: 790 },
  features: [
    { text: "Unlimited projects" },
    { text: "History", value: "1 year" },
    { text: "A space for each client" },
    { text: "A phone number", included: false },
  ],
  action,
};
const monthlyOnly: Plan = { ...studio, id: "event", name: "Event", prices: { month: 50 } };
const custom: Plan = {
  id: "group",
  name: "Group",
  description: "For several companies.",
  currency: "EUR",
  price: "custom",
  features: [],
  action,
};
const team: Plan = {
  ...studio,
  id: "team",
  name: "Team",
  unit: "person",
  limit: 5,
  prices: { month: "7.90", year: "79.00" },
};

const picker = (props: Partial<PlanPickerProps> = {}) => (
  <PlanPicker locale="en-IE" plans={[starter, studio, agency]} {...props} />
);
const withChange = (change: PlanPickerChangeProps, props: Partial<PlanPickerProps> = {}) =>
  picker({
    current: { plan: "agency", period: "month" },
    ...props,
    children: <PlanPickerChange {...change} />,
  });

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const group = () => screen.getByRole("radiogroup", { name: "Plan" });
const radio = (name: string) =>
  within(group()).getByRole("radio", { name: new RegExp(`^${name}\\b`) });
const switchTo = (name: "Monthly" | "Yearly") =>
  fireEvent.click(
    within(screen.getByRole("radiogroup", { name: "Billing period" })).getByRole("radio", {
      name: new RegExp(name),
    }),
  );
const cardOf = (id: string) => document.querySelector<HTMLElement>(`[data-plan="${id}"]`);
const priceOf = (id: string) =>
  cardOf(id)?.querySelector("[data-slot=plan-price-line]")?.textContent;
const chargeOf = (id: string) =>
  cardOf(id)?.querySelector("[data-slot=plan-price-charge]")?.textContent;
const figures = () => slots("plan-picker-figure").map((each) => each.textContent);

describe("PlanPicker", () => {
  it("chooses a plan and says so", () => {
    const onValueChange = vi.fn();
    render(picker({ onValueChange }));
    expect(within(group()).queryByRole("radio", { checked: true })).toBeNull();
    fireEvent.click(radio("Studio"));
    expect(onValueChange.mock.calls).toEqual([["studio"]]);
    expect(radio("Studio")).toBeChecked();
    // Anywhere on its card.
    fireEvent.click(cardOf("agency") as HTMLElement);
    expect(radio("Agency")).toBeChecked();
  });

  it("names a plan with its price, what is charged and whose it is", () => {
    render(picker({ current: { plan: "studio", period: "year" } }));
    expect(radio("Studio")).toHaveAccessibleName(
      "Studio €20 per month Billed €240 once a year Your plan now",
    );
  });

  it("keeps the chosen plan when the period is switched, and always writes what is charged", () => {
    const onPeriodChange = vi.fn();
    render(picker({ defaultValue: "studio", onPeriodChange }));
    expect(priceOf("studio")).toBe("€24 per month");
    expect(chargeOf("studio")).toBe("Billed monthly, cancel any time");
    switchTo("Yearly");
    expect(onPeriodChange.mock.calls).toEqual([["year"]]);
    expect(radio("Studio")).toBeChecked();
    expect(priceOf("studio")).toBe("€20 per month");
    expect(chargeOf("studio")).toBe("Billed €240 once a year");
    expect(chargeOf("agency")).toBe("Billed €790 once a year");
  });

  it("starts with what the person has, and marks it without taking it away", () => {
    render(picker({ current: { plan: "studio", period: "year" } }));
    expect(radio("Studio")).toBeChecked();
    expect(radio("Studio")).not.toHaveAttribute("aria-disabled", "true");
    expect(chargeOf("studio")).toBe("Billed €240 once a year");
    expect(slot("plan-picker-current")).toHaveTextContent("Your plan now");
    switchTo("Monthly");
    expect(slot("plan-picker-current")).toHaveTextContent("Your plan, yearly");
  });

  it("leaves the value and the period to you when you control them", () => {
    const { rerender } = render(picker({ value: "studio", period: "month" }));
    fireEvent.click(radio("Agency"));
    switchTo("Yearly");
    expect(radio("Studio")).toBeChecked();
    expect(chargeOf("studio")).toBe("Billed monthly, cancel any time");
    rerender(picker({ value: null, period: "year" }));
    expect(within(group()).queryByRole("radio", { checked: true })).toBeNull();
    expect(chargeOf("studio")).toBe("Billed €240 once a year");
  });

  it("keeps a plan that lacks the period, and says that it is monthly only", () => {
    render(picker({ plans: [studio, monthlyOnly], defaultPeriod: "year", defaultValue: "event" }));
    expect(priceOf("event")).toBe("€50 per month");
    expect(chargeOf("event")).toBe("Billed monthly only");
    expect(radio("Event")).toBeChecked();
  });

  it("has no switch where there is one period, and says nothing of only", () => {
    render(picker({ plans: [monthlyOnly, { ...monthlyOnly, id: "two", name: "Two" }] }));
    expect(screen.queryByRole("radiogroup", { name: "Billing period" })).toBeNull();
    expect(chargeOf("event")).toBe("Billed monthly, cancel any time");
  });

  it("multiplies a price by person without an error, and shows both", () => {
    const { rerender } = render(
      picker({ plans: [{ ...team, limit: undefined }, studio], quantity: 7 }),
    );
    expect(priceOf("team")).toBe("€55.30 per month");
    expect(slot("plan-picker-quantity")).toHaveTextContent("7 × €7.90 per person, each month");
    switchTo("Yearly");
    expect(chargeOf("team")).toBe("Billed €553 once a year");
    expect(slot("plan-picker-quantity")).toHaveTextContent("7 × €79 per person, each year");
    // One without a unit costs the same for everybody.
    expect(chargeOf("studio")).toBe("Billed €240 once a year");
    // The field it comes from is empty for a moment.
    rerender(picker({ plans: [{ ...team, limit: undefined }, studio], quantity: Number.NaN }));
    expect(priceOf("team")).toBe("Free");
  });

  it("disables a plan that holds too few, with its reason", () => {
    render(picker({ plans: [team, studio], quantity: 12 }));
    expect(radio("Team")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Team")).toHaveAccessibleDescription("Holds 5, and you need 12.");
    fireEvent.click(cardOf("team") as HTMLElement);
    expect(radio("Team")).not.toBeChecked();
  });

  it("has nothing chosen while the chosen plan holds too few, and the plan again once it is enough", () => {
    const page = (quantity: number) => (
      <form aria-label="Plan form">
        {picker({
          plans: [team, { ...studio, unit: "person" }],
          defaultValue: "team",
          quantity,
          name: "plan",
          periodName: "period",
          children: <PlanPickerChange dueNow="1.00" />,
        })}
      </form>
    );
    const { rerender } = render(page(5));
    const sent = () => [
      ...new FormData(screen.getByRole<HTMLFormElement>("form", { name: "Plan form" })),
    ];
    const all = [
      ["plan", "team"],
      ["period", "month"],
    ];
    expect(sent()).toEqual(all);
    rerender(page(6));
    expect(within(group()).queryByRole("radio", { checked: true })).toBeNull();
    expect(slot("plan-picker-change")).toBeNull();
    expect(sent()).toEqual([]);
    rerender(page(4));
    expect(radio("Team")).toBeChecked();
    expect(sent()).toEqual(all);
  });

  it("sends no period of a plan that can't be had, and not the only plan either", () => {
    const { rerender } = render(
      <form aria-label="Plan form">
        {picker({
          defaultValue: "studio",
          disabledPlans: { studio: "No longer sold." },
          name: "plan",
          periodName: "period",
        })}
      </form>,
    );
    const sent = () => [
      ...new FormData(screen.getByRole<HTMLFormElement>("form", { name: "Plan form" })),
    ];
    expect(radio("Studio")).toBeChecked();
    expect(sent()).toEqual([]);
    rerender(
      <form aria-label="Plan form">
        {picker({ plans: [team], quantity: 6, name: "plan", periodName: "period" })}
      </form>,
    );
    expect(sent()).toEqual([]);
  });

  it("disables what you say, with a reason of yours", () => {
    render(picker({ disabledPlans: { starter: "You have 12 projects." } }));
    expect(radio("Starter")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Starter")).toHaveAccessibleDescription("You have 12 projects.");
  });

  it("recommends with a word and a reason, and chooses nothing", () => {
    render(
      picker({
        plans: [starter, { ...studio, recommended: true }, agency],
        recommended: { plan: "agency", reason: "You work for 14 clients." },
      }),
    );
    expect(slots("plan-picker-recommended")).toHaveLength(1);
    expect(radio("Agency")).toHaveAccessibleName(/Recommended$/);
    expect(radio("Agency")).toHaveAccessibleDescription("You work for 14 clients.");
    expect(within(group()).queryByRole("radio", { checked: true })).toBeNull();
  });

  it("has a link in place of the radio button where there is no price", () => {
    render(picker({ plans: [studio, custom] }));
    expect(within(group()).getAllByRole("radio")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Talk to us Group" })).toHaveAttribute(
      "href",
      "/contact",
    );
    // Its arrow keys are its own.
    fireEvent.keyDown(screen.getByRole("link"), { key: "ArrowUp" });
    expect(within(group()).queryByRole("radio", { checked: true })).toBeNull();
  });

  it("is a card and no choice with one plan, and a form sends it", () => {
    render(
      <form aria-label="Plan form">
        {picker({ plans: [studio], name: "plan", periodName: "period" })}
      </form>,
    );
    expect(screen.queryByRole("radiogroup", { name: "Plan" })).toBeNull();
    expect(screen.getByRole("group", { name: "Plan" })).toHaveTextContent("Studio");
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Plan form" });
    expect([...new FormData(form)]).toEqual([
      ["plan", "studio"],
      ["period", "month"],
    ]);
  });

  it("sends the plan and the period once, and a reset brings both back", async () => {
    render(
      <form aria-label="Plan form">
        {picker({ plans: [studio, monthlyOnly], name: "plan", periodName: "period" })}
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Plan form" });
    const sent = () => [...new FormData(form)].filter(([name]) => /^p/.test(name));
    expect(sent()).toEqual([]);
    fireEvent.click(radio("Studio"));
    switchTo("Yearly");
    expect(sent()).toEqual([
      ["plan", "studio"],
      ["period", "year"],
    ]);
    // It has no price by the year.
    fireEvent.click(radio("Event"));
    expect(sent()).toEqual([
      ["plan", "event"],
      ["period", "month"],
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(sent()).toEqual([]));
    expect(chargeOf("studio")).toBe("Billed monthly, cancel any time");
  });

  it("takes the name, the hint and the error of a Field, and the switch doesn't", async () => {
    const onSubmit = vi.fn();
    render(
      <Form onFormSubmit={onSubmit}>
        <Field name="plan">
          <FieldLabel>Your subscription</FieldLabel>
          {picker({ required: true })}
          <FieldDescription>You can change it at any time.</FieldDescription>
          <FieldError>Please choose a plan.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    const plans = screen.getByRole("radiogroup", { name: "Your subscription" });
    expect(plans).toHaveAccessibleDescription("You can change it at any time.");
    const periods = screen.getByRole("radiogroup", { name: "Billing period" });
    await userEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(plans).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByText("Please choose a plan.")).toBeInTheDocument();
    expect(periods).not.toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(within(plans).getByRole("radio", { name: /^Studio/ }));
    await userEvent.click(within(periods).getByRole("radio", { name: /Yearly/ }));
    await userEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ plan: "studio" });
  });

  it("stands in rows from five plans on, and where you say so", () => {
    const five = [1, 2, 3, 4, 5].map((at) => ({ ...studio, id: `p${at}`, name: `Plan ${at}` }));
    const { rerender } = render(picker({ plans: five, "aria-label": "Many" }));
    expect(slot("plan-picker")).toHaveAttribute("data-layout", "rows");
    rerender(picker({ plans: five, layout: "cards" }));
    expect(slot("plan-picker")).toHaveAttribute("data-layout", "cards");
    rerender(picker());
    expect(slot("plan-picker")).toHaveAttribute("data-layout", "cards");
  });

  it("draws a plan in your own way, and passes on refs, classes and props", () => {
    const root = createRef<HTMLDivElement>();
    const item = createRef<HTMLElement>();
    render(
      <PlanPicker
        ref={root}
        id="plans"
        className="gap-8"
        plans={[studio, agency]}
        renderPlan={(plan) => (
          <PlanPickerPlan
            ref={plan.id === "studio" ? item : undefined}
            plan={plan}
            className="shadow-lg"
            data-testid={plan.id}
          >
            <p>More of {plan.name}</p>
          </PlanPickerPlan>
        )}
      />,
    );
    expect(root.current).toHaveAttribute("id", "plans");
    expect(root.current).toHaveClass("gap-8");
    expect(root.current).not.toHaveClass("gap-4");
    expect(item.current).toBe(radio("Studio"));
    expect(screen.getByTestId("agency")).toBe(radio("Agency"));
    expect(slots("choice-card")[0]).toHaveClass("shadow-lg");
    expect(screen.getByText("More of Agency")).toBeInTheDocument();
  });

  it("takes your words", () => {
    render(
      picker({
        locale: "de-DE",
        labels: { name: "Tarif", yearly: "Jährlich", current: () => "Dein Tarif" },
        priceLabels: { perMonth: () => "im Monat", monthly: "Monatlich abgerechnet" },
        current: { plan: "studio" },
      }),
    );
    expect(screen.getByRole("radiogroup", { name: "Tarif" })).toBeInTheDocument();
    expect(slot("plan-picker-current")).toHaveTextContent("Dein Tarif");
    expect(priceOf("studio")?.replace("\u00a0", " ")).toBe("24 € im Monat");
    expect(chargeOf("studio")).toBe("Monatlich abgerechnet");
  });

  it("leaves no English beside your words: the saving, what is read out, and the word for an error", () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const labels = {
      saving: (percent: string, upTo: boolean) => `${upTo ? "Bis zu " : ""}${percent} sparen`,
      shown: (period: string) => (period === "year" ? "Preise im Jahr" : "Preise im Monat"),
      error: "Fehler:",
      failed: "Der Preis lässt sich gerade nicht berechnen.",
    };
    render(
      picker({
        locale: "de-DE",
        labels,
        current: { plan: "starter" },
        defaultValue: "studio",
        children: <PlanPickerChange error />,
      }),
    );
    expect(slot("billing-period-saving")?.textContent?.replace("\u00a0", " ")).toMatch(
      /^(Bis zu )?\d+ % sparen$/,
    );
    expect(slot("plan-picker-failed")).toHaveTextContent(/^Fehler: ?Der Preis lässt/);
    fireEvent.click(screen.getByRole("radio", { name: "Yearly" }));
    act(() => vi.advanceTimersByTime(2000));
    const heard = screen.getAllByRole("status").map((each) => each.textContent);
    expect(heard).toContain("Preise im Jahr");
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PlanPickerPlan plan={studio} />)).toThrow(
      "Glowyx UI: PlanPickerPlan must stand inside a PlanPicker.",
    );
    expect(() => render(<PlanPickerChange />)).toThrow("PlanPickerChange must stand inside");
    vi.mocked(console.error).mockRestore();
  });

  it("wakes up without a complaint", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = withChange(
      { startsAt: "2027-02-01", dueNow: "12.00" },
      { locale: undefined, plans: [studio, agency, custom], defaultValue: "studio" },
    );
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    expect(box.textContent).toContain("Starts on February 1, 2027");
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(box, page);
    });
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
    box.remove();
    error.mockRestore();
  });

  it("has nothing that axe complains about", async () => {
    const { container } = render(
      withChange(
        { startsAt: "now", dueNow: "12.00" },
        {
          plans: [team, studio, agency, custom],
          quantity: 12,
          defaultValue: "studio",
          recommended: { plan: "studio", reason: "It holds all of you." },
        },
      ),
    );
    await expectNoA11yViolations(container);
  });
});

describe("PlanPickerChange", () => {
  it("waits for a choice when the figures are there already", () => {
    render(withChange({ dueNow: "12.00", credit: "3.00" }, { value: null }));
    expect(slot("plan-picker-change")).toBeNull();
  });

  it("draws nothing without a choice, and says when nothing changes", () => {
    const { rerender } = render(withChange({}, { value: null }));
    expect(slot("plan-picker-change")).toBeNull();
    rerender(withChange({ dueNow: 0 }, { value: "agency" }));
    expect(slot("plan-picker-change")).toHaveTextContent(/^This is your plan now\.$/);
    // Another number of people is a change as well.
    rerender(
      withChange(
        {},
        { value: "agency", current: { plan: "agency", period: "month", quantity: 3 }, quantity: 4 },
      ),
    );
    expect(slot("plan-picker-to")).toHaveTextContent("Agency, billed monthly");
  });

  it("takes the plan that they have in the other period for a change", () => {
    render(withChange({ startsAt: "now" }));
    switchTo("Yearly");
    expect(slot("plan-picker-to")).toHaveTextContent("Agency, billed yearly Starts at once");
    expect(slot("plan-picker-losses")).toBeNull();
  });

  it("shows your figures, and what is due in one line of its own", () => {
    render(
      withChange(
        {
          startsAt: "now",
          credit: "12.40",
          dueNow: "227.60",
          next: { amount: 240, date: "2027-12-26" },
        },
        { defaultValue: "studio" },
      ),
    );
    expect(figures()).toEqual([
      "Credit from your plan-€12.40",
      "Due now€227.60",
      "Next payment€240.00 on 26 December 2027",
    ]);
  });

  it("writes a moment as the day that it is in your zone", () => {
    render(
      withChange(
        { startsAt: new Date("2027-01-31T23:30:00Z"), timeZone: "Europe/Vienna" },
        { defaultValue: "studio" },
      ),
    );
    expect(slot("plan-picker-starts")).toHaveTextContent("Starts on 1 February 2027");
  });

  it("lists the features that go on the way down, and none on the way up", () => {
    const { rerender } = render(withChange({}, { value: "studio" }));
    const list = screen.getByText("What you lose").nextElementSibling as HTMLElement;
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((each) => each.textContent),
    ).toEqual(["History 1 year", "A space for each client"]);
    rerender(withChange({}, { value: "agency", current: { plan: "studio", period: "month" } }));
    expect(slot("plan-picker-losses")).toBeNull();
    rerender(withChange({ losses: ["Two seats"] }, { value: "studio" }));
    expect(slots("plan-picker-loss").map((each) => each.textContent)).toEqual(["Two seats"]);
    rerender(withChange({ losses: [] }, { value: "studio" }));
    expect(slot("plan-picker-losses")).toBeNull();
  });

  it("says that it couldn't be worked out, and tries again", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      withChange({ error: true, onRetry, dueNow: 5 }, { value: "studio" }),
    );
    expect(slot("plan-picker-failed")).toHaveTextContent("What it costs couldn't be worked out.");
    expect(figures()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(withChange({ error: "Your card has expired." }, { value: "studio" }));
    expect(slot("plan-picker-failed")).toHaveTextContent("Your card has expired.");
  });

  describe("while your server works it out", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const pause = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it("keeps the last figures, faded, and reads out only the new ones", () => {
      const { rerender } = render(withChange({ dueNow: "10.00" }, { value: "studio" }));
      rerender(withChange({ loading: true }, { value: "studio", period: "year" }));
      expect(figures()).toEqual(["Due now€10.00"]);
      expect(slot("plan-picker-figures")).toHaveClass("opacity-60");
      expect(slot("plan-picker-change")).toHaveAttribute("aria-busy", "true");
      pause(2000);
      const heard = () => screen.getAllByRole("status").map((each) => each.textContent);
      expect(heard().join()).not.toContain("Due now");
      rerender(withChange({ dueNow: "99.50" }, { value: "studio", period: "year" }));
      expect(figures()).toEqual(["Due now€99.50"]);
      pause(600);
      expect(heard()).toContain(
        "Studio, billed yearly. Due now: €99.50. What you lose: History 1 year, A space for each client",
      );
    });

    it("reads out your own message when it couldn't be worked out", () => {
      const { rerender } = render(withChange({ dueNow: "10.00" }, { value: "studio" }));
      rerender(withChange({ error: "Your card has expired." }, { value: "studio" }));
      pause(600);
      const heard = screen.getAllByRole("status").map((each) => each.textContent);
      expect(heard).toContain("Your card has expired.");
    });

    it("holds the place of the first ones", () => {
      render(withChange({ loading: true }, { value: "studio" }));
      expect(figures()).toEqual(["Due nowWorking out what it costs"]);
    });
  });
});

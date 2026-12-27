// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PricingCards, type PricingCardsProps } from "./pricing-cards";
import * as data from "./pricing-cards-data";

afterEach(cleanup);

testSectionContract(PricingCards, { optional: { description: null, note: null }, data });

const [, house] = data.plans;
if (!house) throw new Error("The data has a plan in the middle");
const holding = (many: number): PricingCardsProps["plans"] => [
  { ...house, features: Array.from({ length: many }, (_, at) => ({ text: `Point ${at + 1}` })) },
];

/** One plan, by the month only. */
function OnePlan(props: PricingCardsProps) {
  return <PricingCards plans={holding(8)} {...props} />;
}
testSectionContract(OnePlan);

it("folds a list on a phone only if that saves more than the button takes", async () => {
  const { rerender } = render(<PricingCards plans={holding(6)} />);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<PricingCards plans={holding(7)} />);
  await userEvent.click(screen.getByRole("button", { name: "Show 2 more" }));
  expect(screen.queryByRole("button")).toBeNull();
  expect(document.activeElement?.textContent).toBe("Point 6");
});

it("says which plan is recommended in its heading, in words of your own", () => {
  render(<PricingCards labels={{ recommended: "Beliebt", includes: (plan) => `Mit ${plan}` }} />);
  expect(screen.getByRole("heading", { name: "House, Beliebt" })).toBeTruthy();
  expect(screen.getByText("Mit Room")).toBeTruthy();
  expect(screen.queryByText(/Recommended|Everything in/)).toBeNull();
});

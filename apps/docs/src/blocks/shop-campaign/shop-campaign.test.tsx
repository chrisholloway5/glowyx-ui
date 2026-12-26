// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ShopCampaign } from "./shop-campaign";
import * as data from "./shop-campaign-data";

afterEach(cleanup);

const [season, sale] = data.campaigns as [data.Campaign, data.Campaign];

testSectionContract(ShopCampaign, {
  looks: [{ look: "over" }, { look: "pair" }],
  data,
  later: [
    // The second one stands beside the first in a pair, below a title.
    ...textsIn([sale, data.text]),
    data.timeZone,
    // A card shows the name and the price of a product, and its own page the rest.
    ...textsIn(data.campaigns.map(({ products }) => products)),
    data.labels.now("€20.00"),
    data.labels.was("€25.00"),
  ],
});

it("runs from its first day to the end of its last one, by the clock of the shop", () => {
  const runs = (now: string) => {
    cleanup();
    return !!render(
      <ShopCampaign campaigns={[sale]} now={now} timeZone="Europe/Vienna" />,
    ).container.querySelector("section");
  };
  // Vienna is an hour ahead of UTC in January.
  expect(runs("2026-01-06T22:59:00Z")).toBe(false);
  expect(runs("2026-01-06T23:00:00Z")).toBe(true);
  expect(runs("2026-01-31T22:59:00Z")).toBe(true);
  expect(runs("2026-01-31T23:00:00Z")).toBe(false);
});

it.each(["beside", "over", "pair"] as const)(
  "draws the one for all year when none runs, and nothing without it, as %s",
  (look) => {
    const late = { look, now: "2027-06-01T12:00:00Z" };
    expect(render(<ShopCampaign {...late} />).container.innerHTML).toBe("");
    render(
      <ShopCampaign
        {...late}
        fallback={{ ...season, title: "All year round", until: undefined }}
      />,
    );
    expect(screen.getByRole("region", { name: "All year round" })).toBeTruthy();
    expect(screen.queryByText(/^Until/)).toBeNull();
  },
);

it.each(["beside", "over", "pair"] as const)("says its terms and its last day, as %s", (look) => {
  render(<ShopCampaign look={look} campaigns={[sale, season]} />);
  expect(screen.getByText(/lowest of the 30 days before/)).toBeTruthy();
  expect(screen.getByText("Until 31 January 2026")).toBeTruthy();
});

it("says of its goods which are sold out, instead of a price nobody can pay", () => {
  const [coat, bag] = sale.products ?? [];
  if (!coat || !bag) throw new Error("No goods in the sale");
  const gone = { ...bag, variants: bag.variants.map((one) => ({ ...one, stock: 0 })) };
  render(<ShopCampaign campaigns={[{ ...sale, products: [coat, gone] }]} />);
  const [first, second] = screen.getAllByRole("listitem");
  expect(first?.textContent).toContain("€");
  expect(second?.textContent).toContain("Sold out");
  expect(second?.textContent).not.toContain("€");
});

it("takes two campaigns that lead to the same page", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  render(<ShopCampaign look="pair" campaigns={[season, { ...sale, action: season.action }]} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});

it("sets a pair side by side, and one that is left over as large as any other", () => {
  render(<ShopCampaign look="pair" />);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByRole("region", { name: data.text.title })).toBeTruthy();
  cleanup();
  render(<ShopCampaign look="pair" now="2026-02-10T12:00:00Z" />);
  expect(screen.getByRole("region", { name: String(season.title) })).toBeTruthy();
  expect(screen.queryByText(data.text.title)).toBeNull();
});

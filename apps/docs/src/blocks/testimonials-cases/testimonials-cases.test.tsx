// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TestimonialsCases } from "./testimonials-cases";
import * as data from "./testimonials-cases-data";

afterEach(cleanup);

const filters = [
  { label: "All", href: "/stories", current: true },
  { label: "Schools", href: "/stories?trade=schools" },
];

testSectionContract(TestimonialsCases, {
  looks: [{ filters }, { tone: "inverse" }],
  optional: { description: null, more: null },
  data,
});

it("has one link for each story, with the title as its name", () => {
  render(<TestimonialsCases more={null} />);
  const cards = screen.getAllByRole("article");
  const names = cards.map((card) =>
    within(card)
      .getAllByRole("link")
      .map((one) => one.textContent),
  );
  expect(names).toEqual(data.stories.map(({ title }) => [title]));
});

it("closes up where there is no result, no picture and no logo", () => {
  const stories = [
    {
      href: "/a",
      title: "Planned 40 launches with one list",
      customer: "Osterfen",
      about: "Studio",
    },
  ];
  render(<TestimonialsCases stories={stories} />);
  const card = screen.getByRole("article");
  expect(card.textContent).toBe("Customer: OsterfenStudioPlanned 40 launches with one list");
  expect(within(card).queryByText("Sample")).toBeNull();
  expect(card.querySelectorAll("div:empty, p:empty")).toHaveLength(0);
});

it("marks the trade that is chosen", () => {
  render(<TestimonialsCases filters={filters} />);
  const nav = screen.getByRole("navigation", { name: "Show stories about" });
  expect(within(nav).getByRole("link", { current: true }).textContent).toBe("All");
});

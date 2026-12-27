// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BentoLocal } from "./bento-local";
import * as facts from "./bento-local-data";
import { pictures } from "./bento-local-pictures";

afterEach(cleanup);

const data = { ...facts, pictures };

const { labels, offers, place, plan } = data;
const { hours: _, ...withoutHours } = place;
const { phone: __, ...withoutPhone } = place;

testSectionContract(BentoLocal, {
  looks: [
    { place: withoutHours },
    { place: withoutPhone },
    { plan: null },
    { pictures: [] },
    { at: "2027-03-21T10:00:00Z" },
  ],
  optional: { description: null, offers: null, access: null, pictures: [], plan: null },
  data,
  // What there is on other days, and what the hours say at other times.
  later: [
    ...[plan?.blocks, plan?.green, plan?.water, plan?.bridges].map(String),
    ...["Europe/London", "Good Friday", place.url, place.name, place.address?.postcode ?? ""],
    ...Object.values(offers ?? {}).flatMap((offer) =>
      offer ? [offer.title, offer.text ?? ""] : [],
    ),
    labels.onDay("Tuesday"),
    labels.today,
    labels.everyDay,
    labels.anyOffer,
    labels.hours,
    labels.closed,
    labels.closedDay,
    labels.localTime,
    labels.to,
  ],
});

const tiles = () => document.querySelectorAll("[data-slot=bento-tile]");

it("names the number and the street in its two links", () => {
  render(<BentoLocal />);
  const ring = screen.getByRole("link", { name: "Ring +44 1632 960 144" });
  expect(ring.getAttribute("href")).toBe("tel:+441632960144");
  const way = screen.getByRole("link", { name: "Directions to 4 Mill Lane" });
  expect(way.getAttribute("href")).toContain("Mill%20Lane");
  expect(screen.getAllByRole("link")).toHaveLength(2);
});

it("rings the number and not its extension, which is dialled after it", () => {
  render(<BentoLocal place={{ ...place, phone: "+44 1632 960 144 x 12" }} />);
  const ring = screen.getByRole("link", { name: /^Ring / });
  expect(ring.getAttribute("href")).toBe("tel:+441632960144;ext=12");
});

it("has today's dish by the clock of the place, and on a day without one the next", () => {
  const { rerender } = render(<BentoLocal />);
  expect(screen.getByText("Split pea soup")).toBeTruthy();
  expect(screen.getByText("Today")).toBeTruthy();
  expect(screen.getByText("£5.80")).toBeTruthy();
  // A quarter past midnight in Paris, and in London nobody has opened on this Thursday.
  rerender(<BentoLocal at="2027-03-17T23:15:00Z" />);
  expect(screen.getByText("On Thursday")).toBeTruthy();
  rerender(<BentoLocal at="2027-03-21T10:00:00Z" />);
  expect(screen.getByText("On Tuesday")).toBeTruthy();
  expect(screen.getByText("Leek and mustard soup")).toBeTruthy();
});

it("goes on to the next open day once the kitchen has closed, and looks past a week", () => {
  // It is open until half past nine on a Thursday.
  const { rerender } = render(<BentoLocal at="2027-03-18T21:29:00Z" />);
  expect(screen.getByText("Split pea soup")).toBeTruthy();
  rerender(<BentoLocal at="2027-03-18T21:30:00Z" />);
  expect(screen.getByText("On Friday")).toBeTruthy();
  expect(screen.getByText("Tomato and barley soup")).toBeTruthy();
  // Fish on Fridays only, and this one is Good Friday.
  rerender(<BentoLocal at="2027-03-26T10:00:00Z" offers={{ 5: { title: "Fish" } }} />);
  expect(screen.getByText("On Friday 2 April")).toBeTruthy();
  expect(screen.getByText("Fish")).toBeTruthy();
});

it("offers nothing where nothing will be, and has no cell for offers without one", () => {
  const { rerender } = render(<BentoLocal offers={{ 0: { title: "Roast" } }} />);
  // It never opens on a Sunday.
  expect(screen.queryByText("Roast")).toBeNull();
  expect(screen.queryByText(labels.everyDay)).toBeNull();
  rerender(<BentoLocal offers={{}} />);
  expect(tiles()).toHaveLength(6);
});

it("has no cell for a fact that is missing", () => {
  const { rerender } = render(<BentoLocal />);
  expect(tiles()).toHaveLength(7);
  rerender(<BentoLocal place={withoutPhone} access={null} />);
  expect(tiles()).toHaveLength(5);
  rerender(<BentoLocal place={withoutHours} offers={null} />);
  expect(screen.queryByRole("table")).toBeNull();
  expect(tiles()).toHaveLength(5);
});

it("says on a holiday that it is closed, and which one it is", () => {
  render(<BentoLocal at="2027-03-26T10:00:00Z" />);
  expect(screen.getByText(/^Closed, opens tomorrow at 09:00/)).toBeTruthy();
  expect(screen.getByText("Good Friday")).toBeTruthy();
  // Nobody cooks then, so the soup of the next open day stands there.
  expect(screen.getByText("On Saturday")).toBeTruthy();
  expect(screen.getByText("Whatever the market had")).toBeTruthy();
});

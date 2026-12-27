// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterContact } from "./site-footer-contact";
import * as data from "./site-footer-contact-data";

afterEach(cleanup);

const { labels, place, plan } = data;
const { hours: _, ...withoutHours } = place;
const { phone: __, email: ___, ...withoutPhone } = place;
const other = {
  ...withoutHours,
  name: "Wexcombe Lamps",
  url: "https://lamps.wexcombe-electrics.example/",
  phone: "+44 1632 960 119",
  address: { ...place.address, lines: ["2 Old Quay"], city: "Brindlemoor", country: "GB" },
};

testSectionContract(SiteFooterContact, {
  landmark: "contentinfo",
  level: 2,
  looks: [{ others: [other] }, { plan: null }, { place: withoutHours }, { place: withoutPhone }],
  optional: { brand: null, plan: null, legal: [], rights: null, replies: null, where: "" },
  data,
  later: [
    ...[plan?.blocks, plan?.green, plan?.water, plan?.bridges].map(String),
    "Europe/London",
    place.url,
    "ZZ9 3QF",
    "Good Friday",
  ],
});

it("puts days alike in one row, with the lunch break", () => {
  render(<SiteFooterContact />);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows[0]?.textContent).toMatch(/Monday to Thursday.*08:00.*12:30.*13:30.*18:00/);
  expect(rows[1]?.textContent).toContain("Friday");
  expect(rows[2]?.textContent).toMatch(/Saturday and Sunday.*Closed/);
});

it("marks today where the shop is, and names a holiday that is near", () => {
  // Half past midnight on Friday in London, and still Thursday in New York.
  const { rerender } = render(<SiteFooterContact at="2027-03-19T00:30:00Z" />);
  const today = () => document.querySelector("[aria-current=date]")?.textContent;
  expect(today()).toBe("Friday");
  rerender(<SiteFooterContact at="2027-03-23T10:00:00Z" />);
  expect(today()).toBe("Monday to Thursday");
  expect(screen.getByText("Good Friday")).toBeTruthy();
});

it("rings the number and not its extension, and has no empty list without an address", () => {
  const { address: _, ...nowhere } = place;
  render(<SiteFooterContact place={{ ...nowhere, phone: "+44 1632 960 118 ext. 3" }} where="" />);
  const [ring] = screen.getAllByRole("link", { name: /^Ring / });
  expect(ring?.getAttribute("href")).toBe("tel:+441632960118;ext=3");
  expect(screen.getByRole("figure", { name: labels.map(place.name) })).toBeTruthy();
  expect(document.querySelector("dl:empty")).toBeNull();
});

it("says where it is without an address too", () => {
  const { address: _, ...nowhere } = place;
  render(<SiteFooterContact place={nowhere} />);
  expect(screen.getByText(data.text.where)).toBeTruthy();
  expect(document.querySelector("dl:empty")).toBeNull();
});

it("rings and shows the way under names that say the number and the street", () => {
  render(<SiteFooterContact />);
  // The button of a phone, and the number in the list. The styles show one of the two ways at a time.
  const rings = screen.getAllByRole("link", { name: "Ring +44 1632 960 118" });
  expect(rings.map((ring) => ring.getAttribute("href"))).toEqual([
    "tel:+441632960118",
    "tel:+441632960118",
  ]);
  for (const way of screen.getAllByRole("link", { name: "Way there, to 11 Mill Lane" })) {
    expect(way.getAttribute("href")).toContain("Mill%20Lane");
  }
});

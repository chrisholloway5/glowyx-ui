// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesServices } from "./features-services";
import * as data from "./features-services-data";

afterEach(cleanup);

const addresses = data.services.map(({ id }) => id);

testSectionContract(FeaturesServices, {
  looks: [
    { services: data.services.map(({ href: _, ...service }) => service) },
    { services: data.services.map(({ price: _, ...service }) => service) },
    { services: [{ id: "one", name: "One thing" }] },
  ],
  optional: { description: null, contact: null, other: null },
  data,
  addresses: [...addresses, "one"],
});

/** What a screen reader adds to the link of that name. */
const describes = (name: string) => {
  const link = screen.getByRole("link", { name });
  return document.getElementById(link.getAttribute("aria-describedby") ?? "")?.textContent;
};

it("names each link by its service, and describes it by the price", () => {
  render(<FeaturesServices />);
  for (const [name, description] of [
    ["Whole gardens", "From €14,800"],
    ["A second opinion", "€240"],
    ["Squares, quays and schoolyards", "By tender"],
  ] as const) {
    expect(describes(name)).toBe(description);
  }
});

it("gives each service a place in the address", () => {
  const { container } = render(<FeaturesServices />);
  for (const { id, name } of data.services) {
    const row = container.querySelector<HTMLElement>(`#${id}`);
    expect(row?.tagName).toBe("LI");
    expect(within(row as HTMLElement).getByRole("heading", { level: 3, name })).toBeDefined();
  }
});

it("has no arrow and no link in a row that leads nowhere", () => {
  const { container } = render(
    <FeaturesServices services={[{ id: "talk", name: "A talk", price: "Free" }]} other={null} />,
  );
  const row = container.querySelector("#talk") as HTMLElement;
  expect(within(row).queryByRole("link")).toBeNull();
  expect(row.querySelector("svg")).toBeNull();
  expect(row.textContent).toBe("A talkFree");
});

it("writes sums in the currency and the language it is given", () => {
  render(
    <FeaturesServices
      currency="CHF"
      locale="de-CH"
      labels={{ from: (price) => `ab ${price}` }}
      services={[{ id: "a", name: "Garten", price: { amount: 1250.5, from: true }, href: "/a" }]}
    />,
  );
  expect(describes("Garten")).toMatch(/^ab CHF\s1.250\.50$/);
});

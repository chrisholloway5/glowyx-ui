// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { DeliveryReturns } from "./delivery-returns";
import * as data from "./delivery-returns-data";

afterEach(cleanup);

const [first, ...others] = data.places;
if (!first) throw new Error("The samples have changed.");

testSectionContract(DeliveryReturns, {
  looks: [{ look: "all" }],
  optional: {
    ...{ description: null, deliveryNote: null, steps: [], exceptions: [], start: null },
    contact: null,
  },
  data,
  // The other countries come once they are chosen.
  later: textsIn(others),
});

const prices = () => document.querySelector("dl")?.textContent;

it("shows the first country, and another one once it is chosen", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<DeliveryReturns onPlaceChange={change} />);
  expect(prices()).toContain("€5.90");
  expect(prices()).toContain("Free from €60");
  expect(prices()).toContain("1 to 3 working days");
  // What costs nothing is a word and no price.
  expect(prices()).not.toContain("€0");
  await user.click(screen.getByRole("combobox", { name: data.labels.place }));
  await user.click(await screen.findByRole("option", { name: "Switzerland" }));
  expect(prices()).toContain("€14.90");
  expect(screen.getByText(/Swiss tax and duty/)).toBeTruthy();
  expect(change).toHaveBeenCalledExactlyOnceWith("CH");
});

it("has the prices of a country in its own money", () => {
  const abroad = { ...first, id: "SE", label: "Sweden", currency: "SEK" };
  render(<DeliveryReturns places={[first, abroad]} look="all" locale="en-IE" />);
  const [here, there] = document.querySelectorAll("dl");
  expect(here?.textContent).toContain("€5.90");
  expect(there?.textContent).toContain("SEK");
  expect(there?.textContent).not.toContain("€");
});

it("has every country in the page of somebody without scripts", () => {
  const html = renderToString(<DeliveryReturns />);
  const inside = /<noscript>(.*)<\/noscript>/s.exec(html)?.[1] ?? "";
  for (const { label } of data.places) expect(inside).toContain(label);
});

it("begins with the country it is told, and with the first where that isn't known", () => {
  render(<DeliveryReturns defaultPlace="DE" />);
  expect(prices()).toContain("€7.90");
  cleanup();
  render(<DeliveryReturns defaultPlace="XX" />);
  expect(prices()).toContain("€5.90");
});

it("offers no choice where there is one country", () => {
  render(<DeliveryReturns places={[first]} />);
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.getByRole("heading", { level: 4, name: "Austria" })).toBeTruthy();
});

it("shows every country with the look that has all of them", () => {
  render(<DeliveryReturns look="all" />);
  for (const { label } of data.places) {
    expect(screen.getByRole("heading", { level: 4, name: label })).toBeTruthy();
  }
});

it("says one day as one, and numbers in the language of the shop", () => {
  render(<DeliveryReturns returnDays={1000} locale="de-AT" />);
  expect(prices()).toContain("1 working day");
  expect(document.body.textContent).toMatch(/1.000 days/);
});

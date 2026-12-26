// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { formatMoney } from "glowyx-ui";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FoodMenu } from "./food-menu";
import * as data from "./food-menu-data";
import { isServed, type MenuLine, obstacleOf, sumsOf } from "./food-menu-order";

afterEach(cleanup);

const { labels, courses, delivery } = data;
const euro = (amount: string) => formatMoney(amount, { currency: "EUR", locale: "en-GB" });
const line = (dish: string, quantity = 1, choices: MenuLine["choices"] = {}): MenuLine => ({
  dish,
  quantity,
  choices,
});

testSectionContract(FoodMenu, {
  looks: [
    { at: "2026-10-09T18:00:00+01:00" },
    { at: "2026-10-09T23:00:00+01:00" },
    { lines: [line("lentil-soup", 2), line("sea-bream"), line("prawns")] },
  ],
  optional: { description: null, last: null, delivery: null, phone: null },
  // The name of a time zone looks like a text, and is none.
  data: { ...data, hours: undefined },
  addresses: courses.map(({ id }) => id),
  // What only a choice, a filter, a search or a fault brings to light.
  later: [
    data.collection?.time ?? "",
    ...data.allergens.map(({ label }) => label),
    ...data.diets.map(({ label }) => label),
    ...courses.flatMap(({ dishes }) =>
      dishes.flatMap(({ groups = [] }) =>
        groups.flatMap(({ name, options }) => [name, ...options.map((option) => option.name)]),
      ),
    ),
    ...Object.values(labels).filter((label) => typeof label === "string"),
  ],
});

const plus = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Add (one more )?${name}`) }));
const order = () => screen.getByRole("complementary", { name: labels.order });

it("adds up exactly, and knows what is missing until it is delivered", () => {
  const sums = (...lines: MenuLine[]) => sumsOf(courses, lines, delivery, "EUR");
  expect(sums(line("lemonade", 3))).toMatchObject({ dishes: "10.80", short: "4.20", count: 3 });
  expect(sums(line("flat-bread", 3, { size: { large: 1 } }))).toMatchObject({
    dishes: "40.50",
    fee: "0.00",
    total: "40.50",
    short: null,
    untilFree: null,
  });
  expect(sums(line("sea-bream"))).toMatchObject({ total: "19.70", isAbout: true });
  expect(sumsOf(courses, [line("water")], null, "EUR")).toMatchObject({ fee: "0.00", short: null });
  expect(sums()).toMatchObject({ total: "0.00", short: null });
});

it("knows what can't come along, and why", () => {
  const noon = { time: "12:40", way: "delivery" } as const;
  expect(obstacleOf(courses, line("plate"), noon)).toBeUndefined();
  expect(obstacleOf(courses, line("plate"), { ...noon, time: "14:30" })).toBe("notNow");
  expect(obstacleOf(courses, line("sorbet"), noon)).toBe("soldOut");
  expect(obstacleOf(courses, line("prawns"), noon)).toBe("collectOnly");
  expect(obstacleOf(courses, line("prawns"), { ...noon, way: "collection" })).toBeUndefined();
  expect(obstacleOf(courses, line("fondue"), noon)).toBe("gone");
  expect(obstacleOf(courses, line("flat-bread", 1, { sauce: { truffle: 1 } }), noon)).toBe("gone");
  const night = { id: "n", name: "Night", dishes: [], served: { start: "22:00", end: "02:00" } };
  expect(["21:59", "22:00", "01:59", "02:00"].map((time) => isServed(night, time))).toEqual([
    false,
    true,
    true,
    false,
  ]);
});

it("puts a dish into the order, and one more of it into the same line", () => {
  render(<FoodMenu />);
  plus("Lentil soup");
  plus("Lentil soup");
  expect(within(order()).getAllByRole("listitem")).toHaveLength(1);
  expect(within(order()).getByText(euro("15.90"))).toBeTruthy();
  fireEvent.click(within(order()).getByRole("button", { name: labels.fewer("Lentil soup") }));
  fireEvent.click(within(order()).getByRole("button", { name: labels.remove("Lentil soup") }));
  fireEvent.click(within(order()).getByRole("button", { name: labels.putBack }));
  expect(within(order()).getByText(euro("9.40"))).toBeTruthy();
});

it("asks for size and sauce, and doesn't add before both are chosen", async () => {
  render(<FoodMenu />);
  fireEvent.click(screen.getByRole("button", { name: /^Choose for Flat bread with herbs/ }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("radio", { name: /^For two/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: /^Add, / }));
  expect((await within(dialog).findAllByText(labels.missing)).length).toBeGreaterThan(0);
  fireEvent.click(within(dialog).getByRole("radio", { name: /^Roasted pepper/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: labels.addSum(euro("13.50")) }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(within(order()).getByText("For two, Roasted pepper")).toBeTruthy();
});

it("leaves out what has nuts and what nobody has said, and names both", async () => {
  render(<FoodMenu lines={[line("flat-bread", 1, { sauce: { walnut: 1 } })]} />);
  fireEvent.click(screen.getByRole("button", { name: labels.filter }));
  const nuts = await screen.findByRole("group", { name: labels.leaveOut });
  fireEvent.click(within(nuts).getByText("Nuts"));
  expect(screen.queryByRole("heading", { name: "Carrots from the embers" })).toBeNull();
  expect(
    screen.getByText(
      /Carrots from the embers \(nuts\); Pickles of the week \(allergens not stated\)/,
    ),
  ).toBeTruthy();
  // A sauce with nuts was chosen before.
  expect(within(order()).getByText(labels.contains("nuts"))).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^Choose for Flat bread with herbs/ }));
  const walnut = await screen.findByRole("radio", { name: /^Walnut/ });
  expect(walnut.ariaDisabled ?? walnut.hasAttribute("data-disabled")).toBeTruthy();
});

it("puts in what the guest had last time, but for what isn't there today", () => {
  render(<FoodMenu />);
  expect(screen.getByText(/Lemon sorbet \(sold out today\)/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: labels.repeat }));
  fireEvent.click(screen.getByRole("button", { name: labels.repeated }));
  expect(within(order()).getAllByRole("listitem")).toHaveLength(2);
  expect(within(order()).getByText(euro("29.40"))).toBeTruthy();
});

it("hands over what can come along, and never says that it was ordered by itself", async () => {
  const onOrder = vi.fn(() => Promise.resolve<string | undefined>("We are full until 20:00."));
  const lines = [line("lentil-soup", 3), line("prawns")];
  const { rerender } = render(<FoodMenu lines={lines} onOrder={onOrder} />);
  expect(within(order()).getByText(/Only to collect\. It isn't in the sum/)).toBeTruthy();
  fireEvent.click(within(order()).getByRole("button", { name: labels.send }));
  expect(await within(order()).findByText("We are full until 20:00.")).toBeTruthy();
  expect(onOrder).toHaveBeenCalledWith({
    way: "delivery",
    lines: [lines[0]],
    total: "22.40",
    from: null,
  });
  rerender(<FoodMenu lines={lines} />);
  await act(async () => {
    fireEvent.click(within(order()).getByRole("button", { name: labels.send }));
  });
  expect(within(order()).getByText(labels.sample)).toBeTruthy();
});

it("says what is missing instead of going on", () => {
  const onOrder = vi.fn();
  render(<FoodMenu lines={[line("lemonade")]} onOrder={onOrder} />);
  fireEvent.click(within(order()).getByRole("button", { name: labels.send }));
  expect(within(order()).getAllByText(labels.short(euro("11.40")))).toHaveLength(2);
  expect(onOrder).not.toHaveBeenCalled();
});

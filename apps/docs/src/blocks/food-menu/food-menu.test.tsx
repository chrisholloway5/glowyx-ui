// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { formatMoney } from "glowyx-ui";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FoodMenu } from "./food-menu";
import * as data from "./food-menu-data";
import { isServed, type MenuLine, obstacleOf, sumsOf } from "./food-menu-order";

// It is fetched with the first press, which on a busy machine takes longer than a test waits.
beforeAll(() => import("./food-menu-windows"));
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

it("counts an extra as often as it was chosen", () => {
  const groups = [
    { id: "more", name: "More", options: [{ id: "egg", name: "Egg", price: "1.50" }] },
  ];
  const menu = [
    { id: "a", name: "A", dishes: [{ id: "rice", name: "Rice", price: "10.00", groups }] },
  ];
  const sums = sumsOf(menu, [line("rice", 2, { more: { egg: 3 } })], null, "EUR");
  expect(sums.total).toBe("29.00");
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
  // The dish has got sizes since, or the kitchen gives fewer of them.
  expect(obstacleOf(courses, line("flat-bread", 1, { size: { large: 1 } }), noon)).toBe("gone");
  const two = { size: { small: 1, large: 1 }, sauce: { pepper: 1 } };
  expect(obstacleOf(courses, line("flat-bread", 1, two), noon)).toBe("gone");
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

it("says so when the sizes can't be fetched, and tries again with the next press", async () => {
  vi.doMock("./food-menu-windows", () => {
    throw new Error("offline");
  });
  render(<FoodMenu />);
  const choose = screen.getByRole("button", { name: /^Choose for Flat bread with herbs/ });
  fireEvent.click(choose);
  // Beside the dish, and once more for who only hears the page.
  // It is said half a second later than it is shown.
  await waitFor(() => expect(screen.getAllByText(labels.lost)).toHaveLength(2), { timeout: 4000 });
  expect(screen.queryByRole("dialog")).toBeNull();
  vi.doUnmock("./food-menu-windows");
  fireEvent.click(choose);
  expect(await screen.findByRole("dialog", {}, { timeout: 4000 })).toBeTruthy();
  expect(choose.closest("li")?.textContent).not.toContain(labels.lost);
});

it("leaves out what has nuts and what nobody has said, and names both", async () => {
  const choices = { size: { small: 1 }, sauce: { walnut: 1 } };
  render(<FoodMenu lines={[line("flat-bread", 1, choices)]} />);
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

it("warns of all that is known of a line, and that something isn't", async () => {
  const sauces = [{ id: "house", name: "Of the house" }];
  const groups = [{ id: "sauce", name: "Sauce", options: sauces }];
  const facts = { price: "9.00", groups };
  const menu = [
    {
      id: "a",
      name: "A",
      dishes: [
        { ...facts, id: "cake", name: "Cake", contains: ["nuts"] },
        { ...facts, id: "rice", name: "Rice", contains: ["soya"], traces: ["nuts"] },
        { ...facts, id: "soup", name: "Soup", contains: [] },
      ],
    },
  ];
  const lines = ["cake", "rice", "soup"].map((dish) => line(dish, 1, { sauce: { house: 1 } }));
  const last = [line("cake"), ...lines.slice(0, 1)];
  render(<FoodMenu courses={menu} lines={[...lines, line("soup")]} last={last} />);
  const texts = () =>
    within(order())
      .getAllByRole("listitem")
      .map((item) => item.querySelector("[data-slot=inline-message]")?.textContent ?? "");
  expect(texts()).toEqual(["", "", "", ""]);
  fireEvent.click(screen.getByRole("button", { name: labels.filter }));
  const nuts = await screen.findByRole("group", { name: labels.leaveOut });
  fireEvent.click(within(nuts).getByText("Nuts"));
  expect(texts()).toEqual([
    "Contains nuts. Not stated for all of it",
    "Traces of nuts. Not stated for all of it",
    "Allergens not stated",
    "",
  ]);
  expect(
    screen.getByText(
      "1 × Cake (contains nuts), 1 × Cake (contains nuts, not stated for all of it)",
    ),
  ).toBeTruthy();
});

it("can leave out what is only in a sauce", async () => {
  const options = [{ id: "satay", name: "Satay", contains: ["peanuts"] }];
  const groups = [{ id: "sauce", name: "Sauce", options }];
  const dishes = [{ id: "rice", name: "Rice", price: "9.00", contains: [], groups }];
  render(<FoodMenu courses={[{ id: "a", name: "A", dishes }]} last={null} />);
  fireEvent.click(screen.getByRole("button", { name: labels.filter }));
  const without = await screen.findByRole("group", { name: labels.leaveOut });
  expect(within(without).getByText("Peanuts")).toBeTruthy();
});

it("parts what isn't stated from the traces that are", () => {
  const dishes = [{ id: "jar", name: "Jar", price: "4.00", traces: ["nuts"] }];
  render(<FoodMenu courses={[{ id: "a", name: "A", dishes }]} last={null} />);
  expect(screen.getByText("Allergens not stated. Traces of nuts")).toBeTruthy();
});

it("goes by the hour at which a closed kitchen opens again", async () => {
  const onOrder = vi.fn();
  const late = { id: "late", name: "Late", served: { start: "21:00", end: "23:30" } };
  const menu = [...courses, { ...late, dishes: [{ id: "toast", name: "Toast", price: "20.00" }] }];
  const lines = [line("plate", 2), line("toast")];
  render(
    <FoodMenu courses={menu} at="2026-10-09T23:00:00+01:00" lines={lines} onOrder={onOrder} />,
  );
  expect(within(order()).getByText(/^Only from 21:00 to 23:30/)).toBeTruthy();
  await act(async () => {
    fireEvent.click(within(order()).getByRole("button", { name: labels.send }));
  });
  expect(onOrder).toHaveBeenCalledWith(
    expect.objectContaining({
      lines: [lines[0]],
      from: expect.stringMatching(/^2026-10-10T10:30/),
    }),
  );
});

it("takes no order while nobody knows when the kitchen opens", () => {
  const onOrder = vi.fn();
  const hours = { timeZone: "Europe/Lisbon", week: {} };
  render(<FoodMenu hours={hours} lines={[line("lentil-soup", 3)]} onOrder={onOrder} />);
  fireEvent.click(within(order()).getByRole("button", { name: labels.send }));
  expect(within(order()).getByText(labels.closedLong)).toBeTruthy();
  expect(onOrder).not.toHaveBeenCalled();
});

it("doesn't call a dish ordered that ran out while its sizes were open", async () => {
  const { rerender } = render(<FoodMenu />);
  fireEvent.click(screen.getByRole("button", { name: /^Choose for Flat bread with herbs/ }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("radio", { name: /^For two/ }));
  fireEvent.click(within(dialog).getByRole("radio", { name: /^Roasted pepper/ }));
  const now = courses.map((course) => ({
    ...course,
    dishes: course.dishes.map((dish) =>
      dish.id === "flat-bread" ? { ...dish, soldOut: true } : dish,
    ),
  }));
  rerender(<FoodMenu courses={now} />);
  fireEvent.click(within(dialog).getByRole("button", { name: /^Add, / }));
  expect(
    await screen.findByText(`Flat bread with herbs (sold out today). ${labels.notOrdered}`),
  ).toBeTruthy();
  expect(screen.queryByText(/Flat bread with herbs is in your order/)).toBeNull();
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

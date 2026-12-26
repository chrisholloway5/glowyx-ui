// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { formatMoney } from "glowyx-ui";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FoodItem } from "./food-item";
import * as data from "./food-item-data";
import { FoodItemDialog } from "./food-item-dialog";
import type { FoodChoice } from "./food-item-form";
import { containsOf, sumOf } from "./food-item-sum";

afterEach(cleanup);

const { labels, dish } = data;
const euro = (amount: string) => formatMoney(amount, { currency: "EUR", locale: "en-GB" });

testSectionContract(FoodItem, {
  looks: [
    { dish: { id: "soup", name: "Lentil soup", description: "With cumin.", price: "6.50" } },
    { closed: "The kitchen is closed until 11:30." },
    { value: { dish: "flat-bread", choices: { size: { large: 1 } }, quantity: 2, note: "" } },
  ],
  optional: { menu: null, phone: null, noteLength: 0 },
  data,
  // What is said of a choice, of a fault, or when somebody changes a line.
  later: [
    ...data.allergens.map(({ label }) => label),
    labels.adding,
    labels.sample,
    labels.failed,
    labels.remove,
    labels.marks.unknown,
    labels.moreUnknown,
    labels.marks.avoided,
    labels.marks.unknownDiet,
    labels.close,
    labels.choices.included,
    labels.choices.none,
    labels.ring,
  ],
});

const choose = (name: RegExp) => fireEvent.click(screen.getByRole("radio", { name }));
const take = (name: RegExp) => fireEvent.click(screen.getByRole("checkbox", { name }));
const button = () => screen.getByRole("button", { name: /^(Add|Change), / });

it("adds up the dish, its extras and the number", () => {
  render(<FoodItem />);
  expect(button().textContent).toContain(euro("8.50"));
  choose(/^For two/);
  take(/^Egg/);
  expect(button().textContent).toContain(euro("15.00"));
  fireEvent.click(screen.getByRole("button", { name: labels.more }));
  expect(button().textContent).toContain(euro("30.00"));
});

it("gives away the dearest, and works in whole cents", () => {
  const free = { ...dish, groups: dish.groups?.map((group) => ({ ...group, free: 1 })) ?? [] };
  const choices = { extras: { egg: 1, olives: 1, aubergine: 1 } };
  expect(sumOf(dish, choices, 3, "EUR")).toBe("42.60");
  expect(sumOf(free, choices, 3, "EUR")).toBe("35.40");
  expect(sumOf({ ...dish, price: "0.10" }, {}, 3, "EUR")).toBe("0.30");
});

it("goes to the first open group instead of adding", async () => {
  const onAdd = vi.fn();
  render(<FoodItem onAdd={onAdd} />);
  choose(/^For one/);
  fireEvent.click(button());
  const sauce = screen.getByRole("radiogroup", { name: /^Sauce/ });
  await waitFor(() => expect(sauce.contains(document.activeElement)).toBe(true));
  expect(within(sauce).getByText("Choose 1 here")).toBeTruthy();
  expect(onAdd).not.toHaveBeenCalled();
});

it("hands over all of it, and says so", async () => {
  const onAdd = vi.fn();
  render(<FoodItem onAdd={onAdd} />);
  choose(/^For one/);
  choose(/^Yoghurt/);
  take(/^No onion/);
  fireEvent.change(screen.getByRole("textbox", { name: labels.note }), {
    target: { value: " Cut in four, please " },
  });
  fireEvent.click(button());
  expect(await screen.findByText(labels.added(1, dish.name))).toBeTruthy();
  expect(onAdd).toHaveBeenCalledWith({
    dish: "flat-bread",
    choices: { size: { small: 1 }, sauce: { yoghurt: 1 }, leaveOut: { onion: 1 } },
    quantity: 1,
    note: "Cut in four, please",
  });
});

it("keeps the choices when it can't be added, and says why", async () => {
  const value = {
    dish: "flat-bread",
    choices: { size: { large: 1 }, sauce: { green: 1 } },
    quantity: 2,
    note: "",
  };
  const answers = ["The green chilli has just run out.", new Error("No connection")];
  const onAdd = () => {
    const answer = answers.shift();
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
  };
  render(<FoodItem value={value} onAdd={onAdd} />);
  fireEvent.click(button());
  expect(await screen.findByText("The green chilli has just run out.")).toBeTruthy();
  // On a slow machine the button says for a moment longer that it is adding.
  fireEvent.click(await screen.findByRole("button", { name: /^Change, / }));
  expect(await screen.findByText(labels.failed)).toBeTruthy();
  const change = await screen.findByRole("button", { name: /^Change, / });
  expect(change.textContent).toContain(euro("27.00"));
});

it("explains the most instead of a dead extra", () => {
  render(<FoodItem />);
  for (const name of [/^Egg/, /^Olives/, /^Grilled aubergine/, /^Toasted seeds/]) take(name);
  expect(screen.getByRole("checkbox", { name: /^Toasted seeds/ }).ariaChecked).toBe("false");
  expect(screen.getAllByText("3 at most: take one away first").length).toBeGreaterThan(0);
});

it("never says that all is well where nobody has said what is in it", () => {
  const [sauce] = [
    { id: "sauce", name: "Sauce", options: [{ id: "house", name: "Of the house" }] },
  ];
  const plain = { ...dish, contains: [], groups: [sauce] };
  const house = { sauce: { house: 1 } };
  expect(containsOf(plain, {})).toEqual({ contains: [], isWhole: true });
  expect(containsOf(plain, house)).toEqual({ contains: [], isWhole: false });
  expect(containsOf({ ...plain, contains: undefined }, {})).toEqual({
    contains: [],
    isWhole: false,
  });
  render(<FoodItem dish={plain} value={{ dish: "x", choices: house, quantity: 1, note: "" }} />);
  expect(screen.queryByText(labels.marks.none(14))).toBeNull();
  cleanup();
  render(<FoodItem />);
  expect(screen.queryByText("Nuts")).toBeNull();
  choose(/^Walnut/);
  expect(screen.getByText("Nuts")).toBeTruthy();
});

it("goes on naming the nuts when nobody has said what is in an extra", () => {
  const extras = { id: "extras", name: "Extras", options: [{ id: "dip", name: "Dip of the day" }] };
  render(<FoodItem dish={{ ...dish, contains: ["nuts"], groups: [extras] }} />);
  expect(screen.getByText("Nuts")).toBeTruthy();
  expect(screen.queryByText(labels.moreUnknown)).toBeNull();
  take(/^Dip/);
  expect(screen.getByText("Nuts")).toBeTruthy();
  expect(screen.getByText(labels.moreUnknown)).toBeTruthy();
});

it("draws nothing for lists that are empty", () => {
  render(<FoodItem dish={{ ...dish, groups: [], leaveOut: [] }} noteLength={0} phone={null} />);
  expect(screen.queryByText("0")).toBeNull();
  cleanup();
  render(<FoodItem dish={{ ...dish, leaveOut: [] }} />);
  expect(document.body.textContent).not.toMatch(/0${labels.allergens}/);
});

it("leaves the next dish open when the answer to the last one comes late", async () => {
  let answer = (_: undefined) => {};
  const onAdd = () => new Promise<undefined>((resolve) => (answer = resolve));
  const onClose = vi.fn();
  const soup = { id: "soup", name: "Lentil soup", description: "With cumin.", price: "6.50" };
  const { rerender } = render(<FoodItemDialog dish={soup} onAdd={onAdd} onClose={onClose} />);
  const first = await screen.findByRole("dialog", { name: "Lentil soup" });
  fireEvent.click(within(first).getByRole("button", { name: /^Add, / }));
  rerender(<FoodItemDialog dish={dish} onAdd={onAdd} onClose={onClose} />);
  await screen.findByRole("dialog", { name: dish.name });
  await act(async () => answer(undefined));
  expect(onClose).not.toHaveBeenCalled();
});

it("sends a dish once, also when it is changed on the way", async () => {
  const onAdd = vi.fn(() => new Promise<undefined>(() => {}));
  const soup = { id: "soup", name: "Lentil soup", description: "With cumin.", price: "6.50" };
  render(<FoodItem dish={soup} onAdd={onAdd} />);
  const add = button();
  fireEvent.click(add);
  await waitFor(() => expect(onAdd).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole("button", { name: labels.more }));
  fireEvent.click(add);
  await act(async () => {});
  expect(onAdd).toHaveBeenCalledTimes(1);
});

it("changes a line in the window over the menu, and closes", async () => {
  const lines: FoodChoice[] = [];
  const onClose = vi.fn();
  const value = {
    dish: "flat-bread",
    choices: { size: { large: 1 }, sauce: { green: 1 } },
    quantity: 1,
    note: "Hot, please",
  };
  render(
    <FoodItemDialog
      dish={dish}
      value={value}
      onAdd={(line) => void lines.push(line)}
      onClose={onClose}
    />,
  );
  const dialog = await screen.findByRole("dialog", { name: dish.name });
  expect(within(dialog).getByRole("textbox", { name: labels.note })).toHaveProperty(
    "value",
    "Hot, please",
  );
  await act(async () => {
    fireEvent.click(within(dialog).getByRole("button", { name: labels.save(euro("13.50")) }));
  });
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(lines).toEqual([value]);
});

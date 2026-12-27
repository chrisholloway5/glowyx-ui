import { describe, expect, it } from "vitest";
import {
  arrangeLines,
  type CartItem,
  cartSum,
  controlNames,
  isSameItem,
  keepLine,
  lineTotal,
  nothingKept,
  releaseLine,
  withQuantity,
} from "./cart-lines.js";

const item = (id: string, more: Partial<CartItem> = {}): CartItem => ({
  id,
  name: id,
  quantity: 1,
  price: "10.00",
  ...more,
});
const [shirt, mug, bowl, lamp] = ["shirt", "mug", "bowl", "lamp"].map((id) => item(id)) as [
  CartItem,
  CartItem,
  CartItem,
  CartItem,
];
const ids = (lines: ReturnType<typeof arrangeLines>) =>
  lines.map((line) => (line.isIn ? line.item.id : `(${line.item.id})`)).join(" ");

describe("arrangeLines", () => {
  const all = [shirt, mug, bowl];
  const shown = arrangeLines(all, nothingKept);

  it("shows what is in the cart, and nothing of which there is none", () => {
    expect(ids(shown)).toBe("shirt mug bowl");
    expect(ids(arrangeLines([shirt, { ...mug, quantity: 0 }], nothingKept))).toBe("shirt");
    expect(ids(arrangeLines([{ ...mug, quantity: Number.NaN }], nothingKept))).toBe("");
  });

  it("leaves what was taken out here in its place, also the first and the last", () => {
    expect(ids(arrangeLines([shirt, bowl], keepLine(nothingKept, shown, mug)))).toBe(
      "shirt (mug) bowl",
    );
    expect(ids(arrangeLines([mug, bowl], keepLine(nothingKept, shown, shirt)))).toBe(
      "(shirt) mug bowl",
    );
    expect(ids(arrangeLines([shirt, mug], keepLine(nothingKept, shown, bowl)))).toBe(
      "shirt mug (bowl)",
    );
  });

  it("keeps the order of several, whichever went first", () => {
    const one = keepLine(nothingKept, shown, bowl);
    const two = keepLine(one, arrangeLines([shirt, mug], one), mug);
    expect(ids(arrangeLines([shirt], two))).toBe("shirt (mug) (bowl)");
    const three = keepLine(two, arrangeLines([shirt], two), shirt);
    expect(ids(arrangeLines([], three))).toBe("(shirt) (mug) (bowl)");
  });

  it("brings one back to its place, wherever the shop has put it", () => {
    const kept = keepLine(nothingKept, shown, shirt);
    expect(ids(arrangeLines([mug, bowl, shirt], kept))).toBe("shirt mug bowl");
    expect(ids(arrangeLines([mug, bowl, shirt], releaseLine(kept, "shirt")))).toBe(
      "shirt mug bowl",
    );
  });

  it("follows the shop for all others", () => {
    const kept = keepLine(nothingKept, shown, mug);
    expect(ids(arrangeLines([lamp, bowl, shirt], kept))).toBe("lamp bowl shirt (mug)");
  });

  it("lets go of what was brought back here and goes elsewhere", () => {
    const kept = releaseLine(keepLine(nothingKept, shown, mug), "mug");
    expect(ids(arrangeLines([shirt, bowl], kept))).toBe("shirt bowl");
    expect(releaseLine(kept, "mug")).toBe(kept);
    expect(releaseLine(kept, "lamp")).toBe(kept);
  });
});

describe("lineTotal", () => {
  it("is the price times the quantity, to the cent", () => {
    expect(lineTotal(item("a", { price: 0.1, quantity: 3 }), 3, "EUR")).toBe("0.30");
    expect(lineTotal(item("a", { price: "19.90", quantity: 0.335 }), 0.335, "EUR")).toBe("6.67");
    expect(lineTotal(item("a", { price: "500", quantity: 2 }), 2, "JPY")).toBe("1000");
  });

  it("is what the shop says, for the quantity that the shop knows", () => {
    const three = item("a", { quantity: 3, total: "20.00" });
    expect(lineTotal(three, 3, "EUR")).toBe("20.00");
    expect(lineTotal(three, 4, "EUR")).toBe("40.00");
  });

  it("is nothing where the price isn't an amount", () => {
    expect(lineTotal(item("a", { price: "" }), 1, "EUR")).toBeNull();
    expect(lineTotal(item("a", { price: Number.NaN }), 1, "EUR")).toBeNull();
    expect(lineTotal(item("a", { price: null as never }), 1, "EUR")).toBeNull();
  });
});

it("takes the shop's sum from a line with another quantity", () => {
  const three = { id: "mug", name: "Mug", quantity: 3, price: "10.00", total: "20.00" };
  expect(withQuantity(three, 3)).toBe(three);
  expect(lineTotal(withQuantity(three, 1), 1, "EUR")).toBe("10.00");
});

describe("cartSum", () => {
  const lines = (...items: CartItem[]) => arrangeLines(items, nothingKept);
  const none = new Map();

  it("counts pieces and adds up without a rounding error", () => {
    const sum = cartSum(lines(item("a", { price: 0.1 }), item("b", { price: 0.2 })), none, "EUR");
    expect(sum).toEqual({ count: 2, goods: "0.30", total: "0.30" });
    expect(cartSum(lines(item("a", { quantity: 7 }), item("b")), none, "EUR").count).toBe(8);
    expect(cartSum([], none, "EUR")).toEqual({ count: 0, goods: "0.00", total: "0.00" });
  });

  it("counts what is weighed as one thing, and part of a thing as a whole one", () => {
    expect(cartSum(lines(item("a", { quantity: 0.5, unit: "kilogram" })), none, "EUR").count).toBe(
      1,
    );
    expect(cartSum(lines(item("a", { quantity: 2.5, unit: "kilogram" })), none, "EUR").count).toBe(
      1,
    );
    expect(cartSum(lines(item("a", { quantity: 1.5 })), none, "EUR").count).toBe(2);
  });

  it("goes by what shows before it is saved", () => {
    const drafts = new Map([
      ["shirt", { quantity: 3, pending: true }],
      ["mug", { quantity: 0, pending: true }],
    ]);
    expect(cartSum(lines(shirt, mug, bowl), drafts, "EUR")).toEqual({
      count: 4,
      goods: "40.00",
      total: "40.00",
    });
  });

  it("leaves out what was taken out, until it is on its way back", () => {
    const kept = keepLine(nothingKept, lines(shirt, mug), mug);
    const without = arrangeLines([shirt], kept);
    expect(cartSum(without, none, "EUR").goods).toBe("10.00");
    const back = new Map([["mug", { quantity: 2, pending: true }]]);
    expect(cartSum(without, back, "EUR")).toMatchObject({ count: 3, goods: "30.00" });
  });

  it("leaves out what can't be bought any more", () => {
    expect(cartSum(lines(shirt, item("b", { unavailable: true })), none, "EUR")).toEqual({
      count: 1,
      goods: "10.00",
      total: "10.00",
    });
  });

  it("moves the shop's own total by what has changed since", () => {
    const three = lines(shirt, mug, bowl);
    expect(cartSum(three, none, "EUR", "27.00")).toMatchObject({ goods: "30.00", total: "27.00" });
    const drafts = new Map([["mug", { quantity: 0, pending: true }]]);
    expect(cartSum(three, drafts, "EUR", "27.00")).toMatchObject({
      goods: "20.00",
      total: "17.00",
    });
    // A discount that is larger than what is left would make people richer.
    const all = new Map(["shirt", "mug", "bowl"].map((id) => [id, { quantity: 0, pending: true }]));
    expect(cartSum(three, all, "EUR", "27.00").total).toBe("0.00");
  });

  it("has no total while a price is missing, but the shop's own", () => {
    const some = lines(shirt, item("b", { price: "" }));
    expect(cartSum(some, none, "EUR")).toMatchObject({ count: 2, goods: null, total: null });
    expect(cartSum(some, none, "EUR", "15.00").total).toBe("15.00");
  });
});

it("tells apart two of the same name by what was chosen", () => {
  const small = item("a", { name: "Shirt", options: { Colour: "Moss", Size: "S" } });
  const large = item("b", { name: "Shirt", options: { Colour: "Moss", Size: "L" } });
  const plain = item("c", { name: "Shirt" });
  const names = controlNames(arrangeLines([small, large, plain, mug], nothingKept));
  expect([...names.values()]).toEqual(["Shirt, Moss, S", "Shirt, Moss, L", "Shirt", "mug"]);
});

it("takes two items for the same that were only written anew", () => {
  const one = item("a", { options: { Size: "M" } });
  expect(isSameItem(one, item("a", { options: { Size: "M" } }))).toBe(true);
  expect(isSameItem(one, item("a", { options: { Size: "L" } }))).toBe(false);
  expect(isSameItem(one, item("a"))).toBe(false);
  expect(isSameItem(one, { ...one, quantity: 2 })).toBe(false);
  expect(isSameItem(one, { ...one, seller: "Fennmark" } as CartItem)).toBe(false);
});

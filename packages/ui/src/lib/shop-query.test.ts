import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  changeShopQuery,
  readShopQuery,
  type ShopQuery,
  type ShopQueryRange,
  type ShopQuerySchema,
  shopQueryHref,
  writeShopQuery,
} from "./shop-query.js";

const coats = {
  brand: "many",
  size: "many",
  price: "range",
  sort: ["suggested", "newest", "price-up"],
  q: "text",
  page: "number",
} as const satisfies ShopQuerySchema;

type Coats = ShopQuery<typeof coats>;

const nothing: Coats = {
  brand: [],
  size: [],
  price: [null, null],
  sort: "suggested",
  q: "",
  page: 1,
};

const read = (address: Parameters<typeof readShopQuery>[1]) => readShopQuery(coats, address);
const write = (query: Partial<Coats>, current?: string) =>
  String(writeShopQuery(coats, query, current));

describe("readShopQuery", () => {
  it("gives every group a value, and its type", () => {
    expect(read("")).toEqual(nothing);
    expectTypeOf<Coats["sort"]>().toEqualTypeOf<"suggested" | "newest" | "price-up">();
    expectTypeOf<Coats["brand"]>().toEqualTypeOf<readonly string[]>();
    expectTypeOf<Coats["price"]>().toEqualTypeOf<ShopQueryRange>();
    expectTypeOf<Coats["page"]>().toEqualTypeOf<number>();
    expectTypeOf<Coats["q"]>().toEqualTypeOf<string>();
  });

  it("reads the same from every form of an address", () => {
    const wanted = { ...nothing, brand: ["a", "b"], page: 2 };
    const search = "brand=a&brand=b&page=2&utm_source=letter";
    for (const address of [
      search,
      `?${search}`,
      `/coats?${search}#list`,
      `https://shop.example/coats?${search}`,
      new URLSearchParams(search),
      { brand: ["a", "b"], page: "2", utm_source: "letter", sort: undefined },
    ]) {
      expect(read(address)).toEqual(wanted);
    }
  });

  it.each([
    ["page=-3", {}],
    ["page=abc", {}],
    ["page=0", {}],
    ["page=2.5", {}],
    ["page=1e3", {}],
    ["page=99999999999999999999", {}],
    ["page=3&page=4", { page: 3 }],
    ["sort=cheapest", {}],
    ["sort=constructor", {}],
    ["price=80-20", { price: [20, 80] }],
    ["price=20-", { price: [20, null] }],
    ["price=-80", { price: [null, 80] }],
    ["price=0-9.95", { price: [0, 9.95] }],
    ["price=-", {}],
    ["price=20", {}],
    ["price=a-b", {}],
    ["price=1-2-3", {}],
    [`price=${"9".repeat(400)}-`, {}],
    ["brand=&brand=+&brand=a&brand=a", { brand: ["a"] }],
    ["q=+++", {}],
    ["q=%E0%A4%A", { q: "\uFFFD%A" }],
    ["__proto__=x&toString=y", {}],
  ])("makes the best of %s", (address, wanted) => {
    expect(read(address)).toEqual({ ...nothing, ...wanted });
  });
});

describe("writeShopQuery", () => {
  it("is read again as what was written", () => {
    const query: Coats = {
      brand: ["Fernhill & Sons", "a,b", "Ångström"],
      size: ["XL", "S"],
      price: [12.5, 80],
      sort: "price-up",
      q: "rain coat ",
      page: 7,
    };
    expect(read(write(query))).toEqual(query);
    for (const name of Object.keys(coats) as (keyof Coats)[]) {
      const one = { ...nothing, [name]: query[name] };
      expect(read(write(one))).toEqual(one);
    }
  });

  it("leaves out the defaults", () => {
    expect(write(nothing)).toBe("");
    expect(write({})).toBe("");
  });

  it("orders the groups as the schema does, and the values as they were pressed", () => {
    expect(write({ page: 2, size: ["S"], brand: ["b", "a"] })).toBe(
      "brand=b&brand=a&size=S&page=2",
    );
  });

  it("keeps what others put into the address", () => {
    expect(write({ size: ["S"] }, "?utm_source=letter&size=XL&page=4&utm_source=x")).toBe(
      "size=S&utm_source=letter&utm_source=x",
    );
  });

  it("writes no number that can't be read again", () => {
    expect(write({ price: [0.1 + 0.2, 1e21] })).toBe("price=0.3-");
    expect(write({ price: [Number.NaN, Number.POSITIVE_INFINITY] })).toBe("");
    expect(write({ price: [80, 20] })).toBe("price=20-80");
    expect(write({ page: -3 })).toBe("");
    expect(write({ page: Number.NaN })).toBe("");
  });
});

describe("a change", () => {
  const far: Coats = { ...nothing, brand: ["a", "b"], page: 7 };

  it("of a filter, the sorting or the words goes back to page 1", () => {
    expect(changeShopQuery(coats, far, { brand: ["a"] })).toEqual({
      ...nothing,
      brand: ["a"],
    });
    expect(changeShopQuery(coats, far, { sort: "newest" }).page).toBe(1);
    expect(changeShopQuery(coats, far, { q: "wool" }).page).toBe(1);
  });

  it("that changes nothing stays on the page", () => {
    expect(changeShopQuery(coats, far, { brand: ["a", "b"], sort: "suggested" })).toEqual(far);
  });

  it("to undefined takes the default, so that a list in state still has a value", () => {
    expect(changeShopQuery(coats, far, { brand: undefined, page: undefined })).toEqual(nothing);
    expect(changeShopQuery(coats, far, { page: undefined })).toEqual({ ...far, page: 1 });
  });

  it("of the page keeps the filters, and a page that is asked for wins", () => {
    expect(changeShopQuery(coats, far, { page: 8 })).toEqual({ ...far, page: 8 });
    expect(changeShopQuery(coats, far, { sort: "newest", page: 2 }).page).toBe(2);
  });

  it("gives a link, with the path when it is known", () => {
    expect(shopQueryHref(coats, far, { brand: ["b"] })).toBe("?brand=b");
    expect(shopQueryHref(coats, far, { page: 8 }, "/coats?utm_source=letter&page=7#top")).toBe(
      "/coats?brand=a&brand=b&page=8&utm_source=letter",
    );
  });

  it("back to no filter at all is a link that still leads somewhere", () => {
    // An empty href is the address as it is, with all its filters.
    expect(shopQueryHref(coats, far, { brand: [] })).toBe("?");
    expect(shopQueryHref(coats, far, { brand: [] }, "/coats?brand=a")).toBe("/coats");
    expect(shopQueryHref(coats, far, { brand: [] }, "https://shop.example?brand=a")).toBe("/");
  });

  it("never links to another host", () => {
    for (const path of [
      "//evil.example/coats",
      "/\\evil.example/coats",
      // Browsers leave out tabs and new lines.
      "/\t/evil.example/coats",
      "/\n\\evil.example/coats",
      "http://x//evil.example/coats",
    ]) {
      const href = shopQueryHref(coats, nothing, { brand: ["a"] }, path);
      expect(href).toBe("/evil.example/coats?brand=a");
    }
  });
});

it("runs without a browser's objects", () => {
  for (const name of ["window", "document", "location", "history"]) {
    vi.stubGlobal(name, undefined);
  }
  try {
    expect(shopQueryHref(coats, read("?brand=a&page=3"), { size: ["S"] }, "/coats")).toBe(
      "/coats?brand=a&size=S",
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

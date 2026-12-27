import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleGoodNames } from "../components/ui/sample-goods.js";
import { addressFormat, addressLines } from "./address-formats.js";
import { addDays, isPlainDate } from "./date-utils.js";
import { multiplyMoney, sumMoney, toMinor } from "./money.js";
import {
  SHOP_NOW,
  type ShopOrder,
  type ShopPhoto,
  type ShopProduct,
  sampleAddresses,
  sampleOrders,
  sampleProducts,
  sampleReviews,
  sampleShop,
} from "./shop-data.js";
import { productPhotos, productPrice } from "./shop-product.js";
import { findVariant, optionStates } from "./variant-options.js";

const productById = new Map(sampleProducts.map((product) => [product.id, product]));
const product = (id: string) => productById.get(id) as ShopProduct;
const order = (number: string) => sampleOrders.find((one) => one.number === number) as ShopOrder;
const cents = (amount: string) => toMinor(amount, "EUR");

/** Every text in the data, with the way to it. */
function texts(value: unknown, path = ""): [path: string, text: string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}.${key}`));
}
const everything = {
  sampleProducts,
  sampleOrders,
  sampleReviews,
  sampleAddresses,
  sampleShop,
};

describe("SHOP_NOW", () => {
  it("is Monday 12 January 2026, 14:05 in Vienna", () => {
    const text = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: sampleShop.timeZone,
    }).format(new Date(SHOP_NOW));
    expect(text).toMatch(/^Monday,? 12 January 2026.* 14:05$/);
  });
});

describe("sampleProducts", () => {
  it("says how large each of them is, and a small bowl is smaller than a mixing bowl", () => {
    for (const { id, size } of sampleProducts) {
      expect(size?.height, id).toBeGreaterThan(0);
      expect(size?.width, id).toBeGreaterThan(0);
    }
    const height = (id: string) => product(id).size?.height ?? 0;
    expect(height("small-bowl")).toBeLessThan(height("mixing-bowl"));
    expect(height("child-chair")).toBeLessThan(height("dining-chair"));
  });

  it("is 48 goods in seven departments, each with an id and an address of its own", () => {
    expect(sampleProducts).toHaveLength(48);
    expect(productById.size).toBe(48);
    expect(new Set(sampleProducts.map(({ slug }) => slug)).size).toBe(48);
    expect(new Set(sampleProducts.map(({ name }) => name)).size).toBe(48);
    const departments = sampleShop.departments.map(({ id }) => id);
    expect(departments).toHaveLength(7);
    expect(new Set(sampleProducts.map(({ category }) => category))).toEqual(new Set(departments));
    const drawn = sampleProducts.flatMap(({ pictures }) => pictures.map(({ good }) => good));
    expect(new Set(drawn)).toEqual(new Set(sampleGoodNames));
  });

  it("has what breaks a page: sold out, one variant, a long name, no reviews, one picture", () => {
    const having = (test: (one: ShopProduct) => boolean) => sampleProducts.filter(test).length;
    expect(having(({ variants }) => variants.every(({ available }) => available === false))).toBe(
      1,
    );
    expect(having(({ variants }) => variants.length === 1)).toBeGreaterThan(1);
    expect(having(({ options }) => options.length === 0)).toBeGreaterThan(0);
    expect(Math.max(...sampleProducts.map(({ name }) => name.length))).toBe(70);
    expect(having(({ rating, reviews }) => rating === null && reviews === 0)).toBe(1);
    expect(having(({ pictures }) => pictures.length === 1)).toBe(1);
    expect(having(({ variants }) => variants.some(({ was }) => was))).toBe(2);
    expect(having(({ variants }) => new Set(variants.map(({ price }) => price)).size > 1)).toBe(2);
    expect(having(({ addedAt }) => addedAt >= addDays(SHOP_NOW.slice(0, 10), -14))).toBe(1);
  });

  it("names in each variant only options that its product has", () => {
    for (const { id, options, variants } of sampleProducts) {
      expect(variants.length, id).toBeGreaterThan(0);
      expect(new Set(variants.map((variant) => variant.id)).size, id).toBe(variants.length);
      for (const variant of variants) {
        expect(Object.keys(variant.options), variant.id).toEqual(options.map(({ name }) => name));
        for (const { name, values } of options) {
          expect(values.map(({ value }) => value)).toContain(variant.options[name]);
        }
        expect(findVariant(variants, variant.options)).toBe(variant);
        expect(variant.available).toBe(variant.stock > 0);
        expect(variant.price).toMatch(/^\d+\.\d\d$/);
        if (variant.was) expect(cents(variant.was)).toBeGreaterThan(cents(variant.price));
      }
    }
  });

  it("has a size that is sold out and one that was never made", () => {
    const { options, variants } = product("rain-coat");
    expect(optionStates(options, variants, { Colour: "moss" }).Size?.XS).toBe("sold-out");
    const wool = product("wool-coat");
    expect(optionStates(wool.options, wool.variants, { Colour: "oat" }).Size?.XXL).toBe("missing");
  });

  it("says in each picture what differs from the others of the same product", () => {
    for (const { id, pictures } of sampleProducts) {
      const alts = pictures.map(({ alt }) => alt);
      expect(new Set(alts).size, id).toBe(alts.length);
      expect(alts.every((alt) => alt.length > 3)).toBe(true);
    }
  });

  it("counts its reviews and works the average out of them", () => {
    for (const { id, rating, reviews, distribution } of sampleProducts) {
      const given = Object.entries(distribution).map(([stars, count]) => [Number(stars), count]);
      const count = given.reduce((sum, [, some = 0]) => sum + some, 0);
      expect(reviews, id).toBe(count);
      if (count === 0) expect(rating).toBeNull();
      else {
        const average = given.reduce((sum, [stars = 0, some = 0]) => sum + stars * some, 0) / count;
        expect(rating, id).toBeCloseTo(average, 1);
      }
    }
    expect(product("rain-coat")).toMatchObject({ rating: 4.4, reviews: 48 });
  });

  it("has a price for the kilogram or litre that fits the price", () => {
    const sold = sampleProducts.filter(({ unit }) => unit);
    expect(sold.length).toBeGreaterThan(3);
    for (const { id, unit, variants } of sold) {
      if (!unit) continue;
      expect(multiplyMoney(unit.price, unit.size, "EUR"), id).toBe(variants[0]?.price);
    }
  });
});

describe("productPhotos", () => {
  it("gives the views of the chosen colour, and all when none is chosen", () => {
    const coat = product("rain-coat");
    const views = productPhotos(coat, { Colour: "harbour", Size: "M" }).flatMap((picture) =>
      picture.good ? [picture] : [],
    );
    expect(views.map(({ view }) => view)).toEqual([
      "front",
      "back",
      "detail",
      "in-use",
      "in-scale",
    ]);
    expect(new Set(views.map(({ color }) => color)).size).toBe(1);
    expect(views[0]?.alt).toContain("harbour");
    expect(productPhotos(coat, {})).toHaveLength(coat.pictures.length);
  });

  it("keeps a picture that shows no option, and never gives none", () => {
    const [any, moss]: ShopPhoto[] = [
      { src: "/a.jpg", alt: "In its box", width: 4, height: 5 },
      { good: "bowl", alt: "In moss", shows: { Colour: "moss" } },
    ];
    const pictures = [any as ShopPhoto, moss as ShopPhoto];
    expect(productPhotos({ pictures }, { Colour: "moss" })).toEqual(pictures);
    expect(productPhotos({ pictures }, { Colour: "clay" })).toEqual([any]);
    expect(productPhotos({ pictures: [moss as ShopPhoto] }, { Colour: "clay" })).toEqual([moss]);
  });
});

describe("sampleOrders", () => {
  it("adds up, to the cent", () => {
    for (const { number, currency, lines, amounts } of sampleOrders) {
      for (const { price, quantity, total } of lines) {
        expect(total, number).toBe(multiplyMoney(price, quantity, currency));
      }
      expect(amounts.goods, number).toBe(
        sumMoney(
          lines.map(({ total }) => total),
          currency,
        ),
      );
      const discount = amounts.discount?.amount ?? "0";
      expect(cents(amounts.total), number).toBe(
        cents(amounts.goods) - cents(discount) + cents(amounts.shipping),
      );
      // The tax is inside the price, so its rows hold the whole total.
      expect(
        sumMoney(
          amounts.taxes.map(({ gross }) => gross),
          currency,
        ),
        number,
      ).toBe(amounts.total);
      for (const { rate, gross, tax } of amounts.taxes) {
        expect(cents(tax)).toBe(Math.round((cents(gross) * rate) / (100 + rate)));
      }
    }
  });

  it("names only goods, lines and days that exist", () => {
    expect(new Set(sampleOrders.map(({ number }) => number)).size).toBe(sampleOrders.length);
    for (const { number, lines, shipments, returns, placedAt, returnBy } of sampleOrders) {
      const quantities = new Map(lines.map(({ id, quantity }) => [id, quantity]));
      for (const { productId, variantId } of lines) {
        expect(
          product(productId)?.variants.map(({ id }) => id),
          number,
        ).toContain(variantId);
      }
      for (const part of [...shipments, ...(returns ?? [])]) {
        for (const { lineId, quantity } of part.lines) {
          expect(quantity, number).toBeLessThanOrEqual(quantities.get(lineId) ?? 0);
        }
      }
      for (const { productId } of lines) {
        expect(product(productId).addedAt <= placedAt.slice(0, 10), `${number} ${productId}`).toBe(
          true,
        );
      }
      if (returnBy) expect(isPlainDate(returnBy)).toBe(true);
      const events = shipments.flatMap((shipment) => shipment.events.map(({ at }) => at));
      for (const at of events) expect(Date.parse(at), number).toBeGreaterThan(Date.parse(placedAt));
    }
  });

  it("is told from SHOP_NOW: nothing has happened after it, and the newest comes first", () => {
    const now = Date.parse(SHOP_NOW);
    const placed = sampleOrders.map(({ placedAt }) => Date.parse(placedAt));
    expect(placed).toEqual([...placed].sort((a, b) => b - a));
    for (const { placedAt, shipments, returns } of sampleOrders) {
      expect(Date.parse(placedAt)).toBeLessThanOrEqual(now);
      for (const { events, arrives, status } of shipments) {
        const times = events.map(({ at }) => Date.parse(at));
        expect(times).toEqual([...times].sort((a, b) => b - a));
        for (const time of times) expect(time).toBeLessThanOrEqual(now);
        if (arrives && status !== "delivered") {
          expect(arrives >= SHOP_NOW.slice(0, 10)).toBe(true);
        }
      }
      for (const { requestedAt } of returns ?? []) {
        expect(Date.parse(requestedAt)).toBeLessThanOrEqual(now);
      }
    }
  });

  it("has the orders that the templates tell of", () => {
    const own = sampleOrders.filter(({ customer }) => !customer.guest);
    expect(own).toHaveLength(14);
    expect(own.filter(({ status }) => status === "cancelled")).toHaveLength(1);
    expect(own.filter(({ status }) => status === "ready-for-pickup")).toHaveLength(1);

    const twoParcels = order("5306");
    expect(twoParcels.shipments.map(({ status }) => status)).toEqual(["delivered", "shipped"]);
    expect(twoParcels.shipments[1]?.arrives).toBe("2026-01-13");
    expect(twoParcels.lines.reduce((sum, { quantity }) => sum + quantity, 0)).toBe(4);
    expect(twoParcels.amounts.taxes).toHaveLength(2);
    expect(twoParcels.amounts.discount).toBeDefined();

    expect(order("5307")).toMatchObject({
      customer: { guest: true },
      amounts: { total: "87.40" },
      arrives: "2026-01-13",
    });
    expect(order("5307").lines).toHaveLength(3);

    const partlyReturned = order("5288");
    expect(partlyReturned.returns).toHaveLength(1);
    expect(partlyReturned.lines.filter(({ notReturnable }) => notReturnable)).toHaveLength(1);
    // "Sending back was possible until 3 November."
    expect(sampleOrders.map(({ returnBy }) => returnBy)).toContain("2025-11-03");
  });

  it("splits each order into whole parcels where one has been sent", () => {
    for (const { number, lines, shipments } of sampleOrders) {
      if (shipments.length === 0) continue;
      const sent = shipments.flatMap((shipment) => shipment.lines);
      for (const { id, quantity } of lines) {
        const count = sent
          .filter(({ lineId }) => lineId === id)
          .reduce((sum, one) => sum + one.quantity, 0);
        expect(count, `${number} ${id}`).toBe(quantity);
      }
    }
  });
});

describe("sampleReviews", () => {
  it("is about goods that exist, in its language, with an answer and two bad ones", () => {
    expect(new Set(sampleReviews.map(({ id }) => id)).size).toBe(sampleReviews.length);
    for (const { productId, rating, date, lang } of sampleReviews) {
      expect(product(productId)).toBeDefined();
      expect([1, 2, 3, 4, 5]).toContain(rating);
      expect(isPlainDate(date) && date <= SHOP_NOW.slice(0, 10)).toBe(true);
      expect(lang).toMatch(/^[a-z]{2}$/);
    }
    const coat = sampleReviews.filter(({ productId }) => productId === "rain-coat");
    expect(coat.filter(({ rating }) => rating === 1)).toHaveLength(2);
    expect(coat.filter(({ lang }) => lang === "de")).toHaveLength(1);
    expect(coat.filter(({ reply }) => reply)).toHaveLength(1);
    expect(coat.flatMap(({ photos }) => photos)).toHaveLength(6);
    // No more of one kind than the product counts.
    for (const { id, distribution } of sampleProducts) {
      for (const stars of [1, 2, 3, 4, 5] as const) {
        const shown = sampleReviews.filter((one) => one.productId === id && one.rating === stars);
        expect(shown.length, `${id} ${stars}`).toBeLessThanOrEqual(distribution[stars]);
      }
    }
  });
});

describe("sampleAddresses", () => {
  it("has what the mail of each country needs, and one without a postcode", () => {
    expect(sampleAddresses.filter(({ usual }) => usual)).toHaveLength(1);
    for (const { address } of sampleAddresses) {
      const { required } = addressFormat(address.country);
      for (const field of required) expect(address[field], address.line1).toBeTruthy();
      expect(addressLines(address).length).toBeGreaterThan(3);
    }
    expect(sampleAddresses.some(({ address }) => !address.postalCode)).toBe(true);
  });
});

describe("the data as a whole", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("leaves the goods out of a page that takes only SHOP_NOW or the settings", () => {
    // Every template takes SHOP_NOW as its default. In a process of its own: bundlers don't run in jsdom.
    const script = `
      import { build } from "vite";
      const id = "one-export";
      const sizes = [];
      for (const name of ["SHOP_NOW", "sampleShop", "sampleReviews"]) {
        const [{ output }] = await build({
          configFile: false,
          logLevel: "silent",
          plugins: [{
            name: "page",
            enforce: "pre",
            resolveId: (asked) => (asked.endsWith(id) ? id : undefined),
            load: (asked) => asked === id ? \`export { \${name} } from \${process.argv[1]}\` : undefined,
          }],
          build: { write: false, lib: { entry: id, formats: ["es"], fileName: "page" } },
        });
        sizes.push(output[0].code.length);
      }
      console.log(JSON.stringify(sizes));
    `;
    const file = JSON.stringify(`${import.meta.dirname}/shop-data.ts`.replaceAll("\\", "/"));
    const [now, settings, reviews] = JSON.parse(
      execFileSync(process.execPath, ["--input-type=module", "-e", script, file], {
        encoding: "utf8",
      }),
    );
    expect(now).toBeLessThan(200);
    expect(settings).toBeLessThan(4_000);
    expect(reviews).toBeLessThan(9_000);
  }, 60_000);

  it("holds no card number, no address of a real person, and only telephones for fiction", () => {
    for (const [path, text] of texts(everything)) {
      // Four digits of a card may be told, never more. A parcel's number has letters in it.
      if (!path.endsWith("phone")) {
        expect(text.replace(/[\s-]/g, ""), path).not.toMatch(/\d{12,}/);
      }
      if (path.endsWith("last4")) expect(text).toMatch(/^\d{4}$/);
      if (text.includes("@")) expect(text, path).toMatch(/@example\.com$/);
      if (path.endsWith("phone")) expect(text).toMatch(/^\+44 1632 960 ?\d{3}$/);
    }
  });

  it("is the same in two time zones, and every moment names its zone", async () => {
    const load = async (zone: string) => {
      vi.stubEnv("TZ", zone);
      vi.resetModules();
      const { sampleOrders, sampleProducts, sampleReviews, SHOP_NOW } = await import(
        "./shop-data.js"
      );
      return JSON.stringify([sampleOrders, sampleProducts, sampleReviews, SHOP_NOW]);
    };
    expect(await load("Pacific/Auckland")).toBe(await load("America/Los_Angeles"));
    for (const [path, text] of texts({ ...everything, SHOP_NOW })) {
      if (/^\d{4}-\d\d-\d\dT/.test(text)) expect(text, path).toMatch(/T\d\d:\d\d:00[+-]\d\d:\d\d$/);
    }
  });
});

describe("productPrice", () => {
  const variant = (size: string, price: string, stock: number, was?: string) => ({
    id: size,
    options: { Size: size },
    price,
    stock,
    available: stock > 0,
    was,
  });

  it("takes the lowest price of those that can be had", () => {
    const variants = [variant("S", "9.90", 0), variant("M", "12.00", 3), variant("L", "14.00", 1)];
    expect(productPrice({ variants })).toEqual({ value: "12.00", from: true, isSoldOut: false });
    expect(productPrice({ variants }, { Size: "L" })).toEqual({
      value: "14.00",
      from: false,
      isSoldOut: false,
    });
  });

  it("still says what it costs when it is sold out, or when there is no such variant", () => {
    const variants = [variant("S", "9.90", 0, "15.00"), variant("M", "100.00", 0)];
    expect(productPrice({ variants })).toEqual({
      value: "9.90",
      was: "15.00",
      from: true,
      isSoldOut: true,
    });
    expect(productPrice({ variants }, { Size: "XL" }).value).toBe("9.90");
    expect(productPrice({ variants: [] })).toEqual({ value: "0", from: false, isSoldOut: true });
  });
});

import { hash } from "../seeded-random";
import type { Product, ProductGroup } from "../types";

type Kind = [name: string, group: ProductGroup, cents: number, sizes: readonly string[]];

/** Parts as any workshop knows them, without a maker's name. Their prices are invented. */
const kinds: readonly Kind[] = [
  ["Brake pads, rim", "Brakes", 390, ["55 mm", "60 mm", "70 mm"]],
  ["Brake pads, disc", "Brakes", 890, ["round", "square", "long"]],
  ["Brake disc", "Brakes", 1490, ["140 mm", "160 mm", "180 mm", "203 mm"]],
  ["Brake lever", "Brakes", 1250, ["left", "right"]],
  ["Rim brake", "Brakes", 1990, ["front", "rear"]],
  ["Chain", "Chains", 1290, ["8-speed", "9-speed", "10-speed", "11-speed", "single"]],
  ["Chain link", "Chains", 180, ["8-speed", "9-speed", "10-speed", "11-speed"]],
  ["Cassette", "Chains", 2690, ["11-32", "11-34", "12-36", "11-42"]],
  ["Chainring", "Chains", 1850, ["38 teeth", "42 teeth", "46 teeth"]],
  ["Freewheel", "Chains", 1140, ["16 teeth", "18 teeth"]],
  ["Inner tube", "Wheels", 420, ["16 in", "20 in", "24 in", "26 in", "28 in"]],
  ["Tyre", "Wheels", 1690, ["20 × 1.75", "26 × 1.9", "28 × 1.6", "28 × 2.0"]],
  ["Rim", "Wheels", 2450, ["26 in", "28 in"]],
  ["Spokes, box of 72", "Wheels", 1980, ["262 mm", "276 mm", "292 mm"]],
  ["Rim tape", "Wheels", 210, ["16 mm", "18 mm", "22 mm"]],
  ["Valve caps, bag of 50", "Wheels", 340, ["long", "short"]],
  ["Hub", "Bearings", 3290, ["front", "rear"]],
  ["Bottom bracket", "Bearings", 1590, ["68 × 110", "68 × 118", "73 × 113"]],
  ["Headset", "Bearings", 1790, ["1 in", "1 1/8 in"]],
  ["Bearing balls, bag of 100", "Bearings", 290, ["1/8 in", "3/16 in", "1/4 in"]],
  ["Pedals, pair", "Bearings", 1450, ["resin", "alloy"]],
  ["Brake cable, inner", "Cables", 160, ["1.7 m", "2.0 m"]],
  ["Gear cable, inner", "Cables", 150, ["2.0 m", "2.3 m"]],
  ["Cable housing, 30 m", "Cables", 2890, ["4 mm", "5 mm"]],
  ["Cable ends, bag of 200", "Cables", 450, ["gold", "black"]],
  ["Lamp cable, 25 m", "Cables", 1190, ["one core", "two cores"]],
  ["Chain tool", "Tools", 990, ["small", "bench"]],
  ["Spoke key", "Tools", 520, ["3.2 mm", "3.4 mm"]],
  ["Tyre levers, set of 3", "Tools", 260, ["resin", "steel"]],
  ["Hex keys, set", "Tools", 1390, ["7 sizes", "9 sizes"]],
  ["Repair patches, box of 100", "Tools", 690, ["round", "mixed"]],
  ["Grease, 500 ml", "Tools", 850, ["white", "marine"]],
];

const letters: Readonly<Record<ProductGroup, string>> = {
  Brakes: "BR",
  Chains: "CH",
  Wheels: "WH",
  Bearings: "BE",
  Cables: "CA",
  Tools: "TO",
};

/** Every product: each size of each kind. The same at every visit. */
export function sampleProducts(): Product[] {
  const counts = new Map<ProductGroup, number>();
  return kinds.flatMap(([name, group, cents, sizes]) =>
    sizes.map((size, at) => {
      const place = (counts.get(group) ?? 0) + 1;
      counts.set(group, place);
      const number = 100 + place * 4;
      const salt = number + group.length * 1000;
      const price = Math.round((cents * (1 + at * 0.08)) / 10) * 10;
      const low = [20, 30, 40, 60][Math.floor(hash(salt, 2) * 4)] ?? 20;
      const luck = hash(salt, 3);
      return {
        sku: `${letters[group]}-${number}`,
        name: `${name}, ${size}`,
        group,
        price,
        quantityPrices:
          cents < 1000
            ? [
                { from: 10, price: Math.round(price * 0.92) },
                { from: 50, price: Math.round(price * 0.84) },
              ]
            : [],
        stock:
          luck < 0.02 ? 0 : luck < 0.1 ? Math.floor(low * luck * 8) : low + Math.floor(luck * 400),
        low,
        shelf: `${letters[group][0]}${1 + Math.floor(place / 6)}-${1 + (place % 6)}`,
      };
    }),
  );
}

/** What one piece costs when somebody takes so many. */
export function priceFor(product: Product, quantity: number): number {
  let price = product.price;
  for (const step of product.quantityPrices) if (quantity >= step.from) price = step.price;
  return price;
}

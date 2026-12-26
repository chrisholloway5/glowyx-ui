import type {
  SampleGoodName,
  SampleGoodView,
  ShopPictureProps,
} from "../components/ui/sample-goods.js";
import type { Address } from "./address-formats.js";
import { addDays, type PlainDate, type PlainTime } from "./date-utils.js";
import { fromMinor, multiplyMoney, splitMoney, sumMoney, taxIn, toMinor } from "./money.js";
import type { ChosenOptions, ProductOption, ProductVariant } from "./variant-options.js";

/**
 * The types that all shop templates speak, and the invented goods, orders and people they show. Data
 * only, and no "use client": a server can read it.
 *
 * The awkward ones are in it from the start: a name of 70 letters, a bowl that is sold out, a coat that
 * was never made in one size, a jacket nobody has reviewed. The shops and makers are invented, people
 * have first names only, mail goes to example.com, and the telephone number comes from the range that
 * Britain keeps free for films.
 *
 * Amounts are text ("48.00"), as shop systems send them and as the money lib adds them up. Moments name
 * their zone, and all of them are told from SHOP_NOW, so no order "arrives" two years ago.
 */

/** Monday, 14:05 in Vienna. Every template takes `now`, with this as the default. */
export const SHOP_NOW = "2026-01-12T14:05:00+01:00";

/** A moment with its zone: "2026-01-12T14:05:00+01:00". */
export type ShopMoment = string;

/**
 * A photograph, a scene of Sample Pictures or a view of a Sample Good, for ShopPicture. `shows` says
 * which options are seen in it, such as `{ Colour: "moss" }`; without it, it goes with all of them.
 */
export type ShopPhoto = ShopPictureProps["picture"] & {
  shows?: Readonly<Record<string, string>> | undefined;
};

/** In centimetres. */
export interface ShopSize {
  width: number;
  height: number;
}

/** One thing in the stock. Its options are those of Variant Options. */
export interface ShopVariant extends ProductVariant {
  price: string;
  /** What it cost before: the lowest price of the last 30 days, as the law of many countries has it. */
  was?: string | undefined;
  /** How many there are. */
  stock: number;
}

/**
 * A thing for sale, with all its kinds. To show your own goods, write one function that turns an answer
 * of your shop system into this, and hand its result to any shop template:
 *
 * @example
 * const toProduct = (item: ApiItem): ShopProduct => ({
 *   id: item.id,
 *   slug: item.handle,
 *   …
 *   variants: item.variants.map((one) => ({
 *     id: one.id,
 *     options: { Colour: one.colour, Size: one.size },
 *     price: one.price, // "129.00", as text
 *     stock: one.quantity,
 *     available: one.quantity > 0,
 *   })),
 *   pictures: item.images.map(({ url, alt, width, height }) => ({ src: url, alt, width, height })),
 * });
 */
export interface ShopProduct {
  id: string;
  /** Its part of the address: "/goods/rain-coat". */
  slug: string;
  name: string;
  maker: string;
  /** The id of a department. */
  category: string;
  /** One or two sentences. */
  description: string;
  /** What people choose. Empty when there is one kind. */
  options: readonly ProductOption[];
  /** At least one. The first is what a list shows. */
  variants: readonly ShopVariant[];
  /** The first one is what a list shows. */
  pictures: readonly ShopPhoto[];
  facts: readonly { label: string; value: string }[];
  /** How to look after it, one line for each sign. */
  care: readonly string[];
  /** The average of its stars, with one digit. `null` without reviews. */
  rating: number | null;
  reviews: number;
  /** How many gave each number of stars, as Rating Summary takes it. */
  distribution: Readonly<Record<1 | 2 | 3 | 4 | 5, number>>;
  addedAt: PlainDate;
  /** In per cent. The prices include it. */
  taxRate: number;
  /** What a kilogram or a litre costs, for goods that are sold by it: `size` is how much of it is inside. */
  unit?: { price: string; unit: "kilogram" | "liter"; size: number } | undefined;
  /** How wide and how high it stands there, in centimetres: Goods Shelf shows things beside each other by it. */
  size?: ShopSize | undefined;
}

/** The states that Order States puts into words. */
export type ShopOrderStatus =
  | "placed"
  | "awaiting-payment"
  | "preparing"
  | "partly-shipped"
  | "shipped"
  | "out-for-delivery"
  | "delivered"
  | "delivery-failed"
  | "ready-for-pickup"
  | "cancel-requested"
  | "cancelled"
  | "returned"
  | "refunded";

export type ShopShipmentStatus = Extract<
  ShopOrderStatus,
  | "preparing"
  | "shipped"
  | "out-for-delivery"
  | "delivered"
  | "delivery-failed"
  | "ready-for-pickup"
>;

export type ShopReturnStatus =
  "requested" | "label-ready" | "sent" | "received" | "checked" | "refunded" | "refused";

/** Some of a line: two of three bowls. */
export interface ShopLinePart {
  lineId: string;
  quantity: number;
}

export interface ShopOrderLine {
  id: string;
  productId: string;
  variantId: string;
  /** As it was called when it was bought. */
  name: string;
  /** In words: `{ Colour: "Moss", Size: "M" }`. */
  options: Readonly<Record<string, string>>;
  picture: ShopPhoto;
  quantity: number;
  /** For one, as it was when it was bought. */
  price: string;
  was?: string | undefined;
  /** For all of them. */
  total: string;
  /** In per cent. */
  taxRate: number;
  /** Why it can't be sent back, when it can't. */
  notReturnable?: string | undefined;
}

export interface ShopShipmentEvent {
  at: ShopMoment;
  label: string;
  place?: string | undefined;
}

export interface ShopShipment {
  id: string;
  lines: readonly ShopLinePart[];
  status: ShopShipmentStatus;
  carrier: string;
  trackingNumber: string;
  /** The newest first. */
  events: readonly ShopShipmentEvent[];
  /** The day it is expected, or on which it came. */
  arrives?: PlainDate | undefined;
  /** Between these times, where the carrier says so. */
  window?: readonly [from: PlainTime, to: PlainTime] | undefined;
}

export interface ShopAmounts {
  /** All lines together. */
  goods: string;
  discount?: { label: string; amount: string } | undefined;
  shipping: string;
  /** What is paid. */
  total: string;
  /** What is inside the total, for each rate: `gross` is the part of the total that it is taken from. */
  taxes: readonly { rate: number; gross: string; tax: string }[];
}

export interface ShopReturn {
  id: string;
  lines: readonly ShopLinePart[];
  status: ShopReturnStatus;
  reason: string;
  requestedAt: ShopMoment;
  /** What was paid back. */
  refund?: string | undefined;
}

export interface ShopOrder {
  number: string;
  shop: string;
  placedAt: ShopMoment;
  status: ShopOrderStatus;
  customer: { name: string; email: string; guest?: boolean | undefined };
  lines: readonly ShopOrderLine[];
  /** Empty until something is sent, and for what is cancelled. */
  shipments: readonly ShopShipment[];
  returns?: readonly ShopReturn[] | undefined;
  /** An ISO 4217 code such as "EUR". */
  currency: string;
  amounts: ShopAmounts;
  payment: {
    /** A kind of Payment Mark. */
    kind: "card" | "bank" | "wallet" | "invoice" | "gift-card";
    label: string;
    /** The last four digits of a card. Nothing here ever holds more of them. */
    last4?: string | undefined;
  };
  addresses: { delivery: Address; billing: Address };
  /** Where it is collected instead of being delivered, and until when. */
  pickup?: { name: string; address: Address; until: PlainDate } | undefined;
  /** The day it was promised for, while nothing is on its way. After that each shipment has its own. */
  arrives?: PlainDate | undefined;
  /** The last day on which something can be sent back. */
  returnBy?: PlainDate | undefined;
}

export interface ShopReview {
  id: string;
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title?: string | undefined;
  text: string;
  /** The language of the title and the text: "en". */
  lang: string;
  author: string;
  date: PlainDate;
  /** What helps to judge it: which size, how tall. */
  facts: readonly { label: string; value: string }[];
  photos: readonly ShopPhoto[];
  /** How many found it helpful. */
  helpful: number;
  /** Written by somebody who bought it there. */
  verified: boolean;
  reply?: { author: string; date: PlainDate; text: string } | undefined;
}

export interface ShopSavedAddress {
  id: string;
  /** What its owner calls it: "Home". */
  label: string;
  address: Address;
  /** The one that a checkout starts with. */
  usual?: boolean | undefined;
}

export interface ShopDepartment {
  id: string;
  name: string;
  picture: ShopPhoto;
}

export interface ShopSettings {
  name: string;
  email: string;
  phone: string;
  /** Two letters: where it sends from. */
  country: string;
  currency: string;
  /** The one that all samples are written in, so that a server and a browser agree. */
  locale: string;
  /** The zone in which the shop's days begin and end. */
  timeZone: string;
  departments: readonly ShopDepartment[];
  delivery: readonly {
    id: string;
    label: string;
    price: string;
    /** Working days, the fewest and the most. */
    days: readonly [from: number, to: number];
  }[];
  /** From this sum on the standard delivery costs nothing. */
  freeDeliveryFrom: string;
  /** How long people have to send something back. */
  returnDays: number;
}

/**
 * The pictures that go with what is chosen: those that show it, and those that go with everything. All
 * of them when no picture fits, since a page without a picture helps nobody.
 */
export function productPhotos(
  product: Pick<ShopProduct, "pictures">,
  chosen: ChosenOptions,
): readonly ShopPhoto[] {
  const fitting = product.pictures.filter(({ shows = {} }) =>
    Object.entries(shows).every(([name, value]) => !chosen[name] || chosen[name] === value),
  );
  return fitting.length > 0 ? fitting : product.pictures;
}

/** What a list or a page says of the price. */
export interface ShopPrice {
  value: string;
  /** What it cost before, when the variant with this price is reduced. */
  was?: string | undefined;
  /** Others cost more: "From". */
  from: boolean;
  /** None of them can be had. */
  isSoldOut: boolean;
}

/**
 * The lowest price of what is chosen, of those that can be had if any can: a list that shows the price of
 * a size nobody can buy leads people on.
 */
export function productPrice(
  product: Pick<ShopProduct, "variants">,
  chosen: ChosenOptions = {},
): ShopPrice {
  const fitting = product.variants.filter(({ options }) =>
    Object.entries(chosen).every(([name, value]) => !value || options[name] === value),
  );
  const there = fitting.filter(({ available, stock }) => available !== false && stock > 0);
  const among = there.length > 0 ? there : fitting.length > 0 ? fitting : product.variants;
  const sorted = [...among].sort((a, b) => Number(a.price) - Number(b.price));
  const [lowest, highest] = [sorted[0], sorted.at(-1)];
  return {
    value: lowest?.price ?? "0",
    ...(lowest?.was ? { was: lowest.was } : undefined),
    from: lowest?.price !== highest?.price,
    isSoldOut: there.length === 0,
  };
}

/** The colours by the value that stands in an address: "?colour=moss". */
const colors = {
  moss: ["Moss", "oklch(0.5 0.075 135)"],
  fern: ["Fern", "oklch(0.62 0.11 145)"],
  pine: ["Pine", "oklch(0.38 0.06 165)"],
  harbour: ["Harbour blue", "oklch(0.47 0.09 245)"],
  sky: ["Sky", "oklch(0.8 0.06 235)"],
  navy: ["Navy", "oklch(0.32 0.06 262)"],
  clay: ["Clay", "oklch(0.6 0.12 42)"],
  ochre: ["Ochre", "oklch(0.74 0.12 80)"],
  sand: ["Sand", "oklch(0.84 0.04 85)"],
  oat: ["Oat", "oklch(0.9 0.025 85)"],
  white: ["Linen white", "oklch(0.96 0.01 90)"],
  charcoal: ["Charcoal", "oklch(0.34 0.012 265)"],
  frost: ["Frost", "oklch(0.88 0.03 220)"],
  plum: ["Plum", "oklch(0.42 0.09 345)"],
  berry: ["Berry", "oklch(0.5 0.15 15)"],
  apple: ["Apple", "oklch(0.76 0.14 118)"],
  pumpkin: ["Pumpkin", "oklch(0.74 0.15 62)"],
} as const satisfies Record<string, readonly [label: string, color: string]>;

type ColorName = keyof typeof colors;

const seenFrom: Readonly<Record<SampleGoodView, string>> = {
  front: "",
  back: ", from the back",
  detail: ", close up",
  "in-use": ", in use",
  "in-scale": ", with something beside it for its size",
};

interface Row {
  id: string;
  name: string;
  maker?: string | undefined;
  category: string;
  good: SampleGoodName;
  /** One is what the drawing has; more are an option to choose. */
  colors: readonly ColorName[];
  /** Another option beside the colour, with what it adds to the price. */
  other?:
    | readonly [name: string, values: readonly (string | readonly [string, string])[]]
    | undefined;
  price: string;
  was?: string | undefined;
  description: string;
  facts: readonly (readonly [label: string, value: string])[];
  care?: readonly string[] | undefined;
  /** Five stars first. */
  stars: readonly [number, number, number, number, number];
  /** Parts of a variant: "XS" is all of that size, "moss/XS" is one. */
  soldOut?: readonly string[] | undefined;
  few?: readonly string[] | undefined;
  never?: readonly string[] | undefined;
  views?: readonly SampleGoodView[] | undefined;
  addedAt: PlainDate;
  taxRate?: number | undefined;
  unit?: ShopProduct["unit"] | undefined;
  /** In centimetres, where it isn't as large as others of its kind. A width of 0 is that of the drawing. */
  size?: readonly [width: number, height: number] | undefined;
}

/** How high each good is in life, in centimetres, and how wide for its height as it is drawn. */
const sizes: Readonly<Record<SampleGoodName, readonly [height: number, ratio: number]>> = {
  coat: [105, 0.79],
  shirt: [74, 0.95],
  shoe: [15, 1.76],
  bag: [42, 0.84],
  bowl: [9, 1.43],
  mug: [10, 0.98],
  lamp: [48, 0.88],
  chair: [82, 0.7],
  blanket: [24, 1.54],
  bottle: [25, 0.39],
  book: [24, 0.63],
  plant: [52, 0.81],
  bicycle: [104, 1.44],
  bread: [13, 1.66],
  fruit: [14, 1.15],
  dish: [9, 1.88],
};

const slugOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function product(row: Row): ShopProduct {
  const { id, name, good, other, price, was, stars } = row;
  const manyColors = row.colors.length > 1;
  const kinds = other?.[1].map((size) => (typeof size === "string" ? [size, price] : size)) ?? [
    ["", price],
  ];
  const options: ProductOption[] = [
    ...(manyColors
      ? [
          {
            name: "Colour",
            values: row.colors.map((color) => ({
              value: color,
              label: colors[color][0],
              color: colors[color][1],
            })),
          },
        ]
      : []),
    ...(other
      ? [
          {
            name: other[0],
            values: other[1].map((size) => ({ value: typeof size === "string" ? size : size[0] })),
          },
        ]
      : []),
  ];
  const variants = row.colors.flatMap((color) =>
    kinds.flatMap(([size = "", cost = price]): ShopVariant[] => {
      const among = (list: readonly string[] = []) =>
        list.some((some) => some.split("/").every((part) => part === color || part === size));
      if (among(row.never)) return [];
      const stock = among(row.soldOut) ? 0 : among(row.few) ? 2 : 14;
      return [
        {
          id: [id, ...(manyColors ? [color] : []), ...(size ? [slugOf(size)] : [])].join("-"),
          options: {
            ...(manyColors ? { Colour: color } : undefined),
            ...(other ? { [other[0]]: size } : undefined),
          },
          price: cost,
          ...(was ? { was } : undefined),
          stock,
          available: stock > 0,
        },
      ];
    }),
  );
  const pictures = row.colors.flatMap((color) =>
    (row.views ?? ["front", "back", "in-use"]).map(
      (view): ShopPhoto => ({
        good,
        view,
        color: colors[color][1],
        alt: `${name}${manyColors ? ` in ${colors[color][0].toLowerCase()}` : ""}${seenFrom[view]}`,
        ...(manyColors ? { shows: { Colour: color } } : undefined),
      }),
    ),
  );
  const [five, four, three, two, one] = stars;
  const [usual, ratio] = sizes[good];
  const [width, height] = row.size ?? [0, usual];
  const reviews = five + four + three + two + one;
  const sum = five * 5 + four * 4 + three * 3 + two * 2 + one;
  return {
    id,
    slug: id,
    name,
    maker: row.maker ?? "Pellwick",
    category: row.category,
    description: row.description,
    options,
    variants,
    pictures,
    facts: row.facts.map(([label, value]) => ({ label, value })),
    care: row.care ?? [],
    rating: reviews === 0 ? null : Math.round((sum / reviews) * 10) / 10,
    reviews,
    distribution: { 5: five, 4: four, 3: three, 2: two, 1: one },
    addedAt: row.addedAt,
    taxRate: row.taxRate ?? 20,
    size: { width: width || Math.round(height * ratio), height },
    ...(row.unit ? { unit: row.unit } : undefined),
  };
}

const fiveViews = ["front", "back", "detail", "in-use", "in-scale"] as const;
const letters = ["XS", "S", "M", "L", "XL", "XXL"] as const;
const shoeSizes = ["38", "39", "40", "41", "42", "43", "44"] as const;
const clothes = { maker: "Marlowick", category: "clothes" } as const;
const food = { maker: "Brindlecote", category: "kitchen", taxRate: 10 } as const;
const washCold = ["Wash at 30 degrees", "Don't tumble dry", "Iron warm"] as const;
const handwash = ["Wash by hand", "Not for the microwave"] as const;

// A function, and marked as pure like the calls below, so that a page that takes SHOP_NOW alone brings no
// goods along: a bundler keeps a list with a spread or a call in it, whether it is used or not.
const rows = (): readonly Row[] => [
  {
    ...clothes,
    id: "rain-coat",
    name: "Rain coat",
    good: "coat",
    colors: ["moss", "fern", "pine", "harbour"],
    other: ["Size", ["XS", "S", "M", "L", "XL"]],
    price: "129.00",
    description:
      "A long coat for days that can't make up their mind. The seams are taped, the collar closes to the chin, and it folds into its own pocket.",
    facts: [
      ["Outside", "Cotton with a wax-free coating"],
      ["Lining", "Recycled polyester"],
      ["Keeps out", "Steady rain for about three hours"],
      ["Weight", "780 g in size M"],
      ["Length", "104 cm in size M"],
      ["Fit", "Roomy, for a jumper underneath"],
      ["Pockets", "Two outside, one inside with a zip"],
      ["Collar", "Closes with two buttons"],
      ["Cuffs", "Can be made narrower"],
      ["Vent", "At the back, 16 cm"],
      ["Buttons", "Metal, two spare ones inside"],
      ["Seams", "Taped by hand"],
      ["Folded", "26 by 18 cm, into its own pocket"],
      ["Repairs", "Free for five years"],
    ],
    care: [
      "Wash at 30 degrees, gently",
      "Don't bleach",
      "Don't tumble dry",
      "Iron cool, from the inside",
      "Coat it again after ten washes",
    ],
    stars: [32, 9, 4, 1, 2],
    soldOut: ["XS"],
    few: ["moss/L", "harbour/S"],
    views: fiveViews,
    addedAt: "2025-09-01",
  },
  {
    ...clothes,
    id: "wool-coat",
    name: "Long wool coat",
    good: "coat",
    size: [0, 112],
    colors: ["charcoal", "oat"],
    other: ["Size", letters],
    price: "240.00",
    description: "Heavy wool that keeps its shape, half lined, with a vent for sitting down.",
    facts: [
      ["Outside", "80% wool, 20% nylon"],
      ["Weight", "1.6 kg in size M"],
      ["Length", "112 cm in size M"],
    ],
    care: ["Dry clean only", "Brush it now and then"],
    stars: [14, 5, 1, 0, 0],
    never: ["oat/XXL"],
    few: ["charcoal/M"],
    addedAt: "2025-10-06",
  },
  {
    ...clothes,
    id: "field-jacket",
    name: "Field jacket",
    good: "coat",
    size: [0, 82],
    colors: ["moss", "clay"],
    other: ["Size", ["S", "M", "L", "XL"]],
    price: "98.00",
    was: "140.00",
    description: "Four pockets, a cord at the waist and room for a whole afternoon of finds.",
    facts: [
      ["Outside", "Cotton canvas"],
      ["Length", "82 cm in size M"],
    ],
    care: washCold,
    stars: [11, 8, 3, 1, 0],
    soldOut: ["clay/M", "clay/L"],
    addedAt: "2025-03-10",
  },
  {
    ...clothes,
    id: "quilted-jacket",
    name: "Quilted jacket",
    good: "coat",
    size: [0, 78],
    colors: ["navy"],
    other: ["Size", ["S", "M", "L"]],
    price: "115.00",
    description: "Thin enough to go under a coat, warm enough to go without one.",
    facts: [
      ["Filling", "Recycled polyester"],
      ["Weight", "420 g in size M"],
    ],
    care: washCold,
    stars: [0, 0, 0, 0, 0],
    addedAt: "2026-01-07",
  },
  {
    ...clothes,
    id: "shirt",
    name: "Short-sleeved shirt",
    good: "shirt",
    colors: ["white", "sky", "sand", "charcoal"],
    other: ["Size", letters],
    price: "48.00",
    description: "A plain shirt with one pocket. It is cut straight, so it can hang out.",
    facts: [
      ["Cloth", "Cotton, 140 g for a square metre"],
      ["Buttons", "Shell, one spare"],
    ],
    care: ["Wash at 40 degrees", "Tumble dry low", "Iron hot"],
    stars: [41, 18, 6, 2, 1],
    soldOut: ["XXL"],
    few: ["sky/S"],
    addedAt: "2024-04-02",
  },
  {
    ...clothes,
    id: "linen-shirt",
    name: "Linen shirt",
    good: "shirt",
    colors: ["oat", "moss"],
    other: ["Size", ["S", "M", "L", "XL"]],
    price: "62.00",
    description: "It creases, and looks better for it.",
    facts: [["Cloth", "Linen, washed once before it is sewn"]],
    care: washCold,
    stars: [19, 7, 2, 1, 0],
    addedAt: "2025-05-12",
  },
  {
    ...clothes,
    id: "corduroy-shirt",
    name: "Corduroy shirt",
    good: "shirt",
    colors: ["clay", "navy", "ochre"],
    other: ["Size", ["S", "M", "L", "XL"]],
    price: "58.00",
    description: "Fine ribs, a soft collar, and warm on its own from October on.",
    facts: [["Cloth", "Cotton with 21 ribs for each 10 cm"]],
    care: washCold,
    stars: [9, 6, 1, 0, 0],
    never: ["ochre/XL"],
    addedAt: "2025-09-15",
  },
  {
    ...clothes,
    id: "work-shirt",
    name: "Work shirt",
    good: "shirt",
    colors: ["navy"],
    other: ["Size", ["M", "L", "XL", "XXL"]],
    price: "54.00",
    description: "Double seams and a pocket that a pencil doesn't fall out of.",
    facts: [["Cloth", "Heavy cotton twill"]],
    care: ["Wash at 60 degrees", "Tumble dry", "Iron hot"],
    stars: [22, 4, 0, 1, 0],
    addedAt: "2024-08-19",
  },
  {
    ...clothes,
    id: "everyday-shoe",
    name: "Everyday shoe",
    good: "shoe",
    colors: ["ochre", "charcoal", "clay"],
    other: ["Size", shoeSizes],
    price: "110.00",
    description: "Leather above, rubber below, and a sole that a cobbler can replace.",
    facts: [
      ["Upper", "Leather, tanned with bark"],
      ["Sole", "Natural rubber, stitched on"],
      ["Runs", "True to size"],
    ],
    care: ["Brush off the dirt when it is dry", "Wax it twice a year"],
    stars: [27, 14, 5, 3, 1],
    soldOut: ["38", "charcoal/42"],
    few: ["ochre/41"],
    addedAt: "2024-10-07",
  },
  {
    ...clothes,
    id: "walking-shoe",
    name: "Walking shoe",
    good: "shoe",
    colors: ["moss", "charcoal"],
    other: ["Size", shoeSizes],
    price: "135.00",
    description: "For a whole day on gravel. It keeps out puddles up to the laces.",
    facts: [
      ["Upper", "Nubuck with a membrane"],
      ["Runs", "Half a size small"],
    ],
    care: ["Don't dry it on a heater", "Spray it before the first walk"],
    stars: [16, 9, 4, 2, 0],
    never: ["moss/38"],
    addedAt: "2025-08-04",
  },
  {
    ...clothes,
    id: "city-bag",
    name: "City bag",
    good: "bag",
    colors: ["charcoal", "clay"],
    price: "79.00",
    was: "120.00",
    description: "Stands by itself, closes with one buckle and takes a folder without bending it.",
    facts: [
      ["Outside", "Leather"],
      ["Size", "38 by 28 by 14 cm"],
      ["Holds", "9 litres"],
    ],
    care: ["Wipe it with a damp cloth"],
    stars: [8, 5, 2, 0, 1],
    few: ["clay"],
    addedAt: "2024-11-11",
  },
  {
    ...clothes,
    id: "travel-bag",
    name: "Hand-stitched canvas travel bag with leather corners and zipped pocket",
    good: "bag",
    size: [0, 48],
    colors: ["navy", "moss"],
    price: "165.00",
    description: "Three days of clothes, flat under a seat.",
    facts: [
      ["Outside", "Waxed canvas and leather"],
      ["Holds", "32 litres"],
    ],
    care: ["Brush it dry", "Don't wash it"],
    stars: [12, 2, 1, 0, 0],
    addedAt: "2025-06-02",
  },
  {
    ...clothes,
    id: "shoulder-bag",
    name: "Small shoulder bag",
    good: "bag",
    size: [0, 22],
    colors: ["ochre", "plum"],
    price: "85.00",
    description: "For a phone, a book and an apple.",
    facts: [["Size", "22 by 18 by 7 cm"]],
    care: ["Wipe it with a damp cloth"],
    stars: [6, 6, 1, 0, 0],
    addedAt: "2025-04-14",
  },
  {
    ...clothes,
    id: "everyday-tote",
    name: "Bag for the market",
    good: "bag",
    colors: ["sand"],
    price: "42.00",
    description: "It carries ten kilos and folds flat.",
    facts: [["Holds", "18 litres"]],
    care: ["Wash at 40 degrees"],
    stars: [17, 3, 2, 1, 0],
    addedAt: "2024-05-27",
  },
  {
    id: "everyday-bowl",
    name: "Everyday bowl",
    category: "bowls",
    good: "bowl",
    size: [16, 9],
    colors: ["frost", "pine", "plum", "ochre", "white", "charcoal"],
    price: "24.00",
    description:
      "Thrown on the wheel, glazed by hand, and never quite the same twice. Frost, pine and plum are made until February.",
    facts: [
      ["Material", "Stoneware"],
      ["Size", "16 cm across, 9 cm high"],
      ["Holds", "0.7 l"],
      ["Oven", "Up to 200 degrees"],
    ],
    care: ["Fit for the dishwasher", "Fit for the microwave"],
    stars: [58, 21, 6, 2, 1],
    few: ["plum"],
    views: fiveViews,
    addedAt: "2024-02-05",
  },
  {
    id: "small-bowl",
    name: "Small bowl",
    category: "bowls",
    good: "bowl",
    size: [11, 6],
    colors: ["sand", "moss", "sky"],
    price: "18.50",
    description: "For nuts, for salt, for the keys in the hall.",
    facts: [
      ["Material", "Stoneware"],
      ["Size", "11 cm across"],
    ],
    care: ["Fit for the dishwasher"],
    stars: [31, 12, 2, 0, 0],
    soldOut: ["sky"],
    addedAt: "2024-02-05",
  },
  {
    id: "harvest-bowl",
    name: "Harvest bowl",
    category: "bowls",
    good: "bowl",
    size: [32, 11],
    colors: ["clay", "ochre"],
    price: "64.00",
    description: "Large enough for all the apples of one small tree. The next ones come in spring.",
    facts: [["Size", "32 cm across"]],
    care: handwash,
    stars: [13, 4, 0, 1, 0],
    soldOut: ["clay", "ochre"],
    addedAt: "2025-02-17",
  },
  {
    id: "mixing-bowl",
    name: "Mixing bowl",
    category: "bowls",
    good: "bowl",
    size: [28, 14],
    colors: ["white"],
    other: [
      "Size",
      [
        ["1 litre", "22.00"],
        ["2 litres", "29.00"],
        ["4 litres", "38.00"],
      ],
    ],
    price: "22.00",
    description: "It has a lip for pouring and stands still while one stirs.",
    facts: [["Material", "Stoneware"]],
    care: ["Fit for the dishwasher"],
    stars: [20, 9, 1, 0, 0],
    addedAt: "2024-09-09",
  },
  {
    id: "mug",
    name: "Stoneware mug",
    category: "bowls",
    good: "mug",
    colors: ["harbour", "white", "clay", "pine"],
    price: "16.00",
    description: "The foot is left bare, so it feels like the clay it is made of.",
    facts: [["Holds", "0.3 l"]],
    care: ["Fit for the dishwasher", "Fit for the microwave"],
    stars: [44, 15, 7, 1, 2],
    addedAt: "2024-02-05",
  },
  {
    id: "espresso-cup",
    name: "Espresso cup",
    category: "bowls",
    good: "mug",
    size: [0, 6],
    colors: ["oat", "charcoal"],
    price: "9.90",
    description: "Small, thick and warm for longer than the coffee lasts.",
    facts: [["Holds", "0.08 l"]],
    care: ["Fit for the dishwasher"],
    stars: [18, 6, 3, 0, 0],
    addedAt: "2024-06-10",
  },
  {
    id: "tall-mug",
    name: "Tall mug",
    category: "bowls",
    good: "mug",
    size: [0, 13],
    colors: ["berry"],
    price: "18.00",
    description: "For a pot's worth of tea in one go.",
    facts: [["Holds", "0.5 l"]],
    care: ["Fit for the dishwasher"],
    stars: [5, 2, 1, 0, 0],
    views: ["front"],
    addedAt: "2025-11-03",
  },
  {
    id: "serving-bowl",
    name: "Serving bowl",
    category: "bowls",
    good: "bowl",
    size: [28, 12],
    colors: ["navy", "sand"],
    price: "46.00",
    description: "For a salad that six people share.",
    facts: [["Size", "28 cm across"]],
    care: handwash,
    stars: [10, 5, 1, 1, 0],
    addedAt: "2024-10-21",
  },
  {
    id: "reading-lamp",
    name: "Reading lamp",
    category: "lamps",
    good: "lamp",
    colors: ["white", "moss", "clay", "charcoal"],
    price: "79.00",
    description:
      "One hinge, three steps of light, and a foot heavy enough to stay where it is put.",
    facts: [
      ["Weight", "1.9 kg"],
      ["Height", "48 cm"],
      ["Light", "Warm white, in three steps"],
      ["Cable", "2 m, covered in cotton"],
      ["Spare parts", "For ten years"],
    ],
    care: ["Dust it with a dry cloth"],
    stars: [36, 13, 5, 2, 2],
    views: fiveViews,
    addedAt: "2024-09-02",
  },
  {
    id: "clamp-lamp",
    name: "Lamp with a clamp",
    category: "lamps",
    good: "lamp",
    size: [0, 40],
    colors: ["charcoal", "ochre"],
    price: "64.00",
    description: "Holds on to a shelf or a table top up to five centimetres thick.",
    facts: [["Cable", "1.8 m"]],
    stars: [11, 7, 3, 1, 0],
    addedAt: "2025-01-20",
  },
  {
    id: "floor-lamp",
    name: "Floor lamp",
    category: "lamps",
    good: "lamp",
    size: [0, 130],
    colors: ["pine"],
    price: "148.00",
    description: "It leans over the armchair and leaves the rest of the room alone.",
    facts: [["Height", "142 cm"]],
    stars: [7, 3, 1, 0, 0],
    addedAt: "2025-10-13",
  },
  {
    id: "bedside-lamp",
    name: "Bedside lamp",
    category: "lamps",
    good: "lamp",
    size: [0, 32],
    colors: ["plum", "sky", "oat"],
    price: "52.00",
    description: "Dims to the light of one candle.",
    facts: [["Height", "31 cm"]],
    stars: [23, 9, 2, 1, 1],
    few: ["sky"],
    addedAt: "2024-12-02",
  },
  {
    id: "workbench-lamp",
    name: "Workbench lamp",
    category: "lamps",
    good: "lamp",
    size: [0, 60],
    colors: ["harbour"],
    price: "95.00",
    description: "White light for threading needles and reading small print.",
    facts: [["Light", "Cool white"]],
    stars: [4, 4, 1, 0, 0],
    addedAt: "2025-07-07",
  },
  {
    id: "wool-blanket",
    name: "Wool blanket",
    category: "linen",
    good: "blanket",
    colors: ["berry", "moss", "charcoal"],
    price: "59.00",
    description: "Woven from wool that would have been thrown away, and heavy enough to stay on.",
    facts: [
      ["Material", "Recycled wool"],
      ["Size", "130 by 190 cm"],
      ["Weight", "1.1 kg"],
    ],
    care: ["Air it instead of washing it", "Wash cold by hand if it must be"],
    stars: [29, 8, 3, 1, 0],
    addedAt: "2024-10-07",
  },
  {
    id: "cotton-blanket",
    name: "Cotton blanket",
    category: "linen",
    good: "blanket",
    size: [0, 18],
    colors: ["sky", "ochre"],
    price: "42.00",
    description: "For the nights in June.",
    facts: [["Size", "140 by 200 cm"]],
    care: ["Wash at 40 degrees", "Tumble dry low"],
    stars: [15, 6, 2, 0, 0],
    addedAt: "2025-05-05",
  },
  {
    id: "picnic-blanket",
    name: "Picnic blanket",
    category: "linen",
    good: "blanket",
    colors: ["fern"],
    price: "38.00",
    description: "Dry below, soft above, and it rolls up around the bread.",
    facts: [["Size", "150 by 200 cm"]],
    care: ["Wash at 30 degrees"],
    stars: [9, 5, 2, 1, 0],
    addedAt: "2025-04-28",
  },
  {
    id: "linen-towels",
    name: "Three linen towels",
    category: "linen",
    good: "blanket",
    size: [0, 10],
    colors: ["oat", "frost"],
    price: "27.00",
    description: "They dry glasses without leaving anything behind.",
    facts: [["Size", "50 by 70 cm each"]],
    care: ["Wash at 60 degrees"],
    stars: [33, 7, 1, 0, 0],
    addedAt: "2024-03-18",
  },
  {
    id: "tablecloth",
    name: "Linen tablecloth",
    category: "linen",
    good: "blanket",
    size: [0, 8],
    colors: ["white", "clay"],
    other: [
      "Size",
      [
        ["140 by 200 cm", "69.00"],
        ["140 by 280 cm", "89.00"],
      ],
    ],
    price: "69.00",
    description: "Washed before it is hemmed, so it keeps its size.",
    facts: [["Material", "Linen"]],
    care: ["Wash at 60 degrees", "Iron it damp"],
    stars: [12, 4, 1, 0, 1],
    addedAt: "2024-03-18",
  },
  {
    id: "dining-chair",
    name: "Dining chair",
    category: "chairs",
    good: "chair",
    colors: ["charcoal", "moss", "oat"],
    price: "145.00",
    description: "Oak that is oiled and not painted, with a seat for long evenings.",
    facts: [
      ["Frame", "Oak"],
      ["Seat", "46 cm high"],
      ["Holds", "130 kg"],
    ],
    care: ["Oil it once a year"],
    stars: [21, 10, 2, 1, 0],
    addedAt: "2024-07-15",
  },
  {
    id: "kitchen-chair",
    name: "Kitchen chair",
    category: "chairs",
    good: "chair",
    colors: ["clay"],
    price: "120.00",
    description: "The cover comes off with four screws and can be wiped.",
    facts: [["Seat", "45 cm high"]],
    care: ["Wipe it with a damp cloth"],
    stars: [8, 6, 3, 0, 0],
    addedAt: "2025-01-27",
  },
  {
    id: "armchair",
    name: "Armchair",
    category: "chairs",
    good: "chair",
    size: [0, 92],
    colors: ["ochre", "navy"],
    price: "640.00",
    description: "Built for one person and a cat. It is made to order in six weeks.",
    facts: [
      ["Frame", "Ash"],
      ["Cover", "Wool, can be taken off"],
      ["Weight", "19 kg"],
    ],
    care: ["Brush it", "Dry clean the cover"],
    stars: [5, 1, 0, 0, 0],
    few: ["navy"],
    addedAt: "2025-08-25",
  },
  {
    id: "child-chair",
    name: "Child's chair",
    category: "chairs",
    good: "chair",
    size: [0, 56],
    colors: ["fern", "berry"],
    price: "78.00",
    description: "From three years on, and strong enough for a grown-up who has to join in.",
    facts: [["Seat", "30 cm high"]],
    care: ["Wipe it with a damp cloth"],
    stars: [14, 3, 1, 0, 0],
    addedAt: "2024-11-25",
  },
  {
    ...food,
    id: "country-loaf",
    name: "Country loaf",
    good: "bread",
    colors: ["oat"],
    price: "6.90",
    description: "Wheat and rye, left to rise for a night.",
    facts: [
      ["Weight", "1 kg"],
      ["Contains", "Wheat, rye"],
    ],
    stars: [47, 11, 2, 0, 1],
    addedAt: "2024-01-08",
    unit: { price: "6.90", unit: "kilogram", size: 1 },
  },
  {
    ...food,
    id: "rye-bread",
    name: "Rye bread with seeds",
    good: "bread",
    colors: ["harbour"],
    price: "5.20",
    description: "Dark, damp and better on the third day.",
    facts: [
      ["Weight", "750 g"],
      ["Contains", "Rye, sesame"],
    ],
    stars: [19, 8, 4, 1, 0],
    addedAt: "2024-01-08",
    unit: { price: "6.93", unit: "kilogram", size: 0.75 },
  },
  {
    ...food,
    id: "plums",
    name: "Plums",
    good: "fruit",
    colors: ["plum"],
    price: "3.80",
    description: "From three trees behind the house, while there are any.",
    facts: [["Weight", "1 kg"]],
    stars: [8, 2, 1, 0, 0],
    few: ["plum"],
    addedAt: "2025-09-08",
    unit: { price: "3.80", unit: "kilogram", size: 1 },
  },
  {
    ...food,
    id: "cooking-apples",
    name: "Cooking apples",
    good: "fruit",
    colors: ["apple"],
    price: "4.60",
    description: "Sour ones that fall apart in the pan, as they should.",
    facts: [["Weight", "2 kg"]],
    stars: [12, 5, 0, 0, 0],
    addedAt: "2025-10-01",
    unit: { price: "2.30", unit: "kilogram", size: 2 },
  },
  {
    ...food,
    id: "pumpkin-soup",
    name: "Pumpkin soup in a jar",
    good: "dish",
    colors: ["pumpkin"],
    price: "8.50",
    description: "Warm it slowly. It is enough for two, or for one who is hungry.",
    facts: [
      ["Holds", "0.5 l"],
      ["Contains", "Celery, milk"],
    ],
    stars: [16, 4, 2, 1, 0],
    addedAt: "2025-10-20",
    unit: { price: "17.00", unit: "liter", size: 0.5 },
  },
  {
    ...food,
    id: "soup-book",
    name: "A Pot on the Stove",
    good: "book",
    colors: ["pumpkin"],
    price: "28.00",
    description: "Fifty-two soups, one for each week, by the people who cook them.",
    facts: [
      ["Pages", "216"],
      ["Language", "English"],
    ],
    stars: [24, 7, 1, 1, 0],
    addedAt: "2024-10-14",
  },
  {
    ...food,
    id: "bread-book",
    name: "Flour, Water, Sunday",
    good: "book",
    colors: ["harbour"],
    price: "24.00",
    description: "Twelve loaves, each explained until it works.",
    facts: [
      ["Pages", "148"],
      ["Language", "English"],
    ],
    stars: [17, 5, 2, 0, 0],
    addedAt: "2025-02-03",
  },
  {
    id: "large-plant",
    name: "Large-leaved plant",
    category: "garden",
    good: "plant",
    colors: ["white", "clay"],
    price: "58.00",
    description: "It forgives two weeks without water. The pot is included.",
    facts: [
      ["Height", "About 52 cm with its pot"],
      ["Light", "Bright, without midday sun"],
    ],
    care: ["Water it when the soil is dry"],
    stars: [13, 6, 4, 2, 1],
    addedAt: "2025-03-24",
  },
  {
    id: "herb-pot",
    name: "Pot for herbs",
    category: "garden",
    good: "plant",
    size: [14, 30],
    colors: ["harbour", "ochre", "pine"],
    price: "12.00",
    description: "With a hole at the bottom and a saucer below it.",
    facts: [["Size", "14 cm across"]],
    stars: [22, 9, 1, 0, 0],
    addedAt: "2024-03-04",
  },
  {
    id: "balcony-pot",
    name: "Pot for the balcony",
    category: "garden",
    good: "plant",
    size: [30, 44],
    colors: ["charcoal"],
    price: "34.00",
    description: "Stays outside in the frost and doesn't crack.",
    facts: [["Size", "30 cm across"]],
    stars: [6, 4, 1, 1, 0],
    addedAt: "2024-03-04",
  },
  {
    id: "drinking-bottle",
    name: "Drinking bottle",
    category: "garden",
    good: "bottle",
    colors: ["harbour", "fern", "charcoal", "white"],
    price: "26.00",
    description: "Cold for a day, hot for half of one, and it doesn't drip in the bag.",
    facts: [
      ["Material", "Steel"],
      ["Holds", "0.6 l"],
    ],
    care: ["Wash it by hand", "Leave it open to dry"],
    stars: [38, 16, 5, 3, 2],
    addedAt: "2024-05-06",
  },
  {
    id: "town-bicycle",
    name: "Town bicycle",
    maker: "Aldermoss",
    category: "garden",
    good: "bicycle",
    colors: ["fern", "navy"],
    other: ["Frame", ["52 cm", "56 cm"]],
    price: "690.00",
    description: "Seven gears inside the hub, so there is nothing to catch a trouser leg.",
    facts: [
      ["Frame", "Steel"],
      ["Weight", "13.8 kg"],
      ["Gears", "Seven"],
    ],
    care: ["Oil the chain each month", "A first check after 300 km is free"],
    stars: [9, 3, 0, 1, 0],
    few: ["navy/56 cm"],
    views: fiveViews,
    addedAt: "2025-04-07",
  },
];

/** Forty-eight goods of seven departments. */
export const sampleProducts: readonly ShopProduct[] = /* @__PURE__ */ rows().map(product);

const home: Address = {
  name: "Ida",
  line1: "Quittengasse 14/6",
  postalCode: "1070",
  city: "Wien",
  country: "AT",
};
const office: Address = {
  name: "Ida",
  company: "Studio Varrow",
  line1: "Am alten Speicher 3",
  line2: "2nd floor, ring twice",
  postalCode: "1020",
  city: "Wien",
  country: "AT",
};
const parents: Address = {
  name: "Noor and Emmet",
  line1: "Rosehill Cottage",
  line2: "Ballyfennick",
  city: "Ennis",
  region: "Co. Clare",
  country: "IE",
};

/** Ida's three. Her parents' has no postcode, as many in Ireland are still written. */
export const sampleAddresses: readonly ShopSavedAddress[] = [
  { id: "home", label: "Home", address: home, usual: true },
  { id: "office", label: "Work", address: office },
  { id: "parents", label: "My parents", address: parents },
];

/** The invented shop whose pages the samples are. */
export const sampleShop: ShopSettings = {
  name: "Pellwick",
  email: "hello@example.com",
  phone: "+44 1632 960 014",
  country: "AT",
  currency: "EUR",
  locale: "en-GB",
  timeZone: "Europe/Vienna",
  departments: /* @__PURE__ */ (
    [
      ["bowls", "Bowls and mugs", "bowl", "pine"],
      ["lamps", "Lamps", "lamp", "clay"],
      ["linen", "Blankets and linen", "blanket", "berry"],
      ["chairs", "Chairs", "chair", "moss"],
      ["kitchen", "From the kitchen", "bread", "oat"],
      ["garden", "Garden and outdoors", "plant", "white"],
      ["clothes", "Clothes, shoes and bags", "coat", "harbour"],
    ] as const
  ).map(([id, name, good, color]) => ({
    id,
    name,
    picture: { good, view: "in-use", color: colors[color][1], alt: name },
  })),
  delivery: [
    { id: "standard", label: "Standard", price: "5.90", days: [1, 3] },
    { id: "express", label: "Before noon on the next working day", price: "12.50", days: [1, 1] },
    { id: "pickup", label: "Collect it from the shop", price: "0.00", days: [1, 2] },
  ],
  freeDeliveryFrom: "60.00",
  returnDays: 60,
};

type Choice = readonly [
  variantId: string,
  quantity?: number,
  own?: Pick<Partial<ShopOrderLine>, "price" | "was" | "notReturnable">,
];

/** A line for a variant, by its id. An unknown one stops the tests, not a page. */
function lineOf([variantId, quantity = 1, own]: Choice, at: number): ShopOrderLine {
  const product = sampleProducts.find(({ variants }) =>
    variants.some(({ id }) => id === variantId),
  );
  const variant = product?.variants.find(({ id }) => id === variantId);
  if (!product || !variant) throw new Error(`Shop Data has no "${variantId}".`);
  const price = own?.price ?? variant.price;
  const labels = product.options.map(({ name, values }) => {
    const chosen = variant.options[name] ?? "";
    return [name, values.find(({ value }) => value === chosen)?.label ?? chosen] as const;
  });
  return {
    id: `line-${at + 1}`,
    productId: product.id,
    variantId,
    name: product.name,
    options: Object.fromEntries(labels),
    picture: productPhotos(product, variant.options)[0] as ShopPhoto,
    quantity,
    price,
    ...(variant.was ? { was: variant.was } : undefined),
    total: multiplyMoney(price, quantity, "EUR"),
    taxRate: product.taxRate,
    ...own,
  };
}

/** Takes the discount off each rate by its share, puts the delivery to the higher one, and adds up. */
function amountsOf(
  lines: readonly ShopOrderLine[],
  shipping: string,
  discount?: ShopAmounts["discount"],
): ShopAmounts {
  const currency = "EUR";
  const rates = [...new Set(lines.map(({ taxRate }) => taxRate))].sort((a, b) => b - a);
  const goods = rates.map((rate) =>
    sumMoney(
      lines.filter(({ taxRate }) => taxRate === rate).map(({ total }) => total),
      currency,
    ),
  );
  const less = splitMoney(discount?.amount ?? "0", goods, currency);
  const taxes = rates.map((rate, at) => {
    const gross = fromMinor(
      toMinor(goods[at] as string, currency) -
        toMinor(less[at] as string, currency) +
        (at === 0 ? toMinor(shipping, currency) : 0),
      currency,
    );
    return { rate, gross, tax: taxIn(gross, rate, currency) };
  });
  return {
    goods: sumMoney(goods, currency),
    ...(discount ? { discount } : undefined),
    shipping,
    total: sumMoney(
      taxes.map(({ gross }) => gross),
      currency,
    ),
    taxes,
  };
}

const ida = { name: "Ida", email: "ida@example.com" };
const card = { kind: "card", label: "Card", last4: "4021" } as const;
const invoice = { kind: "invoice", label: "Invoice, 14 days" } as const;
const bank = { kind: "bank", label: "Bank transfer" } as const;

interface OrderRow {
  number: string;
  shop?: string | undefined;
  placedAt: ShopMoment;
  status?: ShopOrderStatus | undefined;
  choices: readonly Choice[];
  shipping?: string | undefined;
  discount?: ShopAmounts["discount"] | undefined;
  payment?: ShopOrder["payment"] | undefined;
  customer?: ShopOrder["customer"] | undefined;
  to?: Address | undefined;
  /** The day it came, for an order in one parcel that has nothing else to tell. */
  cameOn?: PlainDate | undefined;
  /** What parts it is sent in, by the places of the lines. */
  shipments?:
    | readonly (Omit<ShopShipment, "id" | "lines"> & { of: readonly number[] })[]
    | undefined;
  returns?: ShopOrder["returns"] | undefined;
  pickup?: ShopOrder["pickup"] | undefined;
  arrives?: PlainDate | undefined;
}

function orderOf(row: OrderRow): ShopOrder {
  const { number, placedAt, cameOn, to = home, customer = ida } = row;
  const lines = row.choices.map(lineOf);
  const shipments =
    row.shipments ??
    (cameOn
      ? [
          {
            of: lines.map((_, at) => at),
            status: "delivered" as const,
            carrier: "Fennpost",
            trackingNumber: `FP ${number} 01 AT`,
            arrives: cameOn,
            // Vienna is an hour ahead in winter and two from the end of March to the end of October.
            events: [
              {
                at: `${cameOn}T11:20:00${cameOn.slice(5) > "03-30" && cameOn.slice(5) < "10-25" ? "+02:00" : "+01:00"}`,
                label: "Delivered",
                place: to.city,
              },
            ],
          },
        ]
      : []);
  const delivered = shipments.length > 0 && shipments.every(({ status }) => status === "delivered");
  const last = shipments
    .map(({ arrives = "" }) => arrives)
    .sort()
    .at(-1);
  return {
    number,
    shop: row.shop ?? "Pellwick",
    placedAt,
    status: row.status ?? "delivered",
    customer,
    lines,
    shipments: shipments.map(({ of, ...shipment }, at) => ({
      ...shipment,
      id: `${number}-${at + 1}`,
      lines: of.map((place) => {
        const { id, quantity } = lines[place] as ShopOrderLine;
        return { lineId: id, quantity };
      }),
    })),
    ...(row.returns ? { returns: row.returns } : undefined),
    currency: "EUR",
    amounts: amountsOf(lines, row.shipping ?? "0.00", row.discount),
    payment: row.payment ?? card,
    addresses: { delivery: to, billing: customer === ida ? home : to },
    ...(row.pickup ? { pickup: row.pickup } : undefined),
    ...(row.arrives ? { arrives: row.arrives } : undefined),
    ...(delivered && last ? { returnBy: addDays(last, sampleShop.returnDays) } : undefined),
  };
}

const orderRows: readonly OrderRow[] = [
  {
    number: "5307",
    placedAt: "2026-01-12T14:02:00+01:00",
    status: "placed",
    customer: { name: "Ravi", email: "ravi@example.com", guest: true },
    to: {
      name: "Ravi",
      line1: "Haselnussweg 9",
      postalCode: "5020",
      city: "Salzburg",
      country: "AT",
    },
    choices: [["small-bowl-sand"], ["wool-blanket-moss"], ["espresso-cup-charcoal"]],
    arrives: "2026-01-13",
  },
  {
    number: "5306",
    placedAt: "2026-01-08T19:21:00+01:00",
    status: "shipped",
    choices: [["everyday-bowl-pine", 2], ["soup-book"], ["reading-lamp-white"]],
    discount: { label: "Winter glazes", amount: "10.00" },
    shipments: [
      {
        of: [0, 1],
        status: "delivered",
        carrier: "Fennpost",
        trackingNumber: "FP 5306 01 AT",
        arrives: "2026-01-12",
        events: [
          {
            at: "2026-01-12T10:42:00+01:00",
            label: "Left with a neighbour, Tomas at number 14/8",
            place: "Wien",
          },
          { at: "2026-01-12T07:55:00+01:00", label: "Out for delivery", place: "Wien" },
          { at: "2026-01-09T16:30:00+01:00", label: "Handed to Fennpost", place: "Linz" },
        ],
      },
      {
        // It comes from the lamp's maker, so its first events are an hour behind.
        of: [2],
        status: "shipped",
        carrier: "Fennpost",
        trackingNumber: "FP 5306 02 PT",
        arrives: "2026-01-13",
        window: ["13:00", "15:00"],
        events: [
          { at: "2026-01-12T06:35:00+01:00", label: "Arrived in the country", place: "Wien" },
          { at: "2026-01-10T21:10:00+00:00", label: "On its way", place: "Porto" },
          { at: "2026-01-09T15:45:00+00:00", label: "Handed to Fennpost", place: "Braga" },
        ],
      },
    ],
  },
  {
    number: "5301",
    placedAt: "2026-01-07T12:10:00+01:00",
    status: "ready-for-pickup",
    choices: [["dining-chair-moss", 2]],
    pickup: {
      name: "Pellwick, the shop",
      address: {
        company: "Pellwick",
        line1: "Töpferhof 2",
        postalCode: "1060",
        city: "Wien",
        country: "AT",
      },
      until: "2026-01-21",
    },
  },
  {
    number: "5297",
    placedAt: "2026-01-05T08:45:00+01:00",
    cameOn: "2026-01-10",
    choices: [["linen-towels-oat"], ["mug-harbour"]],
    shipping: "5.90",
  },
  {
    number: "5288",
    shop: "Marlowick",
    placedAt: "2025-12-15T20:32:00+01:00",
    cameOn: "2025-12-19",
    choices: [
      ["rain-coat-moss-m"],
      ["shirt-sky-m"],
      ["everyday-shoe-ochre-39"],
      [
        "city-bag-charcoal",
        1,
        { notReturnable: "Sale goods can be exchanged in the shop, not sent back." },
      ],
    ],
    returns: [
      {
        id: "R-5288-1",
        lines: [{ lineId: "line-2", quantity: 1 }],
        status: "refunded",
        reason: "Too small",
        requestedAt: "2025-12-22T09:14:00+01:00",
        refund: "48.00",
      },
    ],
  },
  {
    number: "5260",
    placedAt: "2025-11-24T22:05:00+01:00",
    status: "cancelled",
    choices: [["floor-lamp"]],
    payment: bank,
  },
  {
    number: "5214",
    placedAt: "2025-10-20T17:38:00+02:00",
    cameOn: "2025-10-23",
    choices: [["country-loaf"], ["cooking-apples", 2], ["bread-book"]],
    shipping: "5.90",
  },
  {
    number: "5169",
    placedAt: "2025-08-31T11:02:00+02:00",
    cameOn: "2025-09-04",
    choices: [["picnic-blanket"], ["drinking-bottle-fern", 2]],
  },
  {
    number: "5120",
    shop: "Marlowick",
    placedAt: "2025-05-18T15:20:00+02:00",
    cameOn: "2025-05-21",
    choices: [["linen-shirt-oat-m", 2]],
    payment: invoice,
  },
  {
    number: "5077",
    placedAt: "2025-03-02T18:47:00+01:00",
    cameOn: "2025-03-06",
    choices: [["bedside-lamp-plum", 1, { price: "49.00" }], ["wool-blanket-berry"]],
  },
  {
    number: "5031",
    placedAt: "2024-12-08T21:16:00+01:00",
    cameOn: "2024-12-12",
    choices: [["mug-white", 6]],
    to: parents,
    shipping: "14.00",
  },
  {
    number: "4986",
    shop: "Marlowick",
    placedAt: "2024-10-19T10:05:00+02:00",
    cameOn: "2024-10-23",
    choices: [["everyday-shoe-charcoal-39", 1, { price: "105.00" }]],
  },
  {
    number: "4912",
    placedAt: "2024-07-22T13:51:00+02:00",
    cameOn: "2024-07-26",
    choices: [["dining-chair-moss", 4, { price: "139.00" }]],
    payment: bank,
  },
  {
    number: "4867",
    placedAt: "2024-05-13T09:30:00+02:00",
    cameOn: "2024-05-16",
    choices: [["herb-pot-ochre", 3], ["drinking-bottle-harbour"]],
    to: office,
  },
  {
    number: "4803",
    placedAt: "2024-02-11T16:24:00+01:00",
    cameOn: "2024-02-15",
    choices: [["everyday-bowl-white", 4, { price: "22.00" }], ["small-bowl-moss"]],
  },
];

/** Fifteen orders of two years, the newest first: fourteen of Ida's, and 5307 by a guest. */
export const sampleOrders: readonly ShopOrder[] = /* @__PURE__ */ orderRows.map(orderOf);

/** A picture that somebody took of their own. */
const photo = (
  good: SampleGoodName,
  view: SampleGoodView,
  color: ColorName,
  alt: string,
): ShopPhoto => ({ good, view, color: colors[color][1], alt });

/** Some of the reviews that the goods count, the newest first for each of them. */
export const sampleReviews: readonly ShopReview[] = /* @__PURE__ */ (() => [
  {
    id: "review-1",
    productId: "rain-coat",
    rating: 5,
    title: "Dry after an hour in the hills",
    text: "I bought it for walking the dog and ended up wearing it to work. It rained sideways for an hour and only my trousers were wet. The sleeves are long enough for once.",
    lang: "en",
    author: "Marta",
    date: "2026-01-06",
    facts: [
      { label: "Size bought", value: "M" },
      { label: "Height", value: "172 cm" },
      { label: "Fit", value: "As expected" },
    ],
    photos: [
      photo("coat", "in-use", "moss", "The coat on Marta's hook in the hall"),
      photo("coat", "detail", "moss", "The coat's collar and its first buttons, close up"),
    ],
    helpful: 31,
    verified: true,
  },
  {
    id: "review-2",
    productId: "rain-coat",
    rating: 1,
    title: "A button came off in the first week",
    text: "The top button came off after four days, and the spare one inside has another colour. For this price I expect the buttons to be sewn on properly.",
    lang: "en",
    author: "Jonas",
    date: "2025-12-29",
    facts: [{ label: "Size bought", value: "L" }],
    photos: [photo("coat", "front", "pine", "The coat with its row of buttons, from the front")],
    helpful: 18,
    verified: true,
    reply: {
      author: "Marlowick",
      date: "2025-12-30",
      text: "That shouldn't happen. We've sent you two buttons in the right colour today, and the repair is free if you'd rather bring it in.",
    },
  },
  {
    id: "review-3",
    productId: "rain-coat",
    rating: 5,
    title: "Hält dicht und sieht gut aus",
    text: "Seit Oktober jeden Tag auf dem Rad getragen. Die Kapuze fehlt mir nicht, der Kragen reicht. Eine Nummer kleiner bestellen, wenn kein Pullover darunter soll.",
    lang: "de",
    author: "Katrin",
    date: "2025-12-14",
    facts: [
      { label: "Size bought", value: "S" },
      { label: "Height", value: "168 cm" },
    ],
    photos: [photo("coat", "back", "harbour", "The coat from the back")],
    helpful: 12,
    verified: true,
  },
  {
    id: "review-4",
    productId: "rain-coat",
    rating: 4,
    title: "Good coat, small pockets",
    text: "Warm, light and quiet when you move. My phone fits into the pocket, my phone and my keys don't.",
    lang: "en",
    author: "Abena",
    date: "2025-11-30",
    facts: [
      { label: "Size bought", value: "M" },
      { label: "Fit", value: "Roomy" },
    ],
    photos: [photo("coat", "in-scale", "fern", "The coat beside Abena's front door")],
    helpful: 9,
    verified: true,
  },
  {
    id: "review-5",
    productId: "rain-coat",
    rating: 3,
    text: "It does what it says. The colour is greyer than in the pictures.",
    lang: "en",
    author: "Pieter",
    date: "2025-11-11",
    facts: [{ label: "Size bought", value: "XL" }],
    photos: [photo("coat", "front", "moss", "The whole coat on a hanger, from the front")],
    helpful: 6,
    verified: true,
  },
  {
    id: "review-6",
    productId: "rain-coat",
    rating: 1,
    title: "Never came",
    text: "It was left somewhere in the building and nobody knows where. This is about the parcel and not about the coat.",
    lang: "en",
    author: "Leonie",
    date: "2025-10-27",
    facts: [],
    photos: [],
    helpful: 2,
    verified: true,
  },
  {
    id: "review-7",
    productId: "rain-coat",
    rating: 5,
    text: "Perfect.",
    lang: "en",
    author: "Ollie",
    date: "2025-10-09",
    facts: [],
    photos: [],
    helpful: 0,
    verified: false,
  },
  {
    id: "review-8",
    productId: "everyday-bowl",
    rating: 5,
    title: "We eat everything out of them now",
    text: "Bought two to try, then four more. Each one is a little different, which my daughter uses to tell hers from ours.",
    lang: "en",
    author: "Ines",
    date: "2025-12-20",
    facts: [{ label: "Colour bought", value: "Ochre" }],
    photos: [photo("bowl", "in-use", "ochre", "One of the bowls on Ines's table")],
    helpful: 14,
    verified: true,
  },
  {
    id: "review-9",
    productId: "everyday-bowl",
    rating: 2,
    title: "One came with a crack",
    text: "A hairline crack from the rim to the foot. The new one came within the week, so two stars and not one.",
    lang: "en",
    author: "Samir",
    date: "2025-11-18",
    facts: [{ label: "Colour bought", value: "Pine" }],
    photos: [],
    helpful: 7,
    verified: true,
  },
  {
    id: "review-10",
    productId: "reading-lamp",
    rating: 5,
    title: "Stays where I put it",
    text: "My last lamp sank a little every evening. This one doesn't. The lowest step is dark enough not to wake anybody.",
    lang: "en",
    author: "Ewa",
    date: "2025-12-03",
    facts: [{ label: "Used for", value: "Reading in bed" }],
    photos: [],
    helpful: 21,
    verified: true,
  },
  {
    id: "review-11",
    productId: "reading-lamp",
    rating: 3,
    text: "Lovely light. The switch is on the cable, so I have to look for it in the dark.",
    lang: "en",
    author: "Bram",
    date: "2025-10-15",
    facts: [{ label: "Used for", value: "Bedside" }],
    photos: [],
    helpful: 11,
    verified: true,
  },
  {
    id: "review-12",
    productId: "everyday-shoe",
    rating: 4,
    title: "Stiff for a week, then very good",
    text: "The first days were hard work. After that I forgot that I had them on, which is all I ask of a shoe.",
    lang: "en",
    author: "Yara",
    date: "2025-12-09",
    facts: [
      { label: "Size bought", value: "39" },
      { label: "Runs", value: "True to size" },
    ],
    photos: [],
    helpful: 16,
    verified: true,
  },
])();

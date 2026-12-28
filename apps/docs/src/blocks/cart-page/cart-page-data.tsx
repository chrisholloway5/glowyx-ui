import {
  type CartItem,
  type ChosenOptions,
  type GiftWrap,
  type PaymentKind,
  productPhotos,
  SampleGood,
  sampleProducts,
} from "glowyx-ui";

/** A line of the cart, with what this page says of it besides. */
export interface CartPageItem extends CartItem {
  /** What one cost when it was put in. When that has changed, the line says so. */
  priceThen?: string | undefined;
  /** In per cent. The prices include it. */
  taxRate?: number | undefined;
}

/** A discount in per cent, and the sum of goods that it needs. */
export interface CartPageDiscount {
  code: string;
  percent: number;
  least?: string | undefined;
}

/** What it costs to send, or `null` while nobody knows where to. */
export interface CartPageDelivery {
  label: string;
  price: string;
  /** From this sum on it costs nothing. */
  freeFrom?: string | undefined;
}

/** What people read, by the names of the props. */
export const text = {
  title: "Your cart",
  note: "This is all there is to pay. Nothing is added later.",
};

/** A line for one kind of a sample product. Yours come from your shop system. */
const line = (
  productId: string,
  options: ChosenOptions,
  quantity: number,
  own?: Partial<CartPageItem>,
): CartPageItem[] =>
  sampleProducts
    .filter(({ id }) => id === productId)
    .flatMap((product) => {
      const variant = product.variants.find((one) =>
        Object.entries(options).every(([name, value]) => one.options[name] === value),
      );
      if (!variant) return [];
      const [photo] = productPhotos(product, variant.options);
      return {
        id: variant.id,
        name: product.name,
        quantity,
        price: variant.price,
        was: variant.was,
        max: variant.stock || undefined,
        href: `/goods/${product.slug}`,
        options: Object.fromEntries(
          product.options.map(({ name, values }) => {
            const chosen = variant.options[name] ?? "";
            return [name, values.find(({ value }) => value === chosen)?.label ?? chosen];
          }),
        ),
        // Yours is the address of a photograph.
        image: photo?.good && (
          <SampleGood good={photo.good} view={photo.view} color={photo.color} label="" />
        ),
        taxRate: product.taxRate,
        ...own,
      };
    });

export const items: readonly CartPageItem[] = [
  ...line("small-bowl", { Colour: "sand" }, 2),
  ...line("herb-pot", { Colour: "ochre" }, 1, { priceThen: "14.00" }),
  ...line("harvest-bowl", { Colour: "clay" }, 1, {
    unavailable: true,
    note: "Sold out since you put it in",
    noteTone: "warning",
  }),
];

/** What people keep for another day. It isn't counted. */
export const saved: readonly CartPageItem[] = line("reading-lamp", { Colour: "clay" }, 1);

export const delivery: CartPageDelivery | null = {
  label: "Delivery to Austria",
  price: "5.90",
  freeFrom: "60.00",
};

/** Only for trying the page out. Yours are checked on your server, where nobody can read them. */
export const sampleCodes: readonly CartPageDiscount[] = [
  { code: "WINTER", percent: 10, least: "40.00" },
];

/** What a gift can be wrapped in. `null` leaves gifts out. */
export const wraps: readonly GiftWrap[] | null = [
  { id: "paper", label: "Brown paper with a ribbon", price: "2.50" },
];

export const checkout = { label: "Go to checkout", href: "/checkout" };

/** Where people go on from an empty cart. */
export const onward = { label: "See what is new", href: "/goods" };

/** What people can pay with. The marks are neutral, as the real ones belong to their owners. */
export const payments: readonly { kind: PaymentKind; label: string }[] = [
  { kind: "card", label: "Card" },
  { kind: "bank", label: "Bank transfer" },
  { kind: "wallet", label: "Wallet" },
  { kind: "invoice", label: "Invoice" },
];

/** One line on what happens if it isn't right. `null` leaves it out. */
export const returns: { label: string; href: string } | null = {
  label: "Send it back within 60 days, free of charge",
  href: "/delivery-and-returns",
};

export const currency = "EUR";
export const locale = "en-IE";

const pieces = (count: number) => (count === 1 ? "1 item" : `${count} items`);

export const labels = {
  save: "Save for later",
  saveName: (name: string) => `Save for later, ${name}`,
  /** At a line whose price isn't what it was. */
  cheaper: (difference: string) => `${difference} less than when you put it in`,
  dearer: (difference: string) => `${difference} more than when you put it in`,
  /** Above the list. */
  changed: (count: number) =>
    count === 1
      ? "One thing has changed since you were here. It says so below."
      : `${count} things have changed since you were here. They say so below.`,
  goods: "Goods",
  saving: (codes: string) => `Discount, ${codes}`,
  deliveryUnknown: "Delivery",
  /** Below the total while nobody knows where to. */
  deliveryLater: "Delivery is added once we know where it goes.",
  coupon: "Discount code",
  codeRefused: "We don't know this code.",
  /** Below a code that counts from a sum on. */
  codeFrom: (sum: string) => `Counts from ${sum} on`,
  codeLabel: (percent: number) => `${percent}% off`,
  payments: "You can pay with",
  cart: {
    title: "Your cart",
    count: pieces,
    region: (count: number | undefined) =>
      count === undefined ? "Things in it" : `Things in it, ${pieces(count)}`,
    total: "Total",
    empty: "There is nothing in it yet",
    emptyHint: "What you put in stays here for 30 days.",
    loading: "One moment",
    failed: "Your cart couldn't be loaded.",
    retry: "Try again",
    notSaved: "That wasn't saved. It is as it was before.",
    notRestored: (name: string) => `${name} couldn't be put back`,
    saved: "Saved for later",
    moveToCart: "Put it in the cart",
    moveToCartName: (name: string) => `Put it in the cart, ${name}`,
    saidChange: (changes: readonly { name: string; quantity: number }[], total: string) =>
      `${changes.map(({ name, quantity }) => `${name}, ${quantity}. `).join("")}Total ${total}`,
    saidFailure: (name: string, total: string) => `${name} wasn't saved. Total ${total}`,
    saidElsewhere: (count: number, total: string) =>
      `Your cart has changed: ${pieces(count)}, total ${total}`,
    line: {
      remove: "Remove",
      removeName: (name: string) => `Remove ${name}`,
      removed: (name: string) => `${name} is taken out`,
      undo: "Undo",
      undoName: (name: string) => `Undo, put ${name} back`,
      restored: (name: string) => `${name} is back in the cart`,
      quantity: (quantity: string) => `Quantity ${quantity}`,
      each: (price: string) => `${price} each`,
      notCounted: "Not counted",
      warning: "Please note:",
      error: "That went wrong:",
    },
    quantity: {
      quantity: (item: string | undefined) => (item ? `How many, ${item}` : "How many"),
      increase: (item: string | undefined) => `One more${item ? `, ${item}` : ""}`,
      decrease: (item: string | undefined) => `One less${item ? `, ${item}` : ""}`,
      remove: (item: string | undefined) => `Remove${item ? ` ${item}` : ""}`,
      add: (item: string | undefined) => `Add${item ? ` ${item}` : ""}`,
      max: (max: string) => `We have ${max} of it`,
      min: (min: string) => `At least ${min}`,
    },
  },
  meter: {
    goal: "free delivery",
    from: (goal: string, at: string) => `${at} and more: ${goal}`,
    missing: (missing: string, goal: string) => `${missing} to ${goal}`,
    reached: () => "Delivery is free",
  },
  summary: {
    title: "What it comes to",
    total: "Total",
    estimatedTotal: "Total without delivery",
    pending: "Told once we know where to",
    free: "Free",
    tax: (tax: string) => `Including ${tax} tax`,
  },
  codes: {
    open: "Add a discount code",
    apply: "Use it",
    empty: "Type a code first.",
    unknown: "We don't know this code.",
    failed: "We couldn't check the code. Try again.",
    present: (code: string) => `${code} counts already.`,
    remove: (code: string) => `Take ${code} off`,
    applied: (code: string, saving: string) => `${code} counts, you save ${saving}`,
    removed: (code: string) => `${code} is taken off`,
    list: "Discounts",
  },
  gift: {
    gift: "This is a gift",
    to: "To",
    from: "From",
    message: "Message on the card",
    hidePrices: "Send no prices along",
    pricesHidden: "A slip without prices lies in the parcel. The bill comes to you by email.",
    pricesShown: "The bill with the prices lies in the parcel.",
  },
  /** For what is wrapped, in the list of amounts. */
  wrapping: "Wrapping",
  /** Below the amounts when nothing in the cart can be ordered. */
  nothing: "There is nothing to pay for now.",
};

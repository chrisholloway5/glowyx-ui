import {
  type CartItem,
  type CheckoutValues,
  type InstantLike,
  type PaymentKind,
  type PickupPlace,
  productPhotos,
  SHOP_NOW,
  type ShippingOptionOwnProps,
  ShopPicture,
  sampleProducts,
  sampleShop,
} from "glowyx-ui";

/** One way to get it, with its price and the day, or the first and the last of several. */
export interface CheckoutWayTo extends Pick<ShippingOptionOwnProps, "value" | "title" | "note"> {
  arrives: string | readonly [from: string, to: string];
  price: string;
}

/** The ways to some countries. Those without `countries` are for all the others. */
export interface CheckoutWaysTo {
  countries?: readonly string[] | undefined;
  options: readonly CheckoutWayTo[];
  /** Where people can collect it. With one of them they choose between the two. */
  places?: readonly PickupPlace[] | undefined;
}

export interface CheckoutMethod {
  /** Your own name for it, never a number of the buyer's. */
  value: string;
  title: string;
  detail?: string | undefined;
  /** Its sign. */
  kind: PaymentKind;
  /** Whether the fields of your payment provider stand below it. */
  hasFields?: boolean | undefined;
}

/** What people read, by the names of the props. */
export const text = {
  title: "Checkout",
  terms: "With your order you agree to our terms of sale.",
};

/** The quiet head of the page: the way back to the cart, and a way to ask. */
export const shop = { name: "Marlowick", href: "/cart" };
export const help: { label: string; href: string } | null = {
  label: "Help",
  href: "/help",
};

const line = (productId: string, variantId: string): CartItem[] =>
  sampleProducts
    .filter(({ id }) => id === productId)
    .flatMap((product) => {
      const variant = product.variants.find(({ id }) => id === variantId);
      if (!variant) return [];
      const [photo] = productPhotos(product, variant.options);
      return {
        id: variant.id,
        name: product.name,
        quantity: 1,
        price: variant.price,
        options: Object.fromEntries(
          product.options.map(({ name, values }) => {
            const chosen = variant.options[name] ?? "";
            return [name, values.find(({ value }) => value === chosen)?.label ?? chosen];
          }),
        ),
        // Yours is the address of a photograph.
        image: photo && <ShopPicture picture={photo} alt="" />,
      };
    });

/** What is bought: the items of your cart. */
export const items: readonly CartItem[] = [
  ...line("rain-coat", "rain-coat-moss-m"),
  ...line("everyday-shoe", "everyday-shoe-ochre-41"),
];

/** In per cent. The prices include it. `null` says nothing of a tax. */
export const taxRate: number | null = 20;

/** The countries you send to, and those that most people take. */
export const countries: readonly string[] = ["AT", "BE", "CH", "DE", "FR", "IT", "LU", "NL"];
export const first: readonly string[] = ["AT", "DE"];

export const ways: readonly CheckoutWaysTo[] = [
  {
    countries: ["AT"],
    options: [
      {
        value: "standard",
        title: "Standard",
        arrives: ["2026-01-14", "2026-01-16"],
        price: "0.00",
      },
      { value: "noon", title: "Before noon", arrives: "2026-01-14", price: "12.50" },
    ],
    places: [
      {
        id: "lindengasse",
        name: "Lindengasse",
        address: "Lindengasse 14, 1070 Vienna",
        stock: "in-stock",
        readyAt: "2026-01-13T10:00",
      },
      {
        id: "hafen",
        name: "At the harbour",
        address: "Handelskai 201, 1020 Vienna",
        stock: "low",
        readyAt: "2026-01-14T10:00",
      },
    ],
  },
  {
    countries: ["DE"],
    options: [
      {
        value: "standard",
        title: "Standard",
        arrives: ["2026-01-15", "2026-01-19"],
        price: "0.00",
      },
      { value: "express", title: "Express", arrives: "2026-01-15", price: "16.50" },
    ],
  },
  {
    options: [
      {
        value: "standard",
        title: "Standard",
        arrives: ["2026-01-16", "2026-01-21"],
        price: "14.90",
      },
    ],
  },
];

export const methods: readonly CheckoutMethod[] = [
  { value: "card", title: "Card", kind: "card", hasFields: true },
  { value: "transfer", title: "Bank transfer", detail: "We send it once it is here", kind: "bank" },
  { value: "invoice", title: "Invoice", detail: "Pay within 14 days", kind: "invoice" },
];

/** What you know already, by the names of the fields. Who is known starts at the first thing missing. */
export const known: CheckoutValues = { "delivery.country": sampleShop.country };

/** What is typed stays under this name until the tab is closed. Nothing of the payment is in it. */
export const keepAs = "checkout";

/** The time on your server, which decides what is tomorrow. Leave it out for the visitor's. */
export const now: InstantLike | undefined = SHOP_NOW;
export const timeZone = sampleShop.timeZone;
export const currency = sampleShop.currency;
export const locale = "en-IE";

const pieces = (count: number) => (count === 1 ? "1 thing" : `${count} things`);

export const labels = {
  steps: { done: "done", waiting: "still to come", error: "Needs another look" },
  contact: "Who and where",
  delivery: "Delivery",
  payment: "Payment",
  check: "Look it over",
  next: "Continue",
  change: "Change",
  /** Above the ways to get it, when they are others than those that were chosen from. */
  reopened: (country: string) =>
    `You have changed where it goes. These are the ways to ${country}: please choose again.`,
  /** For a step that your server couldn't check. */
  failed: "That didn't work. Please try again.",
  /** What is typed before the page was left is there again. */
  restored: "What you entered before is filled in again.",
  clear: "Start afresh",
  fields: {
    email: "Email",
    emailHint: "For the receipt and news of your parcel.",
    emailMissing: "Enter your email address.",
    phone: "Phone",
    phoneHint: "Only so that the driver can reach you.",
    phoneMissing: "Enter a number the driver can call.",
    optional: "(optional)",
  },
  address: {
    name: "Where it goes",
    another: "Another address",
    same: "The bill goes there too",
    billing: "Where the bill goes",
  },
  /** The names of the parts can be given by country: `parts: (country) => ({ city: "Town" })`. */
  addressFields: {
    parts: {
      name: "Full name",
      company: "Company",
      line1: "Street and number",
      line2: "Flat, floor or building",
      city: "Town",
      region: "Region",
      postalCode: "Postcode",
      country: "Country",
    },
    optional: "(optional)",
    addLine: "Add flat, floor or building",
    chooseCountry: "Choose a country",
    countries: { suggested: "Often chosen", empty: "We don't send there", open: "Show countries" },
    postalCodeHint: (example: string) => `Such as ${example}`,
    missing: (label: string) => `${label} is missing.`,
  },
  ways: {
    name: "Sent or collected",
    ship: "Send it to me",
    pickup: "I collect it",
    missing: "Choose how you get it.",
  },
  options: {
    name: "Ways to get it",
    free: "Free",
    near: (day: string, date: string) => `${day}, ${date}`,
    option: ({ day, title, price }: { day?: string; title: string; price?: string }) =>
      [day, title, price].filter(Boolean).join(", "),
  },
  places: {
    list: "Shops to collect from",
    ready: ({ day, isRelative, time }: { day: string; isRelative: boolean; time?: string }) =>
      `Ready ${isRelative ? "" : "on "}${day}${time ? ` from ${time}` : ""}`,
    stock: { "in-stock": "In stock", low: "Only a few left" },
  },
  methods: { name: "How you pay" },
  methodMissing: "Choose how you pay.",
  /** The grey fields that stand for those of your payment provider. */
  card: ["Card number", "Valid until", "Security code"],
  /** The last step says all of it again. */
  goesTo: "Goes to",
  collectAt: "You collect it at",
  arrives: "Arrives",
  paidBy: "You pay by",
  place: {
    order: (total: string | null) => `Place order${total ? `, ${total}` : ""}`,
    paid: () => "Order placed",
    pending: "One moment, we are placing your order.",
    failed: "The payment didn't go through.",
    notCharged: "Nothing has been charged.",
  },
  placed: "Thank you, your order is placed",
  number: (number: string) => `Its number is ${number}.`,
  receipt: (email: string) => `We have sent the receipt to ${email}.`,
  /** The name of the summary where the page is narrow. */
  bar: "What you order",
  pieces,
  line: { quantity: (quantity: string) => `Quantity ${quantity}` },
  summary: {
    title: "Your order",
    total: "Total",
    estimatedTotal: "Total without delivery",
    barTotal: (total: string) => `, total ${total}`,
    barEstimatedTotal: (total: string) => `, total ${total} without delivery`,
    pending: "Comes with the delivery",
    free: "Free",
    tax: (tax: string) => `${tax} of it is tax`,
  },
};

import {
  type CartItem,
  type ChosenOptions,
  productPhotos,
  SampleGood,
  sampleProducts,
} from "glowyx-ui";

/** What people read, by the names of the props. */
export const text = {
  title: "Small things for the table",
  description: "Put one in the cart, and see what you have so far without leaving the page.",
};

/** A line for one kind of a sample product. Yours come from your shop system. */
const line = (productId: string, options: ChosenOptions, quantity = 1): CartItem[] =>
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
      };
    });

/** What stands on the page and can be put in. */
export const goods: readonly CartItem[] = [
  ...line("mug", { Colour: "harbour" }),
  ...line("espresso-cup", { Colour: "oat" }),
  ...line("linen-towels", { Colour: "frost" }),
  ...line("everyday-bowl", { Colour: "ochre" }),
];

/** What is in the cart already. */
export const items: readonly CartItem[] = [
  ...line("small-bowl", { Colour: "sand" }, 2),
  ...line("herb-pot", { Colour: "pine" }),
];

/** From this sum of goods on, sending costs nothing. `null` leaves the line about it out. */
export const freeFrom: string | null = "60.00";

export const checkout = { label: "Go to checkout", href: "/checkout" };

/** The page with all of the cart. `null` leaves the link out. */
export const whole: { label: string; href: string } | null = {
  label: "See the whole cart",
  href: "/cart",
};

export const currency = "EUR";
export const locale = "en-IE";

const pieces = (count: number) => (count === 1 ? "1 item" : `${count} items`);

export const labels = {
  /** Below the sum. */
  note: "Tax is in it. Delivery is added on the next page.",
  /** The same once delivery is free. */
  noteFree: "Tax is in it, and nothing is added.",
  /** In its place when all that is in it is sold out. There is no way to the checkout then. */
  nothing: "Nothing in it can be ordered now.",
  /** On the button of an empty cart, which closes it. */
  goOn: "Go on looking",
  close: "Close the cart",
  /** When the drawer couldn't be fetched. The link to the page with all of the cart follows it. */
  lost: "The cart couldn't be opened here.",
  /** The button that opens it. */
  opener: {
    cart: "Cart",
    name: (count: number | undefined) =>
      count === undefined ? "Cart" : `Cart, ${count === 0 ? "empty" : pieces(count)}`,
  },
  add: {
    add: "Add",
    added: "It's in",
    error: "Try again",
    /** When all that you have of it is in the cart. */
    soldOut: "All in your cart",
    item: (name: string) => `, ${name}`,
    addedMessage: (name: string | undefined) => `${name ?? "It"} is in the cart`,
    errorMessage: (name: string | undefined) => `${name ?? "It"} couldn't be put in the cart`,
  },
  cart: {
    title: "Your cart",
    count: pieces,
    region: (count: number | undefined) =>
      count === undefined ? "Things in it" : `Things in it, ${pieces(count)}`,
    total: "Goods so far",
    empty: "There is nothing in it yet",
    emptyHint: "What you put in is shown here.",
    loading: "One moment",
    failed: "Your cart couldn't be loaded.",
    retry: "Try again",
    notSaved: "That wasn't saved. It is as it was before.",
    notRestored: (name: string) => `${name} couldn't be put back`,
    saidChange: (changes: readonly { name: string; quantity: number }[], total: string) =>
      `${changes.map(({ name, quantity }) => `${name}, ${quantity}. `).join("")}Together ${total}`,
    saidFailure: (name: string, total: string) => `${name} wasn't saved. Together ${total}`,
    saidElsewhere: (count: number, total: string) =>
      `Your cart has changed: ${pieces(count)}, together ${total}`,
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
};

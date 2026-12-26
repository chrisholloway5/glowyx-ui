import type { CartButtonOwnProps, CartButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CartButtonOwnProps> = {
  count: {
    type: "number",
    description:
      "How many items are in the cart. Leave it undefined until you know. 0 says that the cart is empty.",
  },
  max: {
    type: "number",
    default: "99",
    description:
      "The highest count that is written out. Above it the badge says 99+, and the name the true number.",
  },
  total: {
    type: "number | string | null",
    description:
      "What the cart comes to, shown beside the icon. In a container under 20rem wide only the name says it. An empty cart shows none.",
  },
  currency: {
    type: "string",
    description: "The currency of total. Default: the MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the MoneyProvider's, else the visitor's.",
  },
  icon: {
    type: '"bag" | "basket" | "trolley" | ReactElement',
    default: '"bag"',
    description: "The icon, or one of your own.",
  },
  variant: {
    type: '"ghost" | "outline" | "default"',
    default: '"ghost"',
    description: "How much it stands out. default is the filled one, and what a floating one has.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high. A floating one is lg by default.",
  },
  shape: {
    type: '"icon" | "label"',
    default: '"icon"',
    description: "An icon alone, or with the word beside it.",
  },
  indicator: {
    type: '"count" | "dot"',
    default: '"count"',
    description: "Whether the badge says how many there are, or only that there are some.",
  },
  busy: {
    type: "boolean",
    default: "false",
    description:
      "Shows a spinner for the icon while the cart changes. The button can still be pressed.",
  },
  floating: {
    type: "boolean",
    default: "false",
    description:
      "Fixes it to the lower end corner of the window, above the bar of the phone and those of useEdgeInset.",
  },
  hideEmpty: {
    type: "boolean",
    default: "false",
    description: "Draws nothing while the cart is empty or not known yet.",
  },
  labels: {
    type: "Partial<CartButtonLabels>",
    description:
      'cart is the word beside the icon, and the first one of the name. name(count, total) is the whole name, by default "Cart, €147.00, 3 items".',
  },
};

const props = {
  ...ownProps,
  render: {
    type: "ReactElement | ((props, state) => ReactElement)",
    description:
      "Renders another element. An <a>, or a router's link with href or to, stays a link that looks like the button.",
  },
} satisfies Partial<PropDocs<CartButtonProps>>;

export default {
  kind: "component",
  id: "cart-button",
  title: "Cart Button",
  description: "Opens the cart from anywhere and shows how much is in it.",
  category: "commerce",
  keywords: ["shopping cart", "basket", "bag", "cart count", "mini cart", "cart badge"],
  imports: ["CartButton"],
  usage:
    'export function HeaderCart({ count }: { count?: number }) {\n  return <CartButton count={count} render={<a href="/cart" />} />;\n}',
  examples: [
    "cart-button-basic",
    "cart-button-with-total",
    "cart-button-opens-a-drawer",
    "cart-button-floating",
  ],
  exampleTitles: {
    "cart-button-basic": "In a header",
    "cart-button-floating": "Floating on a phone",
  },
  notes: [
    {
      id: "unknown",
      title: "Before the cart is known",
      text: "A server rarely knows what a visitor has in the cart. Pass `undefined` until you do, not 0: the button is then called Cart, and a full cart doesn't flash as an empty one on each page.",
      code: "<CartButton count={cart?.lines.length} />",
    },
    {
      id: "narrow",
      title: "A total in a narrow header",
      text: "The total goes where the nearest container is under 20rem wide, and the name still says it. For that the header has to be a container: give it `@container`, or `container-type: inline-size` in your CSS.",
      code: '<header className="@container">\n  <CartButton count={3} total="147.00" />\n</header>',
    },
    {
      id: "opening",
      title: "When something is added",
      text: "The badge swells once, and nothing opens. A cart that opens by itself takes people off what they were doing. Show a toast with a link to the cart instead.",
    },
    {
      id: "weight",
      title: "Goods by weight",
      text: "1.5 kg of apples aren't one and a half items. Pass the number of lines as `count`. A fraction is rounded up.",
    },
    {
      id: "phones-only",
      title: "Floating on phones only",
      text: 'A `floating` one is fixed at every width. With a cart in the header of wider pages, hide it there: `className="sm:hidden"`.',
    },
  ],
  props: [
    { component: "CartButton", rows: props, inherits: everyPropOf("button", "Base UI Button") },
  ],
  variants: {
    axes: {
      variant: ["ghost", "outline", "default"],
      shape: ["icon", "label"],
      size: ["sm", "md", "lg"],
      indicator: ["count", "dot"],
      state: ["empty", "filled", "over the limit", "busy"],
    },
    except: [
      {
        when: { indicator: ["dot"], state: ["empty", "over the limit"] },
        why: "An empty cart has no dot, and a dot knows no limit.",
      },
    ],
  },
  keyboard: [{ keys: "Enter or Space", action: "Opens the cart. On a link, Enter follows it." }],
  accessibility:
    "The name says all there is: \"Cart, €147.00, 3 items\", with the true number where the badge says 99+. Badge and total aren't read a second time. The count isn't announced when it changes: say it where something is added. As the trigger of a Drawer or a Popover it tells that it opens one, and whether it is open. The badge has a ring in the page's colour, so it stands out from the icon.",
  motion:
    "The badge swells for 200 ms when the count rises, and stays as it is with reduced motion. The spinner of `busy` comes after 200 ms, and stands still with reduced motion.",
  variables: [
    {
      name: "--glowyx-cart-button-fill",
      type: "color",
      default: "var(--primary)",
      description: "The badge with the number of things, unless the button is filled.",
      part: "cart-button-badge",
    },
  ],
} as const satisfies Item;

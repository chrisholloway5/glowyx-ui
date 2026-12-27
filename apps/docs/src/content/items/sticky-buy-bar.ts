import type { StickyBuyBarOwnProps, StickyBuyBarProduct } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<StickyBuyBarOwnProps> = {
  target: {
    type: "RefObject<Element | null>",
    description:
      "The place with the main button. The bar comes once that has gone out of sight at the top.",
  },
  endRef: {
    type: "RefObject<Element | null>",
    description: "Hides the bar from where this comes into view, such as the page's footer.",
  },
  product: {
    type: "StickyBuyBarProduct",
    description: "What can be bought: name, image, detail and price.",
  },
  action: {
    type: "ReactNode",
    description: "The button at the end, usually an AddToCartButton.",
  },
  side: { type: '"bottom" | "top"', default: '"bottom"', description: "The edge it keeps to." },
  from: {
    type: '"phone" | "always"',
    default: '"phone"',
    description: "phone is for windows under 48rem wide only.",
  },
  inset: {
    type: "boolean",
    default: "false",
    description: "Makes it a card a little way off the edges.",
  },
  offset: {
    type: "number",
    default: "0",
    description: "The height in pixels of a header of yours that stays at the top.",
  },
  strategy: {
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description:
      "fixed in the window, or absolute at the edge of a positioned box whose content scrolls.",
  },
  open: { type: "boolean", description: "Whether it is there, when you decide that." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is there until target has been looked at.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the page has been scrolled so far that it should come or go.",
  },
  label: {
    type: "string",
    description: 'Names the bar for screen readers. Default "Buy Linen shirt".',
  },
  children: {
    type: "ReactNode",
    description: "Something else instead of product and action.",
  },
};

const product: PropDocs<StickyBuyBarProduct> = {
  name: { type: "string", description: "What it is." },
  image: {
    type: "ReactNode",
    description:
      "The address of its picture, or a picture of your own. It goes where there is little room.",
  },
  detail: { type: "ReactNode", description: 'What is chosen, such as "Blue, M".' },
  price: { type: "ReactNode", description: "What it costs, usually a Price." },
};

export default {
  kind: "component",
  id: "sticky-buy-bar",
  title: "Sticky Buy Bar",
  description: "Keeps the buy button at hand once the main one has scrolled out of sight.",
  category: "commerce",
  keywords: [
    "sticky add to cart",
    "floating buy button",
    "product page",
    "mobile buy bar",
    "sticky footer",
  ],
  imports: ["AddToCartButton", "StickyBuyBar"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  clientUsage: true,
  usage:
    'export function BuyLinenShirt() {\n  const target = useRef(null);\n  return (\n    <>\n      <div ref={target}>\n        <AddToCartButton itemName="Linen shirt" />\n      </div>\n      <StickyBuyBar\n        target={target}\n        product={{ name: "Linen shirt", image: "/shirt.jpg", detail: "Blue, M" }}\n        action={<AddToCartButton itemName="Linen shirt" />}\n      />\n    </>\n  );\n}',
  examples: ["sticky-buy-bar-basic", "sticky-buy-bar-top", "sticky-buy-bar-choice-missing"],
  picture: { end: true },
  exampleTitles: {
    "sticky-buy-bar-basic": "Scroll past the button",
    "sticky-buy-bar-top": "Below a header",
    "sticky-buy-bar-choice-missing": "Back to the sizes",
  },
  notes: [
    {
      id: "one-state",
      title: "Two buttons, one state",
      text: "The bar knows nothing of the main button but its place. Keep the size, the number and the state of the cart in one component above both, and hand them to both. Otherwise the bar offers what nobody has chosen.",
    },
    {
      id: "place",
      title: "Where to put it",
      text: "Put it right after the main button. It is fixed to the window wherever it stands, and somebody with a keyboard reaches it where they expect it. An ancestor with a `transform` or a `filter` would hold it: put it outside of that.",
    },
    {
      id: "footer",
      title: "The end of the page",
      text: "Give `endRef` the footer, and the bar goes when that comes into view, so it covers no links there. What gets the focus further up scrolls clear of the bar.",
      code: "<StickyBuyBar target={target} endRef={footer} product={product} action={button} />\n<footer ref={footer}>…</footer>",
    },
    {
      id: "header",
      title: "Below your own header",
      text: "Bars of this library that keep to the same edge make room for each other. For a header of your own that stays at the top, pass its height as `offset`: the main button then counts as gone once it is behind it, and a bar at the top stands below it.",
      code: '<StickyBuyBar side="top" offset={64} target={target} product={product} action={button} />',
    },
    {
      id: "aside",
      title: "When it steps aside",
      text: "On a touch screen a bar at the bottom goes while somebody types in a field elsewhere, because the keyboard leaves little room. Of several that are open in the window only the last one shows. It isn't printed.",
    },
  ],
  props: [
    { component: "StickyBuyBar", rows: props },
    { component: "StickyBuyBarProduct", rows: product },
  ],
  variants: {
    axes: {
      side: ["bottom", "top"],
      inset: ["edge to edge", "floating"],
      state: ["open", "sold out", "with a choice missing"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Reaches the bar after the main button, while the bar is there." },
  ],
  accessibility:
    "It is a region with a name such as “Buy Linen shirt”. It isn't announced when it comes, and its name is text and no second heading. While it is closed it can't be reached or read. If the focus is in it when it closes, the focus goes to the main button. What gets the focus in the page scrolls clear of it. A server draws nothing unless the bar is open from the start at every width, so without a script there is the main button alone.",
  motion: "It slides in over 200 ms. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-sticky-buy-bar-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a bar that stands off the edges.",
      part: "sticky-buy-bar-surface",
    },
    {
      name: "--glowyx-sticky-buy-bar-height",
      default: "4rem",
      description: "The least height.",
      part: "sticky-buy-bar-row",
    },
    {
      name: "--glowyx-sticky-buy-bar-width",
      default: "--theme(--container-7xl)",
      description: "How wide what is in it gets.",
      part: "sticky-buy-bar-row",
    },
    {
      name: "--glowyx-sticky-buy-bar-picture-size",
      default: "2.5rem",
      description: "How large the picture is.",
      part: "sticky-buy-bar-picture",
    },
  ],
} as const satisfies Item;

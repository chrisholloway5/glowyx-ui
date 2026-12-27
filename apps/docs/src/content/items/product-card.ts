import type {
  ProductCardActionOwnProps,
  ProductCardImageOwnProps,
  ProductCardMediaOwnProps,
  ProductCardOwnProps,
  ProductCardSkeletonOwnProps,
  ProductCardTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ProductCardOwnProps> = {
  orientation: {
    type: '"vertical" | "horizontal" | "auto"',
    default: '"vertical"',
    description:
      "The picture above the text, or beside it. auto goes by the card's own width: beside it from 320px.",
  },
  variant: {
    type: '"plain" | "outlined" | "elevated"',
    default: '"plain"',
    description: "No frame, a border, or a border with a shadow.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The name in 13, 14 or 16px, and the room around it.",
  },
};

const media: PropDocs<ProductCardMediaOwnProps> = {
  ratio: {
    type: "number",
    default: "4 / 5",
    description: "Width divided by height. Give all cards of a list the same.",
  },
  fit: {
    type: '"cover" | "contain"',
    default: '"cover"',
    description:
      "contain shows the whole picture on a light ground, for goods that are cut out or stand on white.",
  },
  dimmed: {
    type: "boolean",
    default: "false",
    description: "Steps the picture back, for what is sold out. The text keeps its contrast.",
  },
};

const image: PropDocs<ProductCardImageOwnProps> = {
  src: {
    type: "string | null",
    description:
      "The address. Without one, or when it can't be loaded, a quiet drawing takes the same place.",
  },
  alt: {
    type: "string",
    default: '""',
    description: 'What the picture adds to the name, such as "Worn with a belt".',
  },
  hoverSrc: {
    type: "string",
    description:
      "A second view, shown under a mouse and while the link has the focus. It isn't loaded before that, and never by a phone.",
  },
};

const title: PropDocs<ProductCardTitleOwnProps> = {
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Which heading it is, for the outline of your page.",
  },
  className: { type: "string", description: "Classes for the heading." },
};

const action: PropDocs<ProductCardActionOwnProps> = {
  align: {
    type: '"start" | "end"',
    default: '"end"',
    description: "The upper corner it stands in.",
  },
  onDemand: {
    type: "boolean",
    default: "false",
    description:
      "Shows it only under a mouse and with the focus in the card. On touch it always shows, and so does a pressed button, such as a full heart.",
  },
};

const skeleton: PropDocs<ProductCardSkeletonOwnProps> = {
  ...props,
  ratio: { type: "number", default: "4 / 5", description: "The ratio of your pictures." },
  lines: {
    type: "number",
    default: "1",
    description: "How many lines of text your cards have between the picture and the price.",
  },
};

export default {
  kind: "component",
  id: "product-card",
  title: "Product Card",
  description: "One product in a list: picture, name, price, stars, colours and a quick add.",
  category: "commerce",
  keywords: ["product tile", "shop item", "product grid", "product list", "quick add"],
  imports: [
    "ProductCard",
    "ProductCardBody",
    "ProductCardFooter",
    "ProductCardImage",
    "ProductCardMedia",
    "ProductCardTitle",
  ],
  usage:
    '<ProductCard>\n  <ProductCardBody>\n    <ProductCardTitle href="/clay-vase">Clay vase</ProductCardTitle>\n  </ProductCardBody>\n  <ProductCardFooter>€38.00</ProductCardFooter>\n  <ProductCardMedia>\n    <ProductCardImage src="/clay-vase.jpg" />\n  </ProductCardMedia>\n</ProductCard>',
  examples: [
    "product-card-basic",
    "product-card-full",
    "product-card-second-picture",
    "product-card-colours",
    "product-card-horizontal",
    "product-card-loading",
  ],
  exampleTitles: {
    "product-card-full": "Badges, stars, heart and quick add",
    "product-card-second-picture": "Another view under the mouse",
    "product-card-colours": "Colours that change the picture",
    "product-card-horizontal": "Search results",
  },
  notes: [
    {
      id: "order",
      title: "Write the picture last",
      text: "Each part has its place, so the order you write them in is the order they are read in: name, price, buttons, and the picture at the end. It is still drawn first.",
    },
    {
      id: "link",
      title: "One link for the whole card",
      text: "The link in `ProductCardTitle` covers the card, so a press anywhere opens the product, a middle click opens a tab, and a screen reader meets one link and not three. Buttons in the card lie above it by themselves. Pass your router's link in `render`.",
      code: 'import NextLink from "next/link";\n\n<ProductCardTitle render={<NextLink href="/clay-vase" />}>Clay vase</ProductCardTitle>',
    },
    {
      id: "list",
      title: "In a grid",
      text: "Pass `render={<li />}` and put the cards in a `ul` with a grid. Cards of a row are equally high, and the footer stands at the bottom of each, so prices and buttons line up under names of one line and of two.",
      code: '<ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-5">\n  <ProductCard render={<li />}>…</ProductCard>\n</ul>',
    },
    {
      id: "stock",
      title: "It knows nothing of prices or stock",
      text: "The card only lays out what you put in it. Show a sale with `was` on Price and a Badge. For what is sold out, set `dimmed` on the picture and say so in words.",
    },
    {
      id: "corner",
      title: "Where the heart goes",
      text: "`ProductCardAction` is a child of the card and not of the picture: beside a small picture it stands at the end of the card, where it hides nothing. Badges make room for it.",
    },
  ],
  props: [
    {
      component: "ProductCard",
      rows: { ...props, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Renders an article, and also takes any attribute of it. In a list pass render={<li />}. More in",
      },
    },
    {
      component: "ProductCardMedia",
      rows: { ...media, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "ProductCardImage",
      rows: image,
      inherits: {
        text: "Also takes every prop of Image but ratio, shape, frame and fit. See",
        label: "Image",
        href: "/docs/components/image/",
      },
    },
    {
      component: "ProductCardTitle",
      rows: title,
      inherits: {
        text: "Every other prop goes to the link, as href, render and ref do. See",
        label: "Link Overlay",
        href: "/docs/components/link-overlay/",
      },
    },
    {
      component: "ProductCardAction",
      rows: { ...action, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "ProductCardBadges, ProductCardBody, ProductCardMeta, ProductCardFooter",
      rows: { render: renderRow },
      inherits: partsNote,
    },
    {
      component: "ProductCardSkeleton",
      rows: { ...skeleton, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      variant: ["plain", "outlined", "elevated"],
      size: ["sm", "md", "lg"],
      state: ["default", "on sale", "sold out", "loading"],
    },
    except: [
      {
        when: { orientation: ["horizontal"], size: ["lg"] },
        why: "A row in a list of results is compact. A large picture belongs above its text.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the link, and then to each button in the card." },
    { keys: "Enter", action: "Opens the product." },
  ],
  accessibility:
    "An article named by its title, or an item of your list. It has one link, and the ring of its focus goes round the whole card. The name is a heading. The picture has an empty alt by default, as the name says it already, and the second view is never read. A button that shows on demand appears with the focus too, and always on touch. The skeleton is hidden from screen readers: set aria-busy on the list.",
  motion:
    "Under a mouse the picture grows by 3% in 300 ms, a frame warms towards the primary colour, and a second view fades in over 200 ms. With reduced motion nothing grows or fades: the views change at once.",
  size: {
    limit: 3_100,
    why: "Three layouts and three looks for nine parts, and a second picture, a badge and a press that reach over the whole card.",
  },
  variables: [
    {
      name: "--glowyx-product-card-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the card, and of a picture that stands alone.",
      part: ["product-card", "product-card-media"],
    },
    {
      name: "--glowyx-product-card-pad",
      default: "1rem",
      description:
        "The space inside a card with a frame, and between a picture and the words beside it.",
      part: "product-card-body",
    },
    {
      name: "--glowyx-product-card-picture-size",
      default: "7rem",
      description: "How wide the picture beside the words is.",
      part: "product-card-media",
    },
  ],
} as const satisfies Item;

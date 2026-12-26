import type {
  ProductGridCountOwnProps,
  ProductGridEmptyOwnProps,
  ProductGridItemOwnProps,
  ProductGridMoreOwnProps,
  ProductGridOwnProps,
  ProductGridWideOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const grid: PropDocs<ProductGridOwnProps> = {
  minColumn: {
    type: "number",
    default: "220, in compact 180",
    description:
      "How narrow a column may get, in px at the usual size of text. As many stand side by side as fit.",
  },
  maxColumns: {
    type: "number",
    default: "5",
    description: "How many columns there are at most.",
  },
  columns: {
    type: "number",
    description: "So many columns at any width, in place of as many as fit.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description:
      "The room between the products: 24px across and 32 down, or 12 and 16. compact has two columns on a small phone too.",
  },
  view: {
    type: '"grid" | "list"',
    default: '"grid"',
    description:
      "Columns, or one below the other. Give your cards the orientation that goes with it.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The first products are on their way: placeholders stand there until they come.",
  },
  placeholders: { type: "number", default: "8", description: "How many placeholders." },
  placeholder: {
    type: "ReactNode",
    default: "a ProductCardSkeleton",
    description: "One of them, for cards of another size or shape.",
  },
  busy: {
    type: "boolean",
    default: "false",
    description:
      "Others are on their way, for a filter or another order. What is there stays, pale, and can't be used until they come.",
  },
  empty: {
    type: "ReactNode",
    default: "<ProductGridEmpty />",
    description: "What stands there without any children. null for nothing.",
  },
  more: {
    type: "ReactNode",
    description:
      "What stands below the products: a ProductGridMore, or a Pager. It isn't shown without any.",
  },
  labels: {
    type: "Partial<ProductGridLabels>",
    description: "The words for screen readers, for another language: loading and busy.",
  },
  children: {
    type: "ReactNode",
    description:
      "A ProductGridItem for each product, with a key, and a ProductGridWide between them.",
  },
};

const item: PropDocs<ProductGridItemOwnProps> = {
  children: {
    type: "ReactNode",
    description: "A Product Card, or a card of your own. It is as high as the highest in its row.",
  },
};

const wide: PropDocs<ProductGridWideOwnProps> = {
  span: {
    type: '"2" | "row"',
    default: '"2"',
    description: "Two columns, or all of a row. Where there are only two, both are the same.",
  },
};

const more: PropDocs<
  Pick<
    ProductGridMoreOwnProps,
    "onLoadMore" | "hasMore" | "loaded" | "total" | "resetKey" | "href" | "labels"
  >
> = {
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    required: true,
    description:
      "Fetches the next products and puts them behind yours. A rejection shows the error with a button to try again.",
  },
  hasMore: {
    type: "boolean",
    required: true,
    description: "Whether there are more. Where all are there from the start, it draws nothing.",
  },
  loaded: { type: "number", description: "How many are there, for the words above the line." },
  total: { type: "number", description: "How many there are in all, for the words and the line." },
  resetKey: {
    type: "string | number",
    description:
      "A new value, such as the address with its filters, starts over: a request under way is aborted.",
  },
  href: {
    type: "string",
    description:
      "The address of the next page. Until the page's script runs, the button is a link to it.",
  },
  labels: {
    type: "Partial<LoadMoreLabels>",
    description:
      "The words, for another language: load, loading, retry, error, end, count and added, as Load More has them.",
  },
};

const count: PropDocs<ProductGridCountOwnProps> = {
  loaded: {
    type: "number",
    description: "How many are on the page. A placeholder stands there until you know it.",
  },
  total: { type: "number", description: "How many there are in all." },
  labels: {
    type: "Partial<ProductGridCountLabels>",
    description: "The words, for another language: count makes them of both numbers.",
  },
};

const empty: PropDocs<ProductGridEmptyOwnProps> = {
  title: { type: "ReactNode", default: '"No products found"', description: "What is missing." },
  description: {
    type: "ReactNode",
    default: '"Take a filter away, or look for something else."',
    description: "What to do about it. null leaves it out.",
  },
  icon: {
    type: "ReactNode",
    default: "a magnifying glass",
    description: "null leaves it out.",
  },
  children: {
    type: "ReactNode",
    description: "The way on, such as a button that takes all filters away. One is enough.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Which heading the title is, for the outline of your page.",
  },
  live: {
    type: "boolean",
    description:
      "Whether a screen reader reads it as it comes. Default: true in a grid that had something else there before.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"lg"', description: "As Empty State has it." },
  variant: {
    type: '"plain" | "card" | "dashed"',
    default: '"plain"',
    description: "As Empty State has it.",
  },
  layout: {
    type: '"stacked" | "inline"',
    default: '"stacked"',
    description: "As Empty State has it.",
  },
};

export default {
  kind: "component",
  id: "product-grid",
  title: "Product Grid",
  description: "A list of products in columns that fit, with loading, none found and load more.",
  category: "commerce",
  keywords: [
    "product list",
    "catalogue",
    "category page",
    "collection",
    "shop grid",
    "search results",
    "tiles",
  ],
  imports: [
    "ProductCard",
    "ProductCardBody",
    "ProductCardFooter",
    "ProductCardImage",
    "ProductCardMedia",
    "ProductCardTitle",
    "ProductGrid",
    "ProductGridItem",
  ],
  usage:
    '<ProductGrid aria-label="Coats">\n  <ProductGridItem>\n    <ProductCard>\n      <ProductCardBody>\n        <ProductCardTitle href="/moss-coat">Moss coat</ProductCardTitle>\n      </ProductCardBody>\n      <ProductCardFooter>€240.00</ProductCardFooter>\n      <ProductCardMedia>\n        <ProductCardImage src="/moss-coat.jpg" />\n      </ProductCardMedia>\n    </ProductCard>\n  </ProductGridItem>\n</ProductGrid>',
  examples: [
    "product-grid-basic",
    "product-grid-load-more",
    "product-grid-with-a-banner",
    "product-grid-list-view",
    "product-grid-filtering",
  ],
  exampleTitles: {
    "product-grid-load-more": "A button that keeps the place",
    "product-grid-with-a-banner": "A banner among products",
    "product-grid-list-view": "One below the other",
    "product-grid-filtering": "While a filter is applied",
  },
  notes: [
    {
      id: "columns",
      title: "As many columns as fit",
      text: "The columns come from the width of the grid and not from the window's, so it needs no breakpoints beside a panel of filters or in a drawer. One product alone keeps the width of a column. A ProductGridWide takes two columns where there are more than two, and the whole row where there aren't. The gap that it may leave beside it is filled with the next products that fit: they are seen before it then, while the keyboard and screen readers follow the order of your document. Leave a banner out when there is no product, or it counts as one.",
    },
    {
      id: "first-load",
      title: "Placeholders once, then never again",
      text: "`loading` is for the first products. After that `busy` keeps what is there: when a filter is pressed, the old products turn pale and can't be used until the new ones come, and an answer within a fifth of a second changes nothing that can be seen. If the button of the ProductGridEmpty brings the products back, the focus goes to the first of them.",
      code: '<ProductGrid\n  aria-label="Coats"\n  loading={!page}\n  busy={isFiltering}\n  empty={\n    <ProductGridEmpty title="No coats match">\n      <Button onClick={clearFilters}>Take all filters away</Button>\n    </ProductGridEmpty>\n  }\n>\n  {…}\n</ProductGrid>',
    },
    {
      id: "no-endless-scrolling",
      title: "A button, no endless scrolling",
      text: "With endless scrolling nobody reaches the foot of the page, and whoever comes back from a product has lost the place. So the next products wait for a press. With `href` the button is a link to the next page until the script of the page runs. Load More's `auto` is there too, with a number of times after which the button waits again. useListPlace brings people back to the product they came from.",
    },
    {
      id: "long-lists",
      title: "Hundreds of products",
      text: "From the 25th product on, what is far from the window isn't laid out or painted, and keeps the height it had. That is left out in browsers that would cut off the ring round a focused card, such as Safari.",
    },
    {
      id: "gaps",
      title: "Other gaps",
      text: "Two variables hold the room between the products. Set them with a class.",
      code: '<ProductGrid className="[--glowyx-product-grid-gap-x:0.25rem] [--glowyx-product-grid-gap-y:0.25rem]" />',
    },
  ],
  props: [
    {
      component: "ProductGrid",
      rows: grid,
      inherits: {
        ...renderNote("div"),
        text: "aria-label or aria-labelledby names the list. Also takes any other div attribute. More on render in",
      },
    },
    {
      component: "ProductGridItem",
      rows: { ...item, render: renderRow },
      inherits: {
        text: "Also takes any li attribute. See",
        label: "HTML's li element",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/li",
      },
    },
    { component: "ProductGridWide", rows: { ...wide, render: renderRow } },
    {
      component: "ProductGridMore",
      rows: more,
      inherits: {
        text: "Also takes any other prop of",
        label: "Load More",
        href: "/docs/components/load-more/",
      },
    },
    { component: "ProductGridCount", rows: { ...count, render: renderRow } },
    { component: "ProductGridEmpty", rows: empty, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      view: ["grid", "list"],
      density: ["comfortable", "compact"],
      state: ["filled", "loading", "applying a filter", "loading more", "failed", "empty"],
    },
    except: [
      { when: { view: ["list"], state: ["empty"] }, why: "Without a product both are the same." },
    ],
  },
  size: {
    limit: 3400,
    why: "It is six parts: the list with its columns, wide items, placeholders, the count, the way to more and the empty part.",
  },
  keyboard: [
    {
      keys: "Enter or Space on “Show more products”",
      action: "Loads them. The focus goes to the first new product.",
    },
  ],
  accessibility:
    "A list with a name, so that screen readers say how many products it has. The button for more stands in a group named “24 of 312 products”, and what it has brought is said once. ProductGridCount says its number after a change of filters, not when more were loaded. While other products are on their way the list is marked as busy, and what is in it can't be reached. A ProductGridEmpty is read when it comes in the place of products.",
  motion: "While busy the products turn pale in 150ms, at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-product-grid-gap-x",
      default: "1.5rem",
      description: "The space between two products of a row.",
    },
    {
      name: "--glowyx-product-grid-gap-y",
      default: "2rem",
      description: "The space between two rows.",
    },
  ],
} as const satisfies Item;

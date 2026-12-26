import type {
  ProductFilterAppliedOwnProps,
  ProductFilterClearOwnProps,
  ProductFilterGroupOwnProps,
  ProductFilterOptionOwnProps,
  ProductFiltersOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ProductFiltersOwnProps> = {
  value: {
    type: "Record<string, readonly string[] | [number | null, number | null]>",
    description:
      "What is chosen in each group, by its name: the values of its options, or a range from and to.",
  },
  defaultValue: {
    type: "Record<string, readonly string[] | [number | null, number | null]>",
    default: "{}",
    description: "What is chosen at the start.",
  },
  onValueChange: {
    type: "(value, change: { name: string | null; option: string | null }) => void",
    description:
      "Runs with all groups when the list should change: at each choice, or once a draft is applied. name is null when it may be several groups.",
  },
  mode: {
    type: '"instant" | "apply"',
    default: '"instant"',
    description:
      "apply keeps what is chosen as a draft until ProductFilterApply is pressed, as in a drawer that covers the products.",
  },
  onDraftChange: {
    type: "(draft, change: { name: string | null; option: string | null }) => void",
    description: 'Runs at each choice with mode="apply", to ask how many products there would be.',
  },
  results: {
    type: "number",
    description:
      "How many products there are with what is chosen. ProductFilterApply shows it, and screen readers read it when it changes. Leave it out where Product Grid says it.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the counts. Default: the visitor's.",
  },
  labels: {
    type: "Partial<ProductFiltersLabels>",
    description:
      "The words, for another language: fewer, applied, clearAll and clear are text; count, chosen, more, search, found, noMatch, remove, apply and results are functions.",
  },
  children: {
    type: "ReactNode",
    description:
      "The groups, and whatever else they are to be known in, such as the list with its chips.",
  },
};

const group: PropDocs<ProductFilterGroupOwnProps> = {
  name: { type: "string", required: true, description: "Its key in the value, and in an address." },
  label: {
    type: "ReactNode",
    required: true,
    description: "What people call it, such as “Brand”.",
  },
  type: {
    type: '"multiple" | "single" | "range"',
    default: '"multiple"',
    description:
      'Several options, one of them, or a range from and to. In a single group an option with the value "" is for none.',
  },
  look: {
    type: '"list" | "chips" | "swatches"',
    default: '"list"',
    description:
      "Rows with a box, chips for short words such as sizes, or swatches for colours with their names below.",
  },
  format: {
    type: "(range: [number | null, number | null]) => string",
    description:
      "Writes a range for its chip. An open end is null. Without it the chip has signs and plain numbers: ≤ 1,200.",
  },
  collapsible: {
    type: "boolean",
    default: "true",
    description: "Whether its label opens and closes it. Leave it false in a popover.",
  },
  open: { type: "boolean", description: "Whether it is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description: "Whether it is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when it is opened or closed.",
  },
  maxVisible: {
    type: "number",
    default: "8",
    description:
      "How many options show at first. Chosen ones always do, and a button brings the rest.",
  },
  searchable: {
    type: "boolean",
    description: "Adds a search to its options. Default: from 15 on.",
  },
  children: {
    type: "ReactNode | ((range: ProductFilterRangeControl) => ReactNode)",
    description:
      'ProductFilterOptions, as direct children or in a list, and what is to stand below them. With type="range" a function that hands value, onValueChange, onValueCommitted and aria-labelledby to a RangeFilter.',
  },
};

const option: PropDocs<ProductFilterOptionOwnProps> = {
  value: {
    type: "string",
    required: true,
    description: "What it is in the value, and in an address.",
  },
  count: {
    type: "number",
    description:
      "How many products there would be with it, given what is chosen in the other groups. With 0 it is muted and can only be taken off.",
  },
  color: {
    type: "string | readonly string[]",
    description:
      "A colour, in any form CSS knows, or several for something in more than one. A list shows it before the name.",
  },
  indent: {
    type: "0 | 1 | 2",
    default: "0",
    description: "Sets it in below the one before, for a category within a category.",
  },
  text: {
    type: "string",
    description:
      "Its words for the chip and the search, where the children are more than text, such as stars.",
  },
  children: { type: "ReactNode", description: "Its name." },
};

const applied: PropDocs<ProductFilterAppliedOwnProps> = {
  format: {
    type: "(name: string, value: string | [number | null, number | null]) => string | undefined",
    description:
      "Names what the groups don't: a range without a format, or an option that a component of your own draws and that isn't on the page. undefined leaves the words as they are.",
  },
  children: {
    type: "ReactNode",
    description: "What stands behind the chips, such as a ProductFilterClear.",
  },
};

const clear: PropDocs<ProductFilterClearOwnProps> = {
  name: { type: "string", description: "The group to clear. Without it all are." },
};

export default {
  kind: "component",
  id: "product-filters",
  title: "Product Filters",
  description: "Filters a list by brand, size, colour and more, with counts and what is applied.",
  category: "commerce",
  keywords: [
    "faceted search",
    "facets",
    "refine",
    "filter sidebar",
    "filter drawer",
    "shop filter",
    "filter chips",
    "category page",
  ],
  imports: ["ProductFilterGroup", "ProductFilterOption", "ProductFilters"],
  usage:
    '<ProductFilters defaultValue={{ brand: ["fernhill"] }}>\n  <ProductFilterGroup name="brand" label="Brand">\n    <ProductFilterOption value="fernhill" count={12}>\n      Fernhill\n    </ProductFilterOption>\n    <ProductFilterOption value="norrvik" count={8}>\n      Norrvik\n    </ProductFilterOption>\n  </ProductFilterGroup>\n</ProductFilters>',
  examples: [
    "product-filters-basic",
    "product-filters-applied",
    "product-filters-in-a-drawer",
    "product-filters-in-the-address",
    "product-filters-many-options",
  ],
  exampleTitles: {
    "product-filters-basic": "Brand, size and price",
    "product-filters-applied": "Chips above the list",
    "product-filters-in-a-drawer": "Chosen first, applied together",
    "product-filters-in-the-address": "Filters that survive a reload",
    "product-filters-many-options": "A search over 200 brands",
  },
  notes: [
    {
      id: "counts",
      title: "What a count means",
      text: "A count is what people would get with the option, so work it out with what is chosen in the other groups, and without this group's own choice: options of one group add up. An option keeps its place when its count changes. With `count={0}` it is muted and can't be chosen, and one that is on can still be taken off.",
    },
    {
      id: "nothing-hidden",
      title: "No filter that is on and can't be seen",
      text: "A chosen option shows even where its group is folded to the first eight. One that has left your data stands at the top of its group with the name it had, and its chip stays. A closed group says how many are chosen in it.",
    },
    {
      id: "drawer",
      title: "In a drawer, all at once",
      text: 'Put a second ProductFilters with `mode="apply"` inside the content of the drawer. What is chosen there is a draft until ProductFilterApply is pressed. The content goes when the drawer closes, and the draft with it. `onDraftChange` tells you what to count for `results`. Around the drawer and the chips on the page stands the first one, with the same `value`.',
    },
    {
      id: "address",
      title: "Filters in the address",
      text: "The options of a group are a list of strings in the order of the options, so one choice has one address. useAddressState keeps them there, as in the example above. In a shop whose pages come from a server, Shop Query reads and writes the same lists and ranges, and starts at page 1 with each new filter.",
      code: "const query = readShopQuery(coats, await searchParams);\n\n<ProductFilters\n  value={{ brand: query.brand, price: query.price }}\n  onValueChange={(next) => router.push(shopQueryHref(coats, query, next, address))}\n/>",
    },
    {
      id: "popovers",
      title: "Groups in popovers",
      text: "On a wide page a group can stand in a popover of its own, in a row above the list. With `collapsible={false}` it has its label as a heading. The chips know the names in it while it is closed.",
      code: '<Popover>\n  <PopoverTrigger render={<Button variant="outline" />}>Brand</PopoverTrigger>\n  <PopoverContent>\n    <ProductFilterGroup name="brand" label="Brand" collapsible={false}>\n      {…}\n    </ProductFilterGroup>\n  </PopoverContent>\n</Popover>',
    },
    {
      id: "slow-answers",
      title: "While the server looks",
      text: "Change `value` at once and mark the list as busy, as Product Grid does with `busy`. The filters stay as they are, so people can go on choosing.",
    },
  ],
  props: [
    { component: "ProductFilters", rows: root, inherits: renderNote("div") },
    {
      component: "ProductFilterGroup",
      rows: group,
      inherits: {
        text: "Also takes any fieldset attribute. See",
        label: "HTML's fieldset element",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fieldset",
      },
    },
    {
      component: "ProductFilterOption",
      rows: option,
      inherits: {
        text: "Also takes any label attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "ProductFilterApplied",
      rows: applied,
      inherits: {
        text: "Draws nothing without a filter. Also takes any ul attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "ProductFilterClear",
      rows: clear,
      inherits: {
        text: "Is only there while there is something to clear. Also takes any other prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "ProductFilterApply",
      rows: {
        children: {
          type: "ReactNode",
          description:
            'Words of your own. Default "Show 24 products", with the number from `results`.',
        },
      },
      inherits: {
        text: "Applies the draft. Takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      look: ["list", "chips", "swatches"],
      type: ["multiple", "single"],
      state: ["open", "closed", "folded options", "with search", "nothing left"],
    },
    except: [
      {
        when: { look: ["swatches"], state: ["with search"] },
        why: "A handful of colours needs no search.",
      },
      {
        when: { look: ["swatches"], type: ["single"], state: ["folded options"] },
        why: "It folds as several colours do.",
      },
    ],
  },
  size: {
    limit: 6500,
    why: "It is seven parts in three looks, with a draft, chips that know the names of closed groups, and a focus that follows what is taken off.",
  },
  keyboard: [
    { keys: "Enter or Space on a group's label", action: "Opens and closes the group." },
    { keys: "Space on an option", action: "Puts it on or takes it off." },
    {
      keys: "Arrow keys in a group of one",
      action: "Choose the next or the one before, in a list and with swatches.",
    },
    {
      keys: "Enter or Space on a chip",
      action:
        "Takes the filter off. The focus goes to the next chip, then the one before, then to the group.",
    },
    {
      keys: "Enter or Space on “Show 14 more”",
      action: "Shows them. The focus goes to the first of them.",
    },
  ],
  accessibility:
    "Each group is a fieldset with its label as the name, and the label is a button that says whether it is open and how many are chosen. Options are checkboxes, or radio buttons in a group of one, named “Linen 12 products”. An option without products is marked as disabled and still takes the focus, so that nobody who has just taken it off loses their place. A chip is a button “Remove filter: Linen”. `results` is read when it changes.",
  motion:
    "A group opens and closes in 150ms, and its arrow turns. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-product-filters-height",
      default: "2.25rem",
      description: "The least height of a line to tick. Under a finger it's 44px at least.",
      part: "product-filter-option",
    },
  ],
} as const satisfies Item;

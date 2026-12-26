import type { StockStatusOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<StockStatusOwnProps> = {
  status: {
    type: '"in-stock" | "low" | "pre-order" | "back-order" | "out-of-stock" | "discontinued" | null',
    description: "The state. It wins over count. A word that isn't one of these counts as none.",
  },
  count: {
    type: "number | null",
    description:
      "How many there are, from which the state is worked out. Less than 0 is out of stock too. Without a number and without a status nothing is drawn.",
  },
  lowAt: {
    type: "number",
    default: "5",
    description: "From this number down it says how few are left. 0 turns that off.",
  },
  exact: {
    type: "boolean",
    default: "false",
    description: "Shows the number above lowAt too: 4,382 in stock.",
  },
  detail: {
    type: "ReactNode",
    description:
      "More words after the state, such as when it ships. A dot keeps them for screen readers and its title.",
  },
  variant: {
    type: '"text" | "badge" | "dot"',
    default: '"text"',
    description:
      "An icon with words, a chip with words, or a dot whose words are read and shown under a mouse.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Text of 12 or 14px, and the icon or dot that goes with it.",
  },
  labels: {
    type: "Partial<StockStatusLabels>",
    description:
      "The words for each status, as text or as a function that is given the number, or null when none is shown.",
  },
};

export default {
  kind: "component",
  id: "stock-status",
  title: "Stock Status",
  description: "Says whether something can be bought: in stock, a few left, to order or gone.",
  category: "commerce",
  keywords: ["availability", "inventory", "sold out", "low stock", "pre-order", "back in stock"],
  imports: ["StockStatus"],
  usage: "export function Availability() {\n  return <StockStatus count={3} />;\n}",
  examples: [
    "stock-status-basic",
    "stock-status-from-a-count",
    "stock-status-with-a-date",
    "stock-status-in-a-table",
    "stock-status-your-language",
  ],
  exampleTitles: {
    "stock-status-from-a-count": "From a number",
    "stock-status-with-a-date": "When it ships",
    "stock-status-in-a-table": "Dots in a table",
    "stock-status-your-language": "Your own words",
  },
  notes: [
    {
      id: "unknown",
      title: "A stock you don't know",
      text: "With `count={undefined}` or `null` nothing is drawn, because unknown isn't in stock. So you can pass what your shop system sends, also while it is loading.",
    },
    {
      id: "gone-or-later",
      title: "Gone, or only later",
      text: "Out of stock ends a visit. If people can still order, say `pre-order` or `back-order` and put the date in `detail`. `discontinued` tells them not to wait. The count can't know these three, so pass a `status`.",
      code: '<StockStatus\n  status={item.count === 0 && item.shipsOn ? "back-order" : undefined}\n  count={item.count}\n  detail={item.shipsOn}\n/>',
    },
    {
      id: "changes",
      title: "When the choice changes",
      text: "It isn't a live region. If the state changes with a size or a colour, read it out together with the new price, once, or put both in one element with `aria-live`.",
    },
  ],
  props: [{ component: "StockStatus", rows: ownProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["text", "badge", "dot"],
      size: ["sm", "md"],
      status: ["in-stock", "low", "pre-order", "back-order", "out-of-stock", "discontinued"],
    },
  },
  accessibility:
    "Plain words to a screen reader, and the icon is hidden. Each state has an icon of its own shape. The dot has four forms, for there, few, to order and gone, and its words are read in its place. A finger can't open its title, so put a legend beside a table of dots.",
  variables: [
    {
      name: "--glowyx-stock-status-dot-size",
      default: "0.5rem",
      description: "How large the dot is.",
      part: "stock-status-dot",
    },
  ],
} as const satisfies Item;

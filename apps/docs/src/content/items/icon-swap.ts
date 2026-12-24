import type { IconSwapOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const iconSwapProps: PropDocs<IconSwapOwnProps> = {
  icons: {
    type: "Record<Key, ReactNode>",
    description:
      "Required. The icons by name. Their order counts for the movements that have a direction.",
  },
  value: {
    type: "Key",
    description:
      "Required. The name of the icon that shows. TypeScript takes only the names in icons. For any other the box stays empty, with a warning while you develop.",
  },
  effect: {
    type: '"fade" | "scale" | "turn" | "slide" | "flip"',
    default: '"scale"',
    description:
      "How one gives way to the next: a fade; with a change of size; with a quarter turn as well; past each other; or like the two sides of a card.",
  },
  direction: {
    type: '"up" | "down"',
    default: '"up"',
    description:
      "For slide: where the icons move when a later one comes. An earlier one comes the other way.",
  },
  duration: { type: "number", default: "0.18", description: "Seconds that a change takes." },
  size: {
    type: '"sm" | "md" | "lg" | number',
    default: "as large as the largest icon",
    description:
      "The box, which the icons fill: 16, 20 or 24px, or a number of px, all of which grow with the text. An icon with a size class of its own keeps that.",
  },
  label: {
    type: "string",
    description:
      "What the icon that shows says, for one that stands alone. Without it, screen readers pass over the icon.",
  },
};

export default {
  kind: "icon",
  id: "icon-swap",
  title: "Icon Swap",
  description: "Changes one icon for another with a short movement, whatever the icons are.",
  category: "icons",
  keywords: ["swap", "morph", "switch icon", "transition", "crossfade", "flip", "animated icon"],
  imports: ["IconSwap"],
  usageImports: [{ from: "lucide-react", names: ["LayoutGridIcon", "ListIcon"] }],
  usage:
    'export function ViewIcon({ view }: { view: "list" | "grid" }) {\n  return <IconSwap icons={{ list: <ListIcon />, grid: <LayoutGridIcon /> }} value={view} />;\n}',
  examples: ["icon-swap-basic", "icon-swap-with-lucide", "icon-swap-view-switch"],
  notes: [
    {
      id: "drawn",
      title: "Pairs with a change of their own",
      text: "Some pairs have an icon whose lines turn into each other, which looks better than a swap. Take Menu Close Icon for a menu that opens, Copy Check Icon for something copied, Plus Toggle Icon for a plus and a minus, and Chevron Toggle Icon for open and closed.",
    },
    {
      id: "order",
      title: "The order of the icons",
      text: "The icons lie in a row in the order you give them. A later one comes from one side and an earlier one from the other, so a way back is the way there turned round. A change in mid-flight goes on from where it is, and never waits for the one before.",
    },
    {
      id: "many",
      title: "All of them are in the page",
      text: "Nothing is ever taken out, which is why the box keeps its size. It suits two to about ten icons. To show one out of a hundred, render only the icon you need.",
    },
  ],
  props: [
    {
      component: "IconSwap",
      rows: iconSwapProps,
      inherits: {
        text: "Also takes className, a ref and any attribute of a span, but no children. All of them on",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/span",
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  accessibility:
    "Hidden from screen readers unless `label` names it. The label is yours to change with the icon. In a button, leave it out and let the button carry the name. The icons that don't show can't be seen by a screen reader or pressed.",
  motion:
    "Every change takes 180 ms unless `duration` says otherwise, without a bounce. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;

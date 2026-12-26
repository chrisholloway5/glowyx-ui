import type { ParcelStateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const parcelStateIconProps: PropDocs<ParcelStateIconOwnProps> = {
  state: {
    type: '"waiting" | "packed" | "moving" | "at-door" | "delivered" | "returned" | "problem"',
    default: '"waiting"',
    description:
      "Where the parcel is: waiting to be packed, packed, on its way, at the door, delivered, on its way back, or held up.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "parcel-state-icon",
  title: "Parcel State Icon",
  description: "A parcel from packed to on its way to handed over, or on its way back.",
  category: "icons",
  keywords: ["package", "shipping", "delivery", "tracking", "order", "return", "courier"],
  imports: ["ParcelStateIcon"],
  usage:
    'export function Parcel({ delivered }: { delivered: boolean }) {\n  return (\n    <p className="flex items-center gap-2">\n      <ParcelStateIcon state={delivered ? "delivered" : "moving"} />\n      {delivered ? "Delivered" : "On its way"}\n    </p>\n  );\n}',
  examples: [
    "parcel-state-icon-basic",
    "parcel-state-icon-tracking",
    "parcel-state-icon-orders",
    "parcel-state-icon-sizes",
  ],
  notes: [
    {
      id: "one-element",
      title: "Keep it in its place",
      text: "The lids shut, the lines of speed appear and the tick draws itself only when the same icon goes from one state to the next. Change `state` on one `ParcelStateIcon`, and don't show another one for each state.",
    },
    {
      id: "skipped",
      title: "States that are skipped",
      text: "A carrier often reports two steps at once. The parcel then goes straight from what it shows to the last one and doesn't play what lies between.",
    },
    {
      id: "carrier",
      title: "What a carrier reports",
      text: "Carriers have dozens of words for where a parcel is. Sort them into these seven, and keep the carrier's own words for the text beside the icon.",
      code: 'const states = {\n  LABEL_CREATED: "waiting",\n  PICKED_UP: "moving",\n  OUT_FOR_DELIVERY: "moving",\n  ADDRESS_ISSUE: "problem",\n  DELIVERED: "delivered",\n} as const;',
    },
  ],
  props: [{ component: "ParcelStateIcon", rows: parcelStateIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["waiting", "packed", "moving", "at-door", "delivered", "returned", "problem"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    "Hidden from screen readers, so put the state in words beside it. Where there is no room for words, say it in label. Each state has a shape of its own and needs no colour. In right-to-left text the parcel moves to the left and comes back from there; the tick isn't turned round.",
  motion:
    "The lids shut in 200 ms and the tape runs down after them. The box moves to its new place in a quarter of a second, and then the lines, the roof, the arrow or the tick draw themselves, all of it within half a second. It is CSS alone, and nothing plays for a state the page opens with. With reduced motion every change is instant.",
} as const satisfies Item;

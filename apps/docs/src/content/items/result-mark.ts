import type { ResultMarkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const resultMarkProps: PropDocs<ResultMarkOwnProps> = {
  result: {
    type: '"success" | "error" | "warning" | "info"',
    default: '"success"',
    description: "How it ended, which sets the mark and the colour.",
  },
  variant: {
    type: '"ring" | "solid" | "seal"',
    default: '"ring"',
    description: "A fine ring, a filled disc, or a filled seal with a scalloped edge.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "48, 72 or 112px, which grow with the text. The halo comes on top.",
  },
  animated: {
    type: "boolean",
    default: "true",
    description: "Draws itself once when it appears, and each new result after that.",
  },
  onDrawn: {
    type: "() => void",
    description:
      "Called once for each result as soon as its mark stands: about 650 ms after it appeared, or right after mounting when nothing moves or the drawing ended before the script came.",
  },
  halo: {
    type: "boolean",
    default: "true",
    description: "The soft light behind it, which takes no room.",
  },
  label: {
    type: "string",
    description:
      "What it says, for one that stands alone. Without it, screen readers pass over the mark.",
  },
};

export default {
  kind: "component",
  id: "result-mark",
  title: "Result Mark",
  description: "A large tick, cross or sign that draws itself for the end of a task.",
  category: "feedback",
  keywords: [
    "success",
    "checkmark",
    "tick",
    "payment received",
    "thank you page",
    "error",
    "animated check",
  ],
  imports: ["ResultMark"],
  usage:
    'export function PaymentReceived() {\n  return (\n    <div className="grid justify-items-center gap-6 text-center">\n      <ResultMark />\n      <h1 className="text-xl font-semibold">Payment received</h1>\n    </div>\n  );\n}',
  examples: [
    "result-mark-basic",
    "result-mark-looks",
    "result-mark-payment",
    "result-mark-in-a-dialog",
    "result-mark-second-try",
  ],
  notes: [
    {
      id: "words",
      title: "The words beside it",
      text: "The mark shows how something ended, and a heading beside it has to say so. When the page changes without a new address, move the focus to that heading, as the example in a dialog does: a screen reader then reads it. Give the mark a `label` only where no words stand beside it.",
    },
    {
      id: "halo",
      title: "Room for the halo",
      text: "The halo reaches up to a quarter of the size over the edge and takes no room, so it never moves anything or makes a page scroll. Leave a gap of 16px or more to the text below, or set `halo={false}`.",
    },
    {
      id: "colour",
      title: "Another colour",
      text: "The whole drawing has one text colour, so one class changes it. What stays is the sign on a filled mark, and the sign and the yellow halo of a warning.",
      code: '<ResultMark className="text-primary" />',
    },
  ],
  props: [{ component: "ResultMark", rows: resultMarkProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["ring", "solid", "seal"],
      result: ["success", "error", "warning", "info"],
      size: ["sm", "md", "lg"],
      halo: [true, false],
    },
  },
  accessibility:
    "Hidden from screen readers unless it has a label, which makes it an image with that name. Each result has a mark of its own, so nobody has to tell them by colour. In forced colours the mark has the system's colours and no halo.",
  motion:
    "The ring closes, or the disc grows, in 350 ms. The mark then draws itself in 200 while the halo widens once, and after 650 ms all is still. It is CSS alone, so it also plays on a page from the server before any script. A new result draws only its mark. With reduced motion the mark is there at once, and onDrawn is still called.",
  variables: [
    {
      name: "--glowyx-result-mark-size",
      default: "4.5rem",
      description: "How large it is.",
    },
  ],
} as const satisfies Item;

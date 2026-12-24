import type { AutoHeightOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const autoHeightProps: PropDocs<AutoHeightOwnProps> = {
  duration: {
    type: "number",
    default: "0.25",
    description: "How long a move takes, in seconds. 0 for none.",
  },
  axis: {
    type: '"y" | "both"',
    default: '"y"',
    description:
      'With "y" it follows the height, and is as wide as the page around it lets it be. With "both" it is as wide as its content, as in a toolbar, and follows the width too.',
  },
  onSettled: {
    type: "() => void",
    description:
      "Runs when the box has the size of its new content, also when it took it at once, as with reduced motion. Not for a panel inside that opens at its own pace.",
  },
};

export default {
  kind: "effect",
  id: "auto-height",
  title: "Auto Height",
  description: "A box that grows and shrinks smoothly when what is in it changes.",
  category: "interactive-effects",
  keywords: [
    "animate height auto",
    "smooth resize",
    "height transition",
    "layout shift",
    "resizable panel",
    "load more",
  ],
  imports: ["AutoHeight", "Button"],
  clientUsage: true,
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Address() {\n  const [more, setMore] = useState(false);\n  return (\n    <div>\n      <AutoHeight>\n        <p>12 Harbour Street</p>\n        {more && <p>Ring twice, the bell is slow.</p>}\n      </AutoHeight>\n      <Button onClick={() => setMore(!more)}>{more ? "Less" : "More"}</Button>\n    </div>\n  );\n}',
  notes: [
    {
      id: "when",
      title: "When it moves",
      text: "Whenever its content gets another height: a message appears, a list gets more rows, a picture loads. It takes the new height at once when it mounts, when the window or the page around it gets wider or narrower, in a hidden tab, and in a panel that isn't shown.",
    },
    {
      id: "open-and-close",
      title: "To open and close something",
      text: "Use Collapsible or Accordion: they have the button, its state for screen readers, and a panel that leaves the page. Inside Auto Height they open at their own pace, and the box goes along.",
    },
    {
      id: "what-goes-inside",
      title: "What goes inside",
      text: 'Put the box around all that changes, and leave it there: a box that mounts together with its content has nothing to move from. In a popover that is as wide as its content, use `axis="both"`.',
    },
  ],
  examples: [
    "auto-height-load-more",
    "auto-height-form-errors",
    "auto-height-dialog",
    "auto-height-toolbar",
  ],
  props: [{ component: "AutoHeight", rows: autoHeightProps, inherits: renderNote("div") }],
  // It has no look of its own, only a way to move.
  variants: null,
  accessibility:
    "It adds no role and announces nothing: if new content matters to somebody who doesn't see it, say so in a live region. The focus stays where it is. What stands below the box moves, so use it for changes that the person has just set off.",
  motion:
    "One short move that slows down towards its end and never goes past it. A change on the way goes on from the height on screen. The box is cut off only while it moves, so shadows, focus rings and popups are whole at rest. The page is laid out again in every frame of a move, as with every height that changes. With reduced motion the new height is there at once.",
} as const satisfies Item;

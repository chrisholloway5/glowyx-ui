import type { UseIsCutOptions, UseIsCutReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseIsCutOptions> = {
  axis: {
    type: '"inline" | "block" | "both"',
    default: '"both"',
    description:
      "What to look at: inline the width, for one line that ends in dots; block the height, for a text with a limited number of lines.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops the measuring. cut is then false.",
  },
};

const rows: PropDocs<UseIsCutReturn> = {
  ref: {
    type: "RefCallback<HTMLElement>",
    description: "Goes on the element whose text may be cut: the one that hides what is too long.",
  },
  cut: {
    type: "boolean",
    description: "true while some of the text can't be seen. false on a server.",
  },
};

export default {
  kind: "hook",
  id: "use-is-cut",
  title: "useIsCut",
  description: "Tells whether a text is cut off by its box, and keeps telling as either changes.",
  category: "hooks",
  keywords: [
    "truncate",
    "ellipsis",
    "overflow",
    "line clamp",
    "tooltip when truncated",
    "text too long",
    "read more",
  ],
  imports: ["useIsCut"],
  usage:
    'export function FileName({ name }: { name: string }) {\n  const { ref, cut } = useIsCut();\n\n  return (\n    <p ref={ref} title={cut ? name : undefined} className="truncate">\n      {name}\n    </p>\n  );\n}',
  clientUsage: true,
  examples: ["use-is-cut-file-names", "use-is-cut-lines"],
  exampleTitles: {
    "use-is-cut-file-names": "A tooltip only where one is needed",
    "use-is-cut-lines": "A button only for a text that goes on",
  },
  notes: [
    {
      id: "when",
      title: "When it measures",
      text: "When the element first has a size, when its size changes, when the component that calls the hook renders, when a font arrives and when the page is zoomed. A text that changes in a child, while that component doesn't render, goes unnoticed: call the hook in the child.",
    },
    {
      id: "same-size",
      title: "Don't let the answer change the box",
      text: "What you show when `cut` is `true` must not take room from the text, or give it more. Otherwise the text is cut, then fits, then is cut again, without end. Put the button under the text, not beside it.",
    },
    {
      id: "own-ref",
      title: "With a ref of your own",
      text: "`ref` is a function. If you need the element as well, call both:",
      code: "<p\n  ref={(element) => {\n    ref(element);\n    paragraph.current = element;\n  }}\n>",
    },
  ],
  signature: "useIsCut(options?: UseIsCutOptions): UseIsCutReturn",
  parameters: { "options.axis": options.axis, "options.disabled": options.disabled },
  returns: {
    type: "UseIsCutReturn",
    description: "The ref for the element, and the answer.",
    rows,
  },
  accessibility:
    "A screen reader reads the whole text, cut or not. It is people who see it that miss the rest: show it in a way that works without a mouse, such as a tooltip on something that takes the focus, or a button that opens the text.",
  motion:
    "Nothing moves. All elements with this hook share one ResizeObserver, and are measured together: a table with 2,000 cells makes the browser lay out the page once, not 2,000 times.",
} as const satisfies Item;

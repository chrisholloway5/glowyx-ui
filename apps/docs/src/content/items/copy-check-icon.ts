import type { CopyCheckIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const copyCheckIconProps: PropDocs<CopyCheckIconOwnProps> = {
  on: onRow("Shows the tick."),
  shape: {
    type: '"sheets" | "link" | "clipboard"',
    default: '"sheets"',
    description:
      "What is being copied: two sheets, the link of a chain, or a clipboard, which stays and gets the tick on its board.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "copy-check-icon",
  title: "Copy Check Icon",
  description: "A copy symbol that turns into a tick once something is copied.",
  category: "icons",
  keywords: ["copy", "copied", "clipboard", "tick", "checkmark", "copy link", "animated icon"],
  imports: ["CopyCheckIcon"],
  usage:
    "export function CopyState({ copied }: { copied: boolean }) {\n  return <CopyCheckIcon on={copied} />;\n}",
  picture: { example: "copy-check-icon-shapes" },
  examples: ["copy-check-icon-basic", "copy-check-icon-with-a-word", "copy-check-icon-shapes"],
  notes: [
    {
      id: "back",
      title: "Turning it back",
      text: "The icon holds no timer. Set `on` when the text is copied and take it back after about two seconds, as the examples do. Set it only once the clipboard has the text: a tick after a failed copy is worse than none.",
    },
    {
      id: "colour",
      title: "A green tick",
      text: "The icon has the colour of the text around it. While `on` is set it has the attribute `data-on`, so one class colours the tick alone. The tick differs from the copy symbol by its shape as well, so nobody has to see the colour.",
      code: '<CopyCheckIcon on={copied} className="data-on:text-success" />',
    },
  ],
  props: [{ component: "CopyCheckIcon", rows: copyCheckIconProps, inherits: svgNote }],
  variants: {
    axes: {
      shape: ["sheets", "link", "clipboard"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      {
        when: { shape: ["link"], state: ["on"] },
        why: "The link gives way to the same tick as the sheets.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so the word has to come from you: put "Copied" in an element with role="status" that is in the page from the start, or screen readers may miss it.',
  motion:
    "The drawing shrinks and fades while the tick draws itself, in just under 300 ms. The way back is a fade of 150 ms. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;

import type { CopyButtonOwnProps, CopyButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CopyButtonOwnProps> = {
  value: {
    type: "string | (() => string | Promise<string>)",
    description:
      "Required. The text to copy, or a function that makes or fetches it when the button is pressed. While it fetches, the button shows a spinner and ignores presses.",
  },
  label: {
    type: "string",
    default: '"Copy"',
    description:
      "What a press does: the button's name, and the word in its tooltip or on it. With several on a page, say what each copies.",
  },
  copiedLabel: {
    type: "string",
    default: '"Copied"',
    description: "What it shows and says once the text is on the clipboard.",
  },
  errorLabel: {
    type: "string",
    default: '"Not copied"',
    description: "What it shows and says when the text could not be copied.",
  },
  showLabel: {
    type: "boolean",
    default: "false",
    description:
      "Shows the word beside the icon, in place of a tooltip. The button is as wide as the longest of the three words from the start.",
  },
  resetAfter: {
    type: "number",
    default: "2000",
    description: "How long the tick or the cross stays, in milliseconds.",
  },
  shape: {
    type: '"sheets" | "link" | "clipboard"',
    default: '"sheets"',
    description: "What the icon shows.",
  },
  variant: {
    type: '"ghost" | "outline" | "secondary"',
    default: '"ghost"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "24, 32, 40 or 44px high.",
  },
  tooltipSide: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"top"',
    description: "The side the tooltip shows on. It moves to the other side if there is no room.",
  },
  onCopied: {
    type: "(text: string) => void",
    description: "Called with the text once it is on the clipboard.",
  },
  onCopyError: {
    type: "(error: unknown) => void",
    description:
      "Called with what your function threw, or with an Error when the browser refused to copy.",
  },
  children: {
    type: "ReactNode",
    description:
      "An icon in place of the copy symbol. It gives way to the tick and the cross as well.",
  },
};

const copyButtonProps = {
  ...ownProps,
  onClick: {
    type: "(event) => void",
    description: "Runs before the copy. Call event.preventDefault() in it and nothing is copied.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the button and takes it out of use.",
  },
} satisfies Partial<PropDocs<CopyButtonProps>>;

export default {
  kind: "component",
  id: "copy-button",
  title: "Copy Button",
  description: "Copies text to the clipboard and says that it did.",
  category: "forms",
  keywords: [
    "copy to clipboard",
    "clipboard button",
    "copy link",
    "copy code",
    "copied",
    "share link",
  ],
  imports: ["CopyButton"],
  usage: '<CopyButton value="npm install glowyx-ui" label="Copy the command" />',
  examples: [
    "copy-button-basic",
    "copy-button-with-label",
    "copy-button-in-a-field",
    "copy-button-in-a-code-block",
    "copy-button-fetched",
    "copy-button-refused",
  ],
  exampleTitles: {
    "copy-button-with-label": "With a word",
    "copy-button-in-a-field": "At the end of a field",
    "copy-button-in-a-code-block": "In the corner of a code block",
    "copy-button-fetched": "A link that is made on the press",
    "copy-button-refused": "When there is nothing to copy",
  },
  notes: [
    {
      id: "fetched",
      title: "Text that has to be fetched",
      text: "Give `value` the function itself. Don't fetch in a handler of your own and copy afterwards: browsers let a page copy only as the answer to a press, and Safari forgets the press after an `await`.",
      code: '// Your own function, which answers with a promise of the text\n<CopyButton value={makeLink} label="Copy an invitation" showLabel />',
    },
    {
      id: "honest",
      title: "A tick only when it worked",
      text: "The tick comes once the text is on the clipboard, and a cross when it isn't: the browser may refuse, or your function may fail. On plain http and inside a dialog the button copies in an older way, by itself. In a frame, the page around it may have to allow `clipboard-write`.",
    },
    {
      id: "many",
      title: "One in each row",
      text: "Each button keeps its own tick. Name what each copies, such as Copy the key of Garden, or a screen reader lists twenty buttons called Copy. Put them in one `TooltipProvider`, and the tooltips of neighbours open at once.",
    },
    {
      id: "something-else",
      title: "Copying from something else",
      text: "For an entry of a menu, or a button that looks quite different, take `useCopy`. It does the copying of this button and leaves the looks to you.",
    },
  ],
  props: [
    {
      component: "CopyButton",
      rows: copyButtonProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
  ],
  variants: {
    axes: {
      variant: ["ghost", "outline", "secondary"],
      size: ["xs", "sm", "md", "lg"],
      content: ["icon", "word"],
      state: ["default", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the button, and shows its tooltip at once." },
    { keys: "Enter or Space", action: "Copies. Focus stays on the button." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "Copied or Not copied is said once to screen readers, politely, and again for each further press. An icon alone keeps its label as its name, and the tooltip shows the outcome. With a word on it, the button's name is the word that shows, so people who press buttons by speaking can say what they see. The tick and the cross differ in shape as well as in colour.",
  motion:
    "The tick draws itself in just under 300 ms, and the way back is a short fade. With reduced motion both are instant, and the spinner stands still.",
} as const satisfies Item;

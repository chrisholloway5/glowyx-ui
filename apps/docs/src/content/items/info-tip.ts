import type { InfoTipOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import { alignRow, collisionPaddingRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<InfoTipOwnProps> = {
  label: {
    type: "string",
    description:
      'What the button explains, such as "About the tax number". It names the button and the popup. Required with the icon; with text it is the word by default.',
  },
  children: {
    type: "ReactNode",
    description: "The explanation: a sentence or two, a link, or a short list.",
  },
  text: {
    type: "string",
    description: "A word within a sentence, with a dotted line, in place of the icon.",
  },
  icon: { type: "ReactNode", description: "Another icon in place of the i in a circle." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The icon has 14 or 16px. Around it 24px take the press.",
  },
  tone: { type: '"muted" | "primary"', default: '"muted"', description: "The icon's colour." },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes. details.reason says what did it.",
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description: "Called once its movement is over.",
  },
  delay: {
    type: "number",
    default: "300",
    description: "How long a mouse rests on it before it opens, in milliseconds.",
  },
  side: sideRow("the popup", "the button", '"top"'),
  sideOffset: {
    type: "number",
    default: "8",
    description: "The gap between the button and the popup, in pixels. Its point takes 6 of them.",
  },
  align: alignRow("the popup", "the button"),
  collisionPadding: collisionPaddingRow("the popup"),
  container: containerRow("the popup"),
};

export default {
  kind: "component",
  id: "info-tip",
  title: "Info Tip",
  description: "A small button beside a label that explains a term, by mouse, finger and keys.",
  category: "forms",
  keywords: ["help icon", "question mark", "toggletip", "hint", "glossary", "tooltip on touch"],
  imports: ["Field", "FieldLabel", "InfoTip", "InfoTipLabel", "Input"],
  usage:
    'export function TaxNumber() {\n  return (\n    <Field>\n      <InfoTipLabel>\n        <FieldLabel>Tax number</FieldLabel>\n        <InfoTip label="About the tax number">\n          Eleven digits, at the top of your last letter from the tax office.\n        </InfoTip>\n      </InfoTipLabel>\n      <Input />\n    </Field>\n  );\n}',
  examples: ["info-tip-label", "info-tip-link", "info-tip-word", "info-tip-checkbox"],
  exampleTitles: {
    "info-tip-label": "Beside a label",
    "info-tip-link": "With a link",
    "info-tip-word": "A word in a sentence",
    "info-tip-checkbox": "Beside a checkbox",
  },
  notes: [
    {
      id: "when",
      title: "First, a description",
      text: "What most people need to fill in a field belongs in a `FieldDescription`, where everybody sees it. An Info Tip is for what a few want to know. A Tooltip is no help here: a finger can't open it, and nobody can reach a link in it.",
    },
    {
      id: "beside",
      title: "Beside the label, not in it",
      text: "A label may hold no second control, and the name of the field would take in the button's. `InfoTipLabel` lays out the two in one line. The button stays with the last word of a label that breaks onto a second line.",
    },
  ],
  props: [
    { component: "InfoTip", rows, inherits: everyPropOf("popover", "Base UI Popover Trigger") },
    {
      component: "InfoTipLabel",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      trigger: ["icon", "word"],
      size: ["sm", "md"],
      tone: ["muted", "primary"],
      side: ["top", "right", "bottom", "left"],
      state: ["closed", "open"],
    },
    except: [
      {
        when: { trigger: ["word"], tone: ["primary"] },
        why: "A word has the colour of its sentence.",
      },
      { when: { trigger: ["word"], size: ["sm"] }, why: "A word has the size of its sentence." },
      {
        when: { state: ["closed"], side: ["right", "bottom", "left"] },
        why: "Only an open one has a side.",
      },
      { when: { state: ["open"], size: ["sm"] }, why: "The popup is the same." },
      { when: { state: ["open"], tone: ["primary"] }, why: "The popup is the same." },
    ],
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action:
        "Opens it, and closes it again. The focus stays on the button, but goes into a popup that has a link in it or that scrolls.",
    },
    {
      keys: "Escape",
      action: "Closes it and nothing else: a dialog around it stays open.",
    },
  ],
  accessibility:
    "A button that says what it explains and whether it is open. Screen readers read the explanation when a press opens it. Two are never open at once. A mouse can move into the popup, to follow a link or to mark a word. In print the explanation stands in brackets in place of the button.",
  motion: "The popup fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;

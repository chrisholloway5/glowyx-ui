import type {
  ChangeSummaryDialogOwnProps,
  ChangeSummaryLabels,
  ChangeSummaryOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ChangeSummaryOwnProps> = {
  changes: {
    type: "readonly SummaryChange[]",
    description:
      "What differs: name, label, before, after, and section, effect and tone. Required.",
  },
  onTakeBack: {
    type: "(name: string) => void",
    description: "Takes one back. Without it there is no button.",
  },
  empty: {
    type: "ReactNode",
    default: '"Nothing to save"',
    description: "What stands there with no change.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the sections' headings.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The text and the gaps." },
  labels: {
    type: "Partial<ChangeSummaryLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const dialogProps: PropDocs<Omit<ChangeSummaryDialogOwnProps, keyof ChangeSummaryOwnProps>> = {
  open: { type: "boolean", description: "Whether it is open." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  children: { type: "ReactElement", description: "What opens it, such as a Button." },
  onSave: {
    type: "() => unknown",
    description:
      "Saves. With a promise the dialog stays until it settles; a rejection is shown, and it can be tried again. Required.",
  },
  title: { type: "ReactNode", default: '"Check your changes"', description: "The title." },
  description: { type: "ReactNode", description: "Read out after the title." },
};

const word = (description: string, value: string) => ({
  type: "string",
  default: value,
  description,
});

const labelRows: PropDocs<ChangeSummaryLabels> = {
  before: word("Before the old value.", "Before"),
  now: word("Before the new value.", "Now"),
  empty: word("Stands for a value that is not there.", "empty"),
  warning: word("Read before the name of a change with the tone warning.", "Warning"),
  takeBack: word("The button of a change.", "Take back"),
  takeBackName: {
    type: "(label: string) => string",
    default: "Take back the change of Price",
    description: "What a screen reader reads for that button.",
  },
  more: word("Folds a long value open.", "More"),
  less: word("Folds it again.", "Less"),
  ofValue: {
    type: '(label: string, when: "before" | "after") => string',
    default: "of Price before the change",
    description: "Read after More and Less, so that one can be told from the next.",
  },
  nothing: word("With no change.", "Nothing to save"),
  title: word("The dialog's title.", "Check your changes"),
  save: word("The dialog's button.", "Save"),
  cancel: word("The dialog's other button.", "Cancel"),
  close: word(
    "Takes the place of Save with nothing left, and names the button in the corner.",
    "Close",
  ),
  failed: word("When onSave fails without a message.", "That didn’t work. Try again."),
};

export default {
  kind: "component",
  id: "change-summary",
  title: "Change Summary",
  description: "Lists what will be different before one saves: each field with old and new value.",
  category: "overlays",
  keywords: ["review changes", "confirm changes", "diff", "before and after", "save preview"],
  imports: ["ChangeSummary"],
  usage:
    'export function PriceChange() {\n  return (\n    <ChangeSummary changes={[{ name: "price", label: "Price", before: "9 €", after: "11 €" }]} />\n  );\n}',
  examples: ["change-summary-basic", "change-summary-take-back", "change-summary-in-the-page"],
  exampleTitles: {
    "change-summary-basic": "Before saving",
    "change-summary-take-back": "Taking changes back",
    "change-summary-in-the-page": "In the page, in sections",
  },
  notes: [
    {
      id: "find",
      title: "What your app does",
      text: "It doesn't find the changes: your app compares its form with what is saved and passes the list. Pass values as people read them: a word for yes and no, and a number or a date as it is written in their language. For a bar with Save for the whole page, use a Save Bar.",
    },
  ],
  props: [
    {
      component: "ChangeSummary and ChangeSummaryDialog",
      rows: ownProps,
      inherits: renderNote("div"),
    },
    { component: "ChangeSummaryDialog", rows: dialogProps },
    { component: "labels", rows: labelRows },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves to the buttons of the changes, and in the dialog to Save." },
    { keys: "Escape", action: "Closes the dialog. Not while it saves." },
  ],
  accessibility:
    'A description list for each section. Old and new are told apart by the words "Before" and "Now". Each button names its field. After one is taken back, by the reader or by somebody else, the focus goes to the next one\'s button, at the end to the one before, and with none left to Close or to the empty words.',
} as const satisfies Item;

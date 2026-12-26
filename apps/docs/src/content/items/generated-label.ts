import type {
  GeneratedLabelContentOwnProps,
  GeneratedLabelLabels,
  GeneratedLabelOwnProps,
  GeneratedSurfaceOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const label: PropDocs<GeneratedLabelOwnProps> = {
  label: {
    type: "string",
    default: '"AI"',
    description:
      "What the tag says, or your own sentence for that variant. Without one the sentence is what labels say.",
  },
  variant: {
    type: '"text" | "icon" | "sentence"',
    default: '"text"',
    description: "A tag with a word, a tag with an icon alone, or a sentence without a frame.",
  },
  size: {
    type: '"xs" | "sm" | "md"',
    default: '"md"',
    description:
      "A tag 16, 20 or 22px high, or a sentence of 11, 12 or 13px. As a button it takes a press at least 24px high at every size.",
  },
  state: {
    type: '"generated" | "edited" | "reviewed"',
    default: '"generated"',
    description:
      "Whether it is as the machine wrote it, a person has changed it, or one has checked it.",
  },
  reviewedBy: { type: "string", description: "Who has checked it." },
  reviewedAt: {
    type: "Date | number | string | null",
    description:
      "When that was: a Date, milliseconds or an ISO text with its zone. The day is written.",
  },
  onRevert: {
    type: "() => unknown",
    description:
      "Adds a button back to the generated text once state is edited. If it returns a promise, the button works until that has settled.",
  },
  labels: {
    type: "Partial<GeneratedLabelLabels>",
    description: "The words, for another language: see Labels.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the day. A DateSettingsProvider can set it for all.",
  },
  timeZone: {
    type: "string",
    default: "the visitor's",
    description: "The time zone of the day. A DateSettingsProvider can set it for all.",
  },
  children: {
    type: "ReactNode",
    description: "A GeneratedLabelContent. It makes a button of the label.",
  },
};

const content: PropDocs<GeneratedLabelContentOwnProps> = {
  label: {
    type: "string",
    default: "what the label says",
    description: "Its heading, which names it for screen readers too.",
  },
};

const surface: PropDocs<GeneratedSurfaceOwnProps> = {
  active: { type: "boolean", default: "true", description: "Whether it shines." },
  state: {
    type: '"generated" | "edited" | "reviewed"',
    default: '"generated"',
    description:
      "As at the label. The light is half as bright once it is reviewed, and out once a person has edited it.",
  },
};

const labels: PropDocs<GeneratedLabelLabels> = {
  generated: { type: "string", default: '"AI-generated"', description: "As the machine wrote it." },
  edited: {
    type: "string",
    default: '"AI-generated, edited by a person"',
    description: "Once somebody has changed it.",
  },
  reviewed: {
    type: "(by: string | null, date: string | null) => string",
    default: '"AI-generated, checked by Mara Lind on 12 Dec 2026"',
    description: "Once somebody has checked it. What you haven't given is null.",
  },
  showDetails: {
    type: "(words: string) => string",
    default: '"AI-generated, show details"',
    description: "The name of the button, from the words above.",
  },
  revert: {
    type: "string",
    default: '"Back to the generated text"',
    description: "The button that puts the text back.",
  },
};

export default {
  kind: "component",
  id: "generated-label",
  title: "Generated Label",
  description: "Marks what a machine wrote, explains how it came about, and can put it back.",
  category: "ai",
  keywords: [
    "AI label",
    "AI badge",
    "AI-generated",
    "disclosure",
    "transparency",
    "explainability",
    "provenance",
    "suggested value",
  ],
  imports: ["GeneratedLabel", "GeneratedLabelContent"],
  usage:
    "export function Marked() {\n  return (\n    <GeneratedLabel>\n      <GeneratedLabelContent>\n        <p>Our assistant wrote this from 214 reviews.</p>\n      </GeneratedLabelContent>\n    </GeneratedLabel>\n  );\n}",
  examples: [
    "generated-label-basic",
    "generated-label-in-a-field",
    "generated-label-in-a-table",
    "generated-label-details",
  ],
  exampleTitles: {
    "generated-label-basic": "On a card with a summary",
    "generated-label-in-a-field": "A suggested value, changed and put back",
    "generated-label-in-a-table": "One label for a column",
    "generated-label-details": "A sentence with its details, checked by a person",
  },
  panel: { example: "generated-label-details" },
  notes: [
    {
      id: "button",
      title: "Text or a button",
      text: "Alone the label is plain text, so that nobody presses what does nothing. With a GeneratedLabelContent in it, it is a button that opens the details.",
    },
    {
      id: "place",
      title: "Where it stands",
      text: "Put it beside a heading or a field's label and not into it, or its words become a part of that name. In a table it stands once in the column's header, not in every cell. Whoever selects and copies the text doesn't get the label along, and in print it stays, as words.",
      code: '<Field>\n  <div className="flex items-center gap-2">\n    <FieldLabel>Title</FieldLabel>\n    <GeneratedLabel size="sm" />\n  </div>\n  <Input defaultValue={suggestion} />\n</Field>',
    },
    {
      id: "edited",
      title: "When a person has changed it",
      text: 'You decide when that is: pass `state="edited"`, as soon as the value is another than the suggested one. The tag then loses its light. With `onRevert` a button stands beside it that puts the text back, which is your part.',
    },
    {
      id: "certainty",
      title: "How sure it is",
      text: 'The label claims nothing by itself. If your model says how sure it is, write that into the details, in words: "High for the dose, medium for the rest".',
    },
  ],
  props: [
    { component: "GeneratedLabel", rows: label, inherits: renderNote("span") },
    {
      component: "GeneratedLabelContent",
      rows: content,
      inherits: {
        text: "Also takes every prop of PopoverContent, such as side and size, and of",
        label: "Base UI's Popover.Popup",
        href: baseUi("popover"),
      },
    },
    { component: "GeneratedSurface", rows: { ...surface, render: renderRow } },
    { component: "Labels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["text", "icon", "sentence"],
      size: ["xs", "sm", "md"],
      state: ["generated", "edited", "reviewed"],
    },
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the label: opens its details." },
    { keys: "Escape", action: "Closes them. The focus is back on the label." },
  ],
  accessibility:
    'The tag is read as "AI-generated", since some voices read "AI" as a word. As a button it is "AI-generated, show details". The icons and the light of a GeneratedSurface are decoration: what they mean is in those words. After the way back is pressed by a key, the focus goes on to what follows it, such as the field.',
} as const satisfies Item;

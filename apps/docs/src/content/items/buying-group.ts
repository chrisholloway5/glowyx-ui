import type { BuyingGroupOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<BuyingGroupOwnProps> = {
  people: {
    type: "BuyingPerson[]",
    description:
      'Required. `{ id, name, src?, title?, part, stance, tie?, href? }`. `stance` is for, neutral, against or unknown; `tie` is `{ with, strength: "strong" | "some" | "none", last? }`. Somebody with two parts stands twice.',
  },
  parts: {
    type: "{ id, label, needed? }[]",
    description: "Required. The parts, in the order of their weight. A needed one is missed.",
  },
  onChange: {
    type: "(id, { part?, stance? }, { part }) => unknown",
    description:
      "Changes a part or a stance; the last argument is the part of the changed row. A promise shows the new value until it is refused. Without it there are no selects.",
  },
  onAdd: {
    type: "(part: string) => void",
    description: "For the button of a needed part that nobody has. Without it there is none.",
  },
  view: {
    type: '"parts" | "list"',
    default: '"parts"',
    description: "Under headings of the parts, or one list in the order of the parts.",
  },
  resetKey: {
    type: "string | number",
    description:
      "Which customer this is. Change it for another one: what was waited for or refused is forgotten.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For dates. Without it the reader's own.",
  },
  timeZone: { type: "string", description: "The zone the dates are written in." },
  now: {
    type: "string | number | Date",
    description: "What the age of a talk is counted from. Without it, the clock.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the headings of the parts.",
  },
  labels: { type: "Partial<BuyingGroupLabels>", description: "The words." },
};

export default {
  kind: "component",
  id: "buying-group",
  title: "Buying Group",
  description: "The people at a customer who decide together, for or against, and who is missing.",
  category: "data-display",
  keywords: [
    "buying committee",
    "stakeholder map",
    "decision makers",
    "influence map",
    "sales contacts",
  ],
  imports: ["BuyingGroup"],
  usage:
    '<BuyingGroup\n  parts={[{ id: "pays", label: "Pays", needed: true }]}\n  people={[{ id: "1", name: "Lin Berg", part: "pays", stance: "unknown" }]}\n/>',
  examples: ["buying-group-basic", "buying-group-missing"],
  exampleTitles: { "buying-group-missing": "What is missing, in one list" },
  notes: [
    {
      id: "private",
      title: "These are real people",
      text: "What is written here says what somebody thinks of your offer. Show it only to those who may see it, check that on your server, and remember that a person may ask what you keep about them.",
    },
    {
      id: "not-chart",
      title: "Not who leads whom",
      text: "For the lines of an organisation, use Org Chart.",
    },
  ],
  props: [{ component: "BuyingGroup", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { view: ["parts", "list"], size: ["sm", "md"] } },
  keyboard: [{ keys: "Tab", action: "Through the names with a page, and the selects." }],
  accessibility:
    "Each part is a heading with the list of its people, and unknown is a word of its own, not neutral. The stance is a word with a sign, changed by a select with the person's name, and so is the part. A needed part without anybody is written out with a button to add one. A refused change is said once. Where a person moves to another part, the focus stays on the same control.",
} as const satisfies Item;

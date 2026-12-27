import type { StagePathOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<StagePathOwnProps> = {
  stages: {
    type: "StagePathStage[]",
    description:
      "Required. `{ id, label, needs?, usualDays? }` in their order. `needs` is what has to be done in a stage before the next: `{ id, label, done, href? }`.",
  },
  value: { type: "string", description: "The id of the stage it is in." },
  defaultValue: { type: "string", description: "The stage it starts in. Without it the first." },
  onValueChange: {
    type: "(value, { from, note }) => void",
    description: "Called once a move is done.",
  },
  since: {
    type: "string | number | Date",
    description:
      "Since when it is in this stage: a moment, or a day. Longer than `usualDays` is said. With `value`, give the new one along with it.",
  },
  ends: {
    type: '{ id, label, kind: "won" | "lost" }[]',
    description: "The ways it can end, at any point. A lost one needs a reason.",
  },
  ended: {
    type: "{ id, at?, reason? }",
    description: "How it has ended. Nothing moves then. With `value`, give it after an end.",
  },
  onMove: {
    type: "(to, { from, note }) => unknown",
    description:
      "Moves it, or ends it when `to` is the id of an end. A promise shows the new stage as on its way; a refusal brings the old one back and is said. The question about an end stays open with its reason until it has ended. With `value` and without it there are no buttons.",
  },
  allowBack: { type: "boolean", default: "true", description: "Whether it can go back." },
  allowSkip: {
    type: "boolean",
    default: "false",
    description: "Whether a stage can be left out. Without it a press says which comes first.",
  },
  reasons: {
    type: "string[]",
    description: "The reasons to choose from for a lost one. Without them a field to write in.",
  },
  resetKey: {
    type: "string | number",
    description:
      "Which record this is. Change it when another one is shown: what was open or waiting is forgotten.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The height of the stages." },
  readOnly: { type: "boolean", default: "false", description: "Shows the path without buttons." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For numbers and dates. Without it the reader's own.",
  },
  now: {
    type: "string | number | Date",
    description: "The server's time, for its HTML. In the browser the clock counts.",
  },
  labels: { type: "Partial<StagePathLabels>", description: "The words." },
};

export default {
  kind: "component",
  id: "stage-path",
  title: "Stage Path",
  description: "The stages of a sale or case in one row, with what is needed before the next.",
  category: "data-display",
  keywords: ["sales stages", "pipeline stages", "deal path", "case status", "won or lost"],
  imports: ["StagePath"],
  usage:
    '<StagePath\n  stages={[{ id: "new", label: "New" }, { id: "offer", label: "Offer" }]}\n  defaultValue="new"\n/>',
  examples: ["stage-path-basic", "stage-path-needs", "stage-path-won-lost"],
  exampleTitles: {
    "stage-path-needs": "What is needed before the next",
    "stage-path-won-lost": "Won or lost",
  },
  notes: [
    {
      id: "not-form",
      title: "Not a guide through a form",
      text: "For steps that one person fills in one after the other, use Stepper.",
    },
    {
      id: "check",
      title: "Check on your server",
      text: "The path asks for what is missing, but only your server can stop a move that isn't allowed. Refuse the promise of `onMove` with a reason, and it is said and written.",
    },
    {
      id: "narrow",
      title: "Where there is little room",
      text: "With more than three stages, a narrow place shows the one it is in, its neighbours and a menu of all.",
    },
  ],
  props: [{ component: "StagePath", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md"], state: ["default", "read only"] } },
  keyboard: [
    { keys: "Tab", action: "Through the stages that can be moved to, and the ends." },
    { keys: "Enter or Space", action: "Moves, or asks for what is missing." },
    { keys: "Enter in the reason", action: "Ends it." },
    { keys: "Escape", action: "Closes the question and goes back to its button." },
  ],
  accessibility:
    "An ordered list with the current stage marked as the current step. The stages one may move to are buttons named Move to and the stage. A press that can't move says why, or opens what is missing and takes the focus there. A move, an end and a refusal are said once. Where the pressed button becomes the current stage, the focus stays on it. Passed and current stages differ in icon and border, not by colour alone.",
} as const satisfies Item;

import type { OpinionScaleOwnProps, OpinionScaleProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<OpinionScaleOwnProps> = {
  min: { type: "number", default: "0", description: "The first number." },
  max: { type: "number", default: "10", description: "The last number." },
  points: {
    type: "readonly { value: number; label: string }[]",
    description:
      "Words in place of the numbers, each with the number it stands for. Best are five, or seven. The labels of the ends aren't shown then.",
  },
  value: {
    type: 'number | "none" | null',
    description:
      'The answer, when you control it: null while there is none, "none" for no opinion.',
  },
  defaultValue: {
    type: 'number | "none" | null',
    default: "null",
    description:
      "The answer at the start, and after a form's reset. Leave it out in a survey: an answer that is there already is chosen more often.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      'Runs with the new answer, and with null when it is taken back. details.reason is "choose" or "clear", and details.cancel() keeps the answer as it was.',
  },
  startLabel: {
    type: "string",
    description: 'What the first number means, such as "Not likely". It is read with it.',
  },
  endLabel: { type: "string", description: "What the last number means." },
  centerLabel: { type: "string", description: "What the number in the middle means." },
  tone: {
    type: '"primary" | "neutral" | "sentiment"',
    default: '"primary"',
    description:
      "The colour of the chosen step. sentiment goes from red over yellow to green, and shows only on the step that is chosen or under the pointer.",
  },
  shape: {
    type: '"box" | "circle" | "line"',
    default: '"box"',
    description: "Boxes, circles, or dots on a line. Words have no room in circles.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Steps of 36, 40 or 48px." },
  orientation: {
    type: '"auto" | "horizontal" | "vertical"',
    default: '"auto"',
    description:
      "For words: side by side, or one below the other. auto puts them side by side where the scale has room. Numbers always stand side by side.",
  },
  allowNone: {
    type: "boolean",
    default: "false",
    description: "Adds an answer for people who have no opinion.",
  },
  noneLabel: { type: "string", default: '"No opinion"', description: "The words of that answer." },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Lets people take the answer back, by a press on the chosen step or Backspace.",
  },
};

const groupProps = {
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until there is an answer. No opinion is one.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows an answer that was given. It can be focused and is submitted.",
  },
  name: { type: "string", description: "The name in the form's data. A Field's name wins." },
} satisfies Partial<PropDocs<OpinionScaleProps>>;

export default {
  kind: "component",
  id: "opinion-scale",
  title: "Opinion Scale",
  description: "Asks for an opinion from 0 to 10, or in words from never to always.",
  category: "forms",
  keywords: ["NPS", "survey", "Likert scale", "score", "satisfaction", "feedback", "1 to 10"],
  imports: ["OpinionScale"],
  usage:
    '<OpinionScale\n  aria-label="How likely are you to recommend us?"\n  startLabel="Not likely"\n  endLabel="Very likely"\n/>',
  examples: [
    "opinion-scale-recommend",
    "opinion-scale-agree",
    "opinion-scale-line",
    "opinion-scale-none",
    "opinion-scale-form",
  ],
  exampleTitles: {
    "opinion-scale-recommend": "From 0 to 10",
    "opinion-scale-agree": "In words",
    "opinion-scale-line": "Dots on a line",
    "opinion-scale-none": "With a way out",
    "opinion-scale-form": "Required in a form",
  },
  notes: [
    {
      id: "answers",
      title: "No answer and no opinion",
      text: 'The value is `null` until somebody answers, and nothing is sent for it. With `allowNone` people can say that they have no opinion: the value is then `"none"`, which is an answer, so `required` is content with it. Leave both out of an average.',
    },
    {
      id: "fair",
      title: "Asking fairly",
      text: 'Nothing is chosen at the start, and no step looks like the usual one. A scale in traffic-light colours tells people which end is right, so `tone="sentiment"` colours a step only once it is chosen or under the pointer. For results that have to be compared, stay with `primary`.',
    },
    {
      id: "narrow",
      title: "On a phone",
      text: "Eleven numbers share a width of 288px, 24px each. With less room, or larger text, they stand in two rows. Words go below each other when the scale gets narrow, by its own width and not the window's. It takes the width of what it stands in, so in a row give it one.",
    },
  ],
  props: [
    {
      component: "OpinionScale",
      rows: { ...ownProps, ...groupProps },
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
  ],
  size: {
    limit: 4_100,
    why: "Numbers and words, two rows where eleven steps have no room, and the classes of every look in three sizes.",
  },
  variants: {
    axes: {
      labels: ["numbers", "words"],
      shape: ["box", "circle", "line"],
      tone: ["primary", "neutral", "sentiment"],
      size: ["sm", "md", "lg"],
      steps: ["5", "7", "10", "11"],
      orientation: ["horizontal", "vertical"],
      state: ["default", "filled", "invalid", "disabled"],
    },
    except: [
      { when: { labels: ["words"], shape: ["circle"] }, why: "Words have no room in a circle." },
      { when: { labels: ["words"], steps: ["10", "11"] }, why: "Nobody tells ten words apart." },
      {
        when: { labels: ["numbers"], orientation: ["vertical"] },
        why: "Numbers always stand side by side.",
      },
      {
        when: { state: ["default", "invalid"], tone: ["neutral", "sentiment"] },
        why: "Nothing is chosen, so the colour shows nowhere.",
      },
      {
        when: { state: ["disabled"], tone: ["neutral", "sentiment"] },
        why: "The same as filled, dimmed.",
      },
      { when: { steps: ["7", "10"], size: ["sm", "lg"] }, why: "Drawn with 5 and 11 steps." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the chosen step, or to the first, and out of the scale." },
    { keys: "Arrow keys", action: "Choose the next or the last step, and No opinion after it." },
    {
      keys: "0 to 9",
      action: "Choose that number. A 1 waits a moment for the 0 of a 10.",
    },
    { keys: "Space", action: "Chooses the step that has the focus." },
    { keys: "Backspace or Delete", action: "Take the answer back, with clearable." },
  ],
  accessibility:
    "A radio group to a screen reader: name it with FieldLabel in a Field, or with `aria-label`. The ends are read with their labels, as 0 Not likely, and the other steps by their number. The chosen step has a fill and heavier letters, so it doesn't rest on the colour. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-opinion-scale-radius",
      type: "radius",
      default: "min(calc(var(--radius) / 2), 0.625rem)",
      description: "The corner of a step in a box.",
      part: "opinion-scale-step",
    },
  ],
} as const satisfies Item;

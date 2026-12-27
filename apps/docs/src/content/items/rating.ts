import type { RatingDisplayOwnProps, RatingLook, RatingOwnProps, RatingProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const look: PropDocs<RatingLook> = {
  max: { type: "number", default: "5", description: "How many stars there are, up to ten." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Stars of 20, 24 or 32px.",
  },
  tone: {
    type: '"warning" | "primary" | "foreground"',
    default: '"warning"',
    description: "The colour of the full ones. warning is a warm amber.",
  },
  icon: {
    type: "ReactNode",
    description:
      "Another icon in place of the star, such as a heart. It is filled where it counts.",
  },
  emptyIcon: {
    type: "ReactNode",
    description: "What stands where the rating doesn't reach. Default: the outline of icon.",
  },
};

const ownProps: PropDocs<RatingOwnProps> = {
  value: { type: "number", description: "The rating, when you control it. 0 is none." },
  defaultValue: {
    type: "number",
    default: "0",
    description: "The rating at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Runs with the new rating, and with 0 when it is taken back.",
  },
  step: { type: "1 | 0.5", default: "1", description: "Whole stars, or halves." },
  clearable: {
    type: "boolean",
    default: "true",
    description:
      'Lets people take a rating back: they press the same star again, or choose "No rating" with the keys.',
  },
  labels: {
    type: "(value: number) => string",
    description: 'The name of each step, and of 0. Default: "3 stars" and "No rating".',
  },
  icons: {
    type: "readonly ReactNode[]",
    description:
      "A picture for each step, such as five faces. Only the chosen one lights up. Give them words with labels.",
  },
  ...look,
};

const groupProps = {
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until there is a rating.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows somebody's own rating. For an average, use RatingDisplay.",
  },
} satisfies Partial<PropDocs<RatingProps>>;

const displayProps: PropDocs<RatingDisplayOwnProps> = {
  value: { type: "number", description: "The average, such as 4.3." },
  count: {
    type: "number",
    description: "How many reviews it comes from. Shown in brackets after the stars.",
  },
  showValue: {
    type: "boolean",
    default: "false",
    description: "Writes the number in front of the stars.",
  },
  precision: { type: "number", default: "0.1", description: "What the value is rounded to." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  ...look,
};

export default {
  kind: "component",
  id: "rating",
  title: "Rating",
  description: "Gives or shows a rating with stars, or with any icon of your own.",
  category: "forms",
  keywords: ["stars", "review", "score", "feedback", "average", "smileys", "thumbs"],
  imports: ["Rating"],
  usage:
    'export function RateIt() {\n  return <Rating aria-label="Your rating" name="rating" />;\n}',
  examples: [
    "rating-basic",
    "rating-half",
    "rating-labels",
    "rating-faces",
    "rating-display",
    "rating-form",
  ],
  exampleTitles: {
    "rating-half": "Half steps and another icon",
    "rating-labels": "A word for each step",
    "rating-display": "An average",
    "rating-form": "Required in a form",
  },
  notes: [
    {
      id: "average",
      title: "Showing an average",
      text: '`RatingDisplay` shows a rating that nobody can change on the spot. It cuts the last star where the average is, so 4.3 doesn\'t pass for 4.5. Screen readers read it as one picture: "4.3 of 5 stars, 128 reviews". In another language, write that sentence as its `aria-label`.',
      code: "<RatingDisplay value={4.3} count={128} showValue />",
    },
    {
      id: "none",
      title: "No rating",
      text: "The value of an empty rating is `0`. It fails `required`, and a form sends nothing for it.",
    },
  ],
  props: [
    {
      component: "Rating",
      rows: { ...ownProps, ...groupProps },
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
    { component: "RatingDisplay", rows: displayProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      mode: ["input", "display"],
      icon: ["star", "heart", "faces"],
      step: ["whole", "half"],
      tone: ["warning", "primary", "foreground"],
      size: ["sm", "md", "lg"],
      state: ["empty", "filled", "invalid", "disabled"],
    },
    except: [
      {
        when: { state: ["empty", "invalid"], tone: ["primary", "foreground"] },
        why: "Nothing is filled, so the colour shows nowhere.",
      },
      { when: { mode: ["display"], step: ["half"] }, why: "It is cut at any place already." },
      {
        when: { mode: ["display"], state: ["empty", "invalid", "disabled"] },
        why: "Nobody answers with it.",
      },
      {
        when: { icon: ["faces"], mode: ["display"] },
        why: "An average is no single face.",
      },
      { when: { icon: ["faces"], step: ["half"] }, why: "There is no half of a face." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the chosen star, and out of the rating." },
    {
      keys: "Right or Down Arrow",
      action: "One step more. After the last comes No rating.",
    },
    { keys: "Left or Up Arrow", action: "One step less, down to No rating." },
  ],
  accessibility:
    "A radio group to a screen reader, with a radio for each step and one for none. Name it with FieldLabel in a Field, or with `aria-label`. Full and empty differ by their fill, not only by colour. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion:
    "The star that somebody chooses jumps once, for 250 ms, and stays still with reduced motion. A mouse sees the rating before it presses; a finger can slide along the stars.",
  variables: [
    {
      name: "--glowyx-rating-fill",
      type: "color",
      default: "var(--warning)",
      description:
        "The stars that count, unless `tone` names another colour. Their edge is a darker shade of it by day.",
      part: "rating-full",
    },
  ],
} as const satisfies Item;

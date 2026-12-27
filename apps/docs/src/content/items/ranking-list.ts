import type { RankingListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<RankingListOwnProps> = {
  items: {
    type: "readonly RankingListItem[]",
    description:
      "What is put in order: { value, label, description, media }. Until somebody answers, it shows in this order.",
  },
  value: {
    type: "readonly string[] | null",
    description: "The values from first to last, when you control them. null is no answer yet.",
  },
  defaultValue: {
    type: "readonly string[] | null",
    default: "null",
    description: "The order at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string[]) => void",
    description:
      "Runs with the new order, once for each move. The list is empty when people have taken out all they had chosen.",
  },
  max: {
    type: "number",
    description:
      'People choose at most so many, and rank those: "your top 3". Default: all are ranked.',
  },
  startEmpty: {
    type: "boolean",
    default: "false",
    description: "People choose what they rank, one after the other, without a limit.",
  },
  controls: {
    type: '"handle" | "buttons" | "both"',
    default: '"handle"',
    description:
      "What moves an item: a handle to drag, which also opens a menu, buttons for one place up and down, or both.",
  },
  numbered: {
    type: "boolean",
    default: "true",
    description: "Shows the places as numbers, which can be typed over.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of a row: at least 40, 48 or 56px.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until there is an answer.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes it out of use. Nothing is sent.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the order, which is sent and can't be changed.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data, which has an entry for each value, from first to last. The name of a Field comes first.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  labels: {
    type: "Partial<RankingListLabels>",
    description:
      "The words, for another language: handle, place, up, down, moveUp, moveDown, moveToTop, moveToBottom, moved, keep, kept, ranking, chosen, notRanked, empty, full, add, remove and removed.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
};

export default {
  kind: "component",
  id: "ranking-list",
  title: "Ranking List",
  description: "Puts options in order of importance by dragging, buttons or typed numbers.",
  category: "forms",
  keywords: ["order", "priority", "survey", "top 3", "drag and drop", "sort", "preferences"],
  imports: ["RankingList"],
  usage:
    'const items = [\n  { value: "price", label: "Price" },\n  { value: "quality", label: "Quality" },\n  { value: "service", label: "Service" },\n];\n\nexport function Priorities() {\n  return <RankingList aria-label="What matters most to you" name="priorities" items={items} />;\n}',
  examples: ["ranking-list-basic", "ranking-list-top", "ranking-list-buttons", "ranking-list-form"],
  exampleTitles: {
    "ranking-list-top": "Your top three",
    "ranking-list-buttons": "Buttons in place of dragging",
    "ranking-list-form": "Required in a form",
  },
  notes: [
    {
      id: "unanswered",
      title: "Untouched is no answer",
      text: "Somebody who scrolls past a question hasn't said that they like its order. So the value is `null`, and `required` holds, until something is moved or Keep this order is pressed. With a `defaultValue` there is an answer from the start, and no such button.",
    },
    {
      id: "form-data",
      title: "In a form",
      text: "The form gets one entry for each value, from first to last. Read them with `getAll`. A Field's `validate` gets them as one text with commas.",
      code: 'const order = new FormData(form).getAll("priorities");\n// ["quality", "price", "service"]',
    },
    {
      id: "all-of-them",
      title: "Exactly three",
      text: "`max` is the most that people can choose; `required` is content with one. When you need all of them, check it in the Field.",
      code: '<Field\n  name="top"\n  validate={(value) => (String(value).split(",").length < 3 ? "Choose three." : null)}\n>\n  <FieldLabel>Your top 3</FieldLabel>\n  <RankingList items={items} max={3} required />\n  <FieldError />\n</Field>',
    },
    {
      id: "only-moving",
      title: "When it isn't a question",
      text: "For the order of slides or of columns in a table, where every order is as good as another, build your own list with `useDragOrder`.",
    },
  ],
  props: [
    {
      component: "RankingList",
      rows,
    },
  ],
  variants: {
    axes: {
      mode: ["all", "top few"],
      controls: ["handle", "buttons", "both"],
      size: ["sm", "md", "lg"],
      state: ["answered", "unanswered", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { state: ["disabled", "read-only"], controls: ["buttons", "both"] },
        why: "Nothing can be moved, so there are no controls.",
      },
      {
        when: { mode: ["top few"], state: ["unanswered"], controls: ["buttons", "both"] },
        why: "Nothing is ranked yet, so there is nothing to move.",
      },
      {
        when: { mode: ["top few"], state: ["invalid"], controls: ["buttons", "both"] },
        why: "It is wrong because it is empty.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the number of an item, then to its buttons and its handle." },
    { keys: "A number, then Enter", action: "On the number: moves the item to that place." },
    { keys: "Down or Up Arrow", action: "On the number: moves the item one place." },
    { keys: "Escape", action: "Takes back a typed number, or puts back what is being dragged." },
    {
      keys: "Enter or Space",
      action: "On the handle: opens a menu with the moves, to the top and to the bottom too.",
    },
    { keys: "Alt with Down or Up Arrow", action: "On the handle: moves the item one place." },
  ],
  accessibility:
    'An ordered list in a group. Name it with FieldLabel in a Field, or with `aria-label`. Dragging is never needed: numbers, the handle\'s menu, the arrow keys and the buttons do the same. Each move is read out, such as "Price, place 1 of 5", and the focus stays with the item. A finger drags by the handle only, so the page still scrolls everywhere else.',
  motion:
    "The rows glide to their new places in 200 ms, and make room while one is dragged. With reduced motion they are there at once.",
  size: {
    limit: 5_800,
    why: "A question with two lists, whose rows can be dragged, typed, stepped, added and taken out, with the focus and the words for each.",
  },
  variables: [
    {
      name: "--glowyx-ranking-list-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a row.",
      part: "ranking-list-item",
    },
    {
      name: "--glowyx-ranking-list-gap",
      default: "0.5rem",
      description: "The space between two rows.",
      part: ["ranking-list-ranked", "ranking-list-rest"],
    },
    {
      name: "--glowyx-ranking-list-height",
      default: "3rem",
      description: "The least height of a row.",
      part: "ranking-list-item",
    },
  ],
} as const satisfies Item;

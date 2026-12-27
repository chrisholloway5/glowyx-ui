import type {
  QuestionMatrixColumn,
  QuestionMatrixCommonProps,
  QuestionMatrixLabels,
  QuestionMatrixOneProps,
  QuestionMatrixRow,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<QuestionMatrixCommonProps & QuestionMatrixOneProps> = {
  rows: {
    type: "readonly QuestionMatrixRow[]",
    description:
      "Required. The statements, as { value, label, description? }. No two have the same value.",
  },
  columns: {
    type: "readonly QuestionMatrixColumn[]",
    description:
      "Required. The scale, as { value, label }. With text and number, the fields of each row.",
  },
  type: {
    type: '"radio" | "checkbox" | "select" | "text" | "number"',
    default: '"radio"',
    description:
      "How a row is answered: with one column, several, one from a list, or a field in each column.",
  },
  value: {
    type: "Record<string, Answer>",
    description:
      'The answers by row, with onValueChange to control them. An answer is a string, with "checkbox" a list of them, and with "text" and "number" an object by column.',
  },
  defaultValue: {
    type: "Record<string, Answer>",
    default: "{}",
    description: "The answers at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with all answers. details has the row and the column, and details.cancel() leaves everything as it was.",
  },
  required: {
    type: "boolean | readonly string[]",
    default: "false",
    description: "Holds the form back until all rows are answered, or those with these values.",
  },
  notApplicable: {
    type: "{ label: string; value?: string }",
    description:
      'Adds an answer for whom a row doesn\'t concern. It is "not-applicable", unless it has a value. Not with text and number.',
  },
  uniqueColumns: {
    type: "boolean",
    default: "false",
    description:
      "Lets each answer be given once, for a ranking: another row that has it loses it. Only with radio and select.",
  },
  stickyHeader: {
    type: "boolean",
    default: "false",
    description: "Keeps the head in view as the page scrolls, below what sets --glowyx-inset-top.",
  },
  repeatHeader: {
    type: "number",
    default: "8",
    description:
      "Shows the head again after this many rows. 0 never does, and neither does stickyHeader.",
  },
  shuffle: {
    type: "string | number",
    description:
      "Mixes the rows. Pass what stays the same for one person, such as the id of the response.",
  },
  name: {
    type: "string | ((row: string) => string)",
    description:
      'What the names in the form start with: "visit" sends visit.price. Default the row\'s value alone.',
  },
  errors: {
    type: "Record<string, ReactNode>",
    description: "What is wrong with a row, by its value. It is shown as long as it is here.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the answers with full contrast. They are submitted, but can't be changed.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 40 or 48px." },
  stripes: {
    type: "boolean",
    default: "false",
    description: "Tints every other row of the table.",
  },
  layout: {
    type: '"auto" | "table" | "cards"',
    default: '"auto"',
    description:
      "Auto draws a table where it has 576px, or 768px with more than five columns, and a card for each row where it hasn't.",
  },
  labels: {
    type: "Partial<QuestionMatrixLabels>",
    description: "The words, for another language: missing, summary, choose, field and moved.",
  },
};

const row: PropDocs<QuestionMatrixRow> = {
  value: {
    type: "string",
    description: "Required. What the value holds its answer under, and its name in the form.",
  },
  label: { type: "string", description: "Required. The statement." },
  description: { type: "ReactNode", description: "A line below it." },
};

const column: PropDocs<QuestionMatrixColumn> = {
  value: { type: "string", description: "Required. What an answer holds for it." },
  label: { type: "string", description: "Required. Its text. It wraps between words." },
  min: { type: "number", description: "The least a number may be. Only with number." },
  max: { type: "number", description: "The most a number may be. Only with number." },
  step: {
    type: "number",
    default: "1",
    description: "What the arrow keys add to a number. Only with number.",
  },
};

const words: PropDocs<QuestionMatrixLabels> = {
  missing: {
    type: "string",
    default: '"This needs an answer"',
    description: "Below a row that isn't answered, once the form was sent.",
  },
  summary: {
    type: "(missing, rows) => string",
    default: '"3 of 8 still need an answer"',
    description: "Below all rows, and said aloud once.",
  },
  choose: {
    type: "string",
    default: '"Choose"',
    description: "In a select before anything is chosen.",
  },
  field: {
    type: "(column, row) => string",
    default: '"Hours, Monday"',
    description: "The name of a field with text and number.",
  },
  moved: {
    type: "(column, row) => string",
    default: '"First was taken from Price"',
    description: "Said when uniqueColumns took an answer from another row.",
  },
};

export default {
  kind: "component",
  id: "question-matrix",
  title: "Question Matrix",
  description: "Several statements answered on one scale, as a table, and as cards on a phone.",
  category: "forms",
  keywords: [
    "survey",
    "matrix question",
    "likert grid",
    "questionnaire",
    "feedback",
    "ranking",
    "timesheet",
  ],
  imports: ["QuestionMatrix"],
  usage:
    '<QuestionMatrix\n  aria-label="Your visit"\n  rows={[\n    { value: "price", label: "The price is fair" },\n    { value: "staff", label: "The staff were kind" },\n  ]}\n  columns={[\n    { value: "no", label: "Disagree" },\n    { value: "so", label: "Neither" },\n    { value: "yes", label: "Agree" },\n  ]}\n/>',
  examples: [
    "question-matrix-agree",
    "question-matrix-several",
    "question-matrix-numbers",
    "question-matrix-missing",
    "question-matrix-phone",
  ],
  exampleTitles: {
    "question-matrix-agree": "Eight statements and five answers",
    "question-matrix-several": "Several answers for each row",
    "question-matrix-numbers": "A number in each cell",
    "question-matrix-missing": "Rows that aren't answered",
    "question-matrix-phone": "The same as cards",
  },
  notes: [
    {
      id: "layout",
      title: "Table or cards",
      text: "A table with seven answers can't be read at 320px, and people who scroll sideways through answers miss half of them. So where there is no room, each statement becomes a card with its answers below. It goes by the width of the matrix and not of the page, in CSS alone: the server needn't know the width, and turning a phone keeps the answers and the focus.",
    },
    {
      id: "form",
      title: "In a form",
      text: 'Each row is a Field with a name of its own, so a `Form`\'s `errors`, `ErrorSummary` and the form\'s data know it by `price`, or by `visit.price` with `name="visit"`. With `"checkbox"` a row sends one entry for each tick, and with `"text"` and `"number"` one for each field, as `visit.mon.hours`. After a submit the first row without an answer gets the focus. That takes a `Form` around it: in a plain form the browser shows its own message.',
    },
    {
      id: "shuffle",
      title: "The order of the rows",
      text: "In a long list the last rows get less thought than the first. `shuffle` gives each person another order, so that this evens out. It needs a seed from you, the id of the response or of the person: a random number would differ between server and browser, and change again when somebody comes back to finish.",
    },
    {
      id: "which",
      title: "The matrix or something else",
      text: "Five to eight rows are plenty: people start to press the same column all the way down. For a single statement take Opinion Scale or Rating, and for settings that are on or off Preference Matrix.",
    },
  ],
  props: [
    {
      component: "QuestionMatrix",
      rows: ownProps,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "A row", rows: row },
    { component: "A column", rows: column },
    { component: "labels", rows: words },
  ],
  size: {
    limit: 4_300,
    why: "Five kinds of answers, each checked and sent by its row, and the classes of the table for three widths.",
  },
  variants: {
    axes: {
      type: ["radio", "checkbox", "select", "text", "number"],
      layout: ["table", "cards"],
      size: ["sm", "md"],
      lines: ["plain", "striped"],
      state: ["default", "partly answered", "invalid", "disabled"],
    },
    except: [
      { when: { layout: ["cards"], lines: ["striped"] }, why: "Only the table has stripes." },
      {
        when: { type: ["text", "number"], state: ["partly answered"] },
        why: "Those are the plain fields with something in them.",
      },
      {
        when: { size: ["sm"], state: ["partly answered", "invalid", "disabled"] },
        why: "Drawn in the middle size.",
      },
      {
        when: { lines: ["striped"], state: ["partly answered", "invalid", "disabled"] },
        why: "Drawn with plain lines.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the next row, or to the next box or field." },
    { keys: "Arrow keys", action: "Choose another answer in the row." },
    { keys: "Space", action: "Chooses the answer, or ticks the box." },
  ],
  accessibility:
    "Not a table, since a row can't be a radio group and a table's row at once. Each statement is a radio group, or a group of boxes or fields, named by it, and each answer is named by its column. So table and cards are read the same, and the head that is drawn above is hidden from screen readers. Name the whole with a FieldsetLegend around it, or with `aria-label`. After a submit the number of rows that still need an answer is said once.",
  variables: [
    {
      name: "--glowyx-question-matrix-height",
      default: "3rem",
      description: "The least height of a row, where the questions stand in a table.",
      part: "question-matrix-statement",
    },
  ],
} as const satisfies Item;

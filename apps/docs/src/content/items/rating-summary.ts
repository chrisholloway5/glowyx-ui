import type {
  RatingSummaryAspectsOwnProps,
  RatingSummaryBarOwnProps,
  RatingSummaryBarsOwnProps,
  RatingSummaryOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<RatingSummaryOwnProps> = {
  average: {
    type: "number | null",
    description:
      "The average. Without it, it is worked out from distribution. It is rounded down: 4.95 is shown as 4.9.",
  },
  count: {
    type: "number | null",
    description:
      "How many reviews there are. Default: the sum of distribution. Always give one of the two: an average alone misleads.",
  },
  distribution: {
    type: "Record<number, number> | null",
    description: "How many gave each number of stars: { 5: 218, 4: 62, 3: 19, 2: 6, 1: 7 }.",
  },
  max: {
    type: "number",
    default: "5",
    description: "The best score. Above 5 it is written, as in 8.7/10, in place of stars.",
  },
  layout: {
    type: '"inline" | "stacked" | "split"',
    default: '"stacked"',
    description:
      "inline is one line for a product's name, stacked has the bars below the score, and split beside it where there is room.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The score, 36, 48 or 60px, and the text, 12, 14 or 16px.",
  },
  countHref: {
    type: "string",
    description: 'Makes the number of reviews a link, such as "#reviews".',
  },
  onCountClick: {
    type: "(event: MouseEvent) => void",
    description: "Runs when the number of reviews is pressed. Without countHref it is a button.",
  },
  empty: {
    type: "ReactNode",
    description: "Stands after No reviews yet, such as a button to write the first one.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<RatingSummaryLabels>",
    description:
      "The words: score, count, none, filter, spread, bar and scale. Those with a number in them are functions.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts, in an order of your own. Default: the score, and the bars when there is a distribution.",
  },
};

const barsProps: PropDocs<RatingSummaryBarsOwnProps> = {
  value: { type: "number | null", description: "The chosen score, or null for none." },
  defaultValue: {
    type: "number | null",
    default: "null",
    description: "The score that is chosen at the start.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Makes every row a button, and runs with its score, or with null when the chosen one is pressed again. Without it the rows are a list to read.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Keeps the rows a list to read, with the chosen one marked.",
  },
  order: {
    type: '"descending" | "ascending"',
    default: '"descending"',
    description: "The best score first, or last.",
  },
  children: {
    type: "ReactNode",
    description: "The rows, as RatingSummaryBar. Default: one for each score.",
  },
};

const barProps: PropDocs<RatingSummaryBarOwnProps> = {
  score: { type: "number", description: "Which score the row is of." },
  children: {
    type: "ReactNode",
    description: "Stands in place of the number and its star, such as a word: Excellent.",
  },
};

const aspectsProps: PropDocs<RatingSummaryAspectsOwnProps> = {
  items: {
    type: "{ label, value, low?, middle?, high? }[]",
    description:
      "What people said of single things. For bar a value goes from 0 to max, for scale from -1 at low to 1 at high. One without a number is left out.",
  },
  variant: {
    type: '"bar" | "scale"',
    default: '"bar"',
    description: "How good each one is, or on which side of just right it lies.",
  },
};

export default {
  kind: "component",
  id: "rating-summary",
  title: "Rating Summary",
  description: "The average score, how the stars are spread, and a filter by stars.",
  category: "commerce",
  keywords: ["reviews", "average rating", "stars", "histogram", "feedback", "score", "fit"],
  imports: ["RatingSummary"],
  usage:
    "export function Reviews() {\n  return <RatingSummary distribution={{ 5: 218, 4: 62, 3: 19, 2: 6, 1: 7 }} />;\n}",
  examples: [
    "rating-summary-basic",
    "rating-summary-filter",
    "rating-summary-fit",
    "rating-summary-inline",
    "rating-summary-none-yet",
    "rating-summary-out-of-ten",
  ],
  exampleTitles: {
    "rating-summary-basic": "Score and bars",
    "rating-summary-filter": "A filter by stars",
    "rating-summary-fit": "Fit and quality",
    "rating-summary-inline": "Beside a product's name",
    "rating-summary-none-yet": "No reviews yet",
  },
  notes: [
    {
      id: "rounding",
      title: "Rounded down",
      text: "An average is cut to one decimal, so 4.95 is shown as 4.9 and only a perfect score is 5.0. The shares are whole per cents that always make 100.",
    },
    {
      id: "filter",
      title: "Filtering the reviews",
      text: 'Give `RatingSummaryBars` an `onValueChange` and its rows become buttons. The lengths stay as they are while a row is chosen, since they describe all reviews. A row without reviews can\'t be pressed. Say how many reviews are left in an element with `role="status"`, as the example does.',
      code: "<RatingSummaryBars value={stars} onValueChange={setStars} />",
    },
    {
      id: "disagree",
      title: "A count that doesn't match",
      text: "Many shops have more ratings than reviews with a text. `average`, `count` and `distribution` are shown as you give them, and the shares are always those of `distribution`.",
    },
  ],
  props: [
    { component: "RatingSummary", rows: rootProps, inherits: renderNote("div") },
    {
      component: "RatingSummaryScore",
      rows: { className: classNameRow },
      inherits: renderNote("div"),
    },
    { component: "RatingSummaryBars", rows: barsProps },
    { component: "RatingSummaryBar", rows: barProps },
    {
      component: "RatingSummaryAspects",
      rows: aspectsProps,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
  ],
  size: {
    limit: 4_500,
    why: "Five parts: the score with its stars, the bars, the filter by stars and what was said of single things, each with its words.",
  },
  variants: {
    axes: {
      layout: ["inline", "stacked", "split"],
      size: ["sm", "md", "lg"],
      state: ["read only", "can filter", "filtered", "no reviews"],
    },
    except: [
      {
        when: { layout: ["inline"], state: ["can filter", "filtered"] },
        why: "One line has no rows to press.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the rows, and out of them." },
    { keys: "Up and Down Arrow", action: "Move between the rows that can be pressed." },
    { keys: "Home and End", action: "Move to the first and the last of them." },
    { keys: "Space or Enter", action: "Filters by the row, or clears the filter." },
  ],
  accessibility:
    "The score is read once, as 4.6 out of 5 and 312 reviews, and its stars are hidden. Rows that filter are toggle buttons in a group named Filter by stars, each read as 5 stars, 70%, 218 reviews. Rows to read are a list, and a chosen one is its current item. The bars are drawings beside the same numbers, and a scale is read as words, such as Slightly small.",
  motion:
    "The bars grow once, for 700 ms, when they are first seen. With reduced motion they are there at once.",
  variables: [
    {
      name: "--glowyx-rating-summary-height",
      default: "0.5rem",
      description: "How thick a bar is.",
      part: "rating-summary-track",
    },
    {
      name: "--glowyx-rating-summary-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of a bar.",
      part: ["rating-summary-track", "rating-summary-fill"],
    },
  ],
} as const satisfies Item;

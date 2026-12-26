import type {
  RangeFilterHistogramOwnProps,
  RangeFilterOwnProps,
  RangeFilterSliderOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<RangeFilterOwnProps> = {
  value: {
    type: "readonly [number | null, number | null]",
    description: "From and to. null is an open end.",
  },
  defaultValue: {
    type: "readonly [number | null, number | null]",
    default: "[null, null]",
    description: "The range to begin with, and to go back to when a form resets.",
  },
  onValueChange: {
    type: "(value: RangeFilterValue, details: RangeFilterDetails) => void",
    description:
      "Called while a thumb is dragged, and when a typed number is taken over. details.cancel() refuses the change.",
  },
  onValueCommitted: {
    type: "(value: RangeFilterValue, details: RangeFilterCommitDetails) => void",
    description:
      "Called once at the end of a change: on letting go of a thumb, on leaving the fields and on Enter. Search here.",
  },
  min: {
    type: "number",
    default: "0",
    description: "Where the slider begins. A thumb there means an open end.",
  },
  max: {
    type: "number",
    default: "100",
    description: "Where the slider ends. A thumb there means an open end.",
  },
  step: {
    type: "number",
    default: "1",
    description:
      "The slider's step, and that of the arrow keys in the fields. Any number can be typed.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: 'How numbers are written, as { style: "currency", currency: "EUR" }.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's own.",
  },
  scale: {
    type: "readonly number[] | { toValue, toPosition }",
    description:
      "Uneven steps, as in Slider: a list of stops at equal distances, or two functions.",
  },
  names: {
    type: "readonly [from: string, to: string]",
    description: "The names of both ends in a form. An open end sends nothing.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  swapOnBlur: {
    type: "boolean",
    default: "true",
    description:
      "Puts two crossed numbers in order when the focus leaves the fields. With false they stay as they were typed, with a message, and the form isn't sent.",
  },
  disabled: { type: "boolean", default: "false", description: "Disables every part." },
  invalid: { type: "boolean", default: "false", description: "Marks every part as wrong." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the fields and the slider.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "Partial<RangeFilterLabels>",
    description:
      "The words: from, to, lowest, highest, empty and crossed are text; open, equal and summary are functions that get formatted numbers.",
  },
};

const sliderProps: PropDocs<RangeFilterSliderOwnProps> = {
  children: {
    type: "ReactNode",
    default: "<SliderBubble />",
    description: "What stands in the Slider, such as SliderMarks from Slider Scale.",
  },
};

const histogramProps: PropDocs<RangeFilterHistogramOwnProps> = {
  counts: {
    type: "readonly number[]",
    description:
      "How many results lie where: one number for each of any number of equal parts of the slider, from min to max.",
  },
};

export default {
  kind: "component",
  id: "range-filter",
  title: "Range Filter",
  description: "From and to: two fields, a slider and bars that show how many results lie where.",
  category: "forms",
  keywords: [
    "price filter",
    "price range",
    "min max",
    "from to",
    "histogram slider",
    "range slider",
    "number range",
    "faceted search",
  ],
  imports: ["FieldsetLegend", "RangeFilter", "RangeFilterFields", "RangeFilterSlider"],
  usage:
    'export function Price() {\n  return (\n    <RangeFilter max={500} step={10} names={["min", "max"]}>\n      <FieldsetLegend>Price</FieldsetLegend>\n      <RangeFilterSlider />\n      <RangeFilterFields />\n    </RangeFilter>\n  );\n}',
  examples: [
    "range-filter-price",
    "range-filter-fields",
    "range-filter-open",
    "range-filter-commit",
  ],
  exampleTitles: {
    "range-filter-price": "With bars and a currency",
    "range-filter-fields": "Only from and to",
    "range-filter-open": "Words for an open end",
    "range-filter-commit": "Search once, at the end",
  },
  notes: [
    {
      id: "open-ends",
      title: "Open ends",
      text: "A thumb at the end of the slider gives `null` and not the number there, so that a filter up to 500 doesn't leave out what costs 900. The words for it, “500+”, are `labels.open`. A number that somebody types is taken as it is: 500 means at most 500, and 900 stays 900 while the thumb waits at the end.",
    },
    {
      id: "typing",
      title: "While somebody types",
      text: "A typed number counts on Enter and when its field is left. Two crossed numbers are put in order only when the focus leaves both fields: whoever changes 100 to 200 into 300 to 400 passes through 300 to 200.",
    },
    {
      id: "counts",
      title: "Counts for the bars",
      text: "Each number stands for an equal part of the slider, from left to right, so 25 numbers over 0 to 500 are steps of 20. With `scale` the parts are equal on the track and not in value. Count without this filter's own range, or the bars outside it are always empty.",
      code: "const counts = Array.from({ length: 25 }, () => 0);\nfor (const { price } of products) {\n  counts[Math.min(Math.floor(price / 20), 24)]++;\n}",
    },
  ],
  props: [
    {
      component: "RangeFilter",
      rows: rootProps,
      inherits: {
        text: "Takes the attributes of a fieldset too. Name it with FieldsetLegend from",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
    { component: "RangeFilterSlider", rows: sliderProps },
    { component: "RangeFilterHistogram", rows: histogramProps },
  ],
  variants: {
    axes: {
      parts: ["fields", "fields and slider", "all three"],
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft"],
      state: ["default", "open end", "invalid", "disabled", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], parts: ["fields", "fields and slider"] },
        why: "Only the bars can be empty.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Arrow Up or Arrow Down in a field",
      action: "Changes the number by one step. An empty field begins at its limit.",
    },
    { keys: "Enter in a field", action: "Takes over what was typed." },
    { keys: "Arrow keys on a thumb", action: "Move it by one step." },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys",
      action: "Change the number by about a tenth of the slider.",
    },
    {
      keys: "Home or End on a thumb",
      action: "Move it as far as it goes. At the slider's end that end is open.",
    },
  ],
  accessibility:
    "It is a group named by its FieldsetLegend, with four controls that each have a name of their own: From, To, and two thumbs. Give the thumbs names that fit, such as Lowest price and Highest price. The bars are hidden from screen readers and are summed up in a sentence instead, which is also spoken when the range changes while the focus is in the group. Everything can be typed, so nobody has to drag.",
  motion: "Bars grow or shrink to new counts over 300 ms; with reduced motion they change at once.",
  size: {
    limit: 4_000,
    why: "Four parts that hold one range together: fields that may cross for a moment, a slider and bars.",
  },
  variables: [
    {
      name: "--glowyx-range-filter-height",
      default: "3rem",
      description: "The height of the bars above the slider.",
      part: "range-filter-histogram",
    },
    {
      name: "--glowyx-range-filter-fill",
      type: "color",
      default: "color-mix(in oklab, var(--chart-1) 60%, var(--background))",
      description: "The bars inside the range.",
      part: "range-filter-bar",
    },
  ],
} as const satisfies Item;

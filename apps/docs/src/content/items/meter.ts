import type { MeasureBand, MeterOwnProps, MeterProps, MeterValueOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const meterRows: PropDocs<MeterOwnProps & Pick<MeterProps, "min" | "max" | "format" | "locale">> = {
  value: {
    type: "number | null",
    description:
      "The level, or null when it isn't known. One past an end fills or empties the bar, and is still written as it is. Required.",
  },
  min: { type: "number", default: "0", description: "The value at which the bar is empty." },
  max: { type: "number", default: "100", description: "The value at which the bar is full." },
  tone: {
    type: '"auto" | "brand" | "default" | "info" | "success" | "warning" | "error"',
    default: '"auto"',
    description:
      "The colour. auto takes that of the band the value is in, and the brand's without a band or in a neutral one.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "4, 8 or 12px high." },
  track: {
    type: '"solid" | "segments"',
    default: '"solid"',
    description: "One bar, or a row of pieces, as on a battery.",
  },
  segments: {
    type: "number",
    default: "10",
    description:
      'How many pieces track="segments" has, 50 at most. A piece that is reached in part is filled in part.',
  },
  bands: {
    type: "MeasureBand[]",
    description:
      "What the levels mean. The borders between them are small marks below the bar, and the band's label is read out with the value.",
  },
  marks: { type: "number[]", description: "Values to mark below the bar, such as a limit." },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "Formats the value itself. Without it, the text is the percentage of the way from min to max.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the value. Without it, the visitor's.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Written and read out when there is no value.",
  },
  getAriaValueText: {
    type: "(formattedValue, value, band) => string",
    description:
      "What a screen reader says for the value. Without it, the value as it is written, and the band's label.",
  },
};

const bandRows: PropDocs<MeasureBand> = {
  to: {
    type: "number",
    description:
      "Where the band ends; it begins where the one before it does. A value right on it belongs to the next band.",
  },
  label: { type: "string", description: 'What a value in it is, such as "Nearly full".' },
  tone: {
    type: '"neutral" | "success" | "warning" | "error"',
    description: "The colour of the bar while the value is in it. A neutral one keeps the brand's.",
  },
};

const valueRows: PropDocs<MeterValueOwnProps> = {
  children: {
    type: "(formattedValue, value, band) => ReactNode",
    description:
      'Writes something else than the formatted value, such as "36 of 50 GB". Without a value, value and band are null and formattedValue is the noValueLabel.',
  },
};

export default {
  kind: "component",
  id: "meter",
  title: "Meter",
  description: "A thin bar for a level within known limits: disk space, a quota, a score.",
  category: "data-display",
  keywords: ["level", "gauge", "quota", "usage", "disk space", "battery", "capacity", "limit"],
  imports: ["Meter", "MeterLabel", "MeterValue"],
  usage:
    "export function Storage() {\n  return (\n    <Meter value={72}>\n      <MeterLabel>Storage</MeterLabel>\n      <MeterValue />\n    </Meter>\n  );\n}",
  examples: ["meter-basic", "meter-bands", "meter-segments", "meter-list", "meter-limit"],
  exampleTitles: {
    "meter-bands": "Bands that change the colour",
    "meter-list": "The quotas of a plan",
    "meter-limit": "A mark on the scale",
  },
  notes: [
    {
      id: "which",
      title: "Meter or Progress",
      text: "A Meter shows a level that goes up and down. A task that ends is a Progress, and screen readers speak of the two differently.",
    },
    {
      id: "true-values",
      title: "Honest figures",
      text: "Past a limit the bar is full and the text says how far past: 112%. It says 0% and 100% only when that is so: 99.7% is written as 99%, and 0.2% as 1%, with at least 2px of the bar. With a `format` of your own, the rounding is yours.",
    },
    {
      id: "no-value",
      title: "No value isn't zero",
      text: "Pass null while a level isn't known: the track is striped and the `noValueLabel` stands for the value. The same shows where the limits leave no room, such as a `max` of 0.",
    },
  ],
  props: [
    {
      component: "Meter",
      rows: meterRows,
      inherits: everyPropOf("meter", "Base UI Meter"),
    },
    { component: "Meter bands", rows: bandRows },
    {
      component: "MeterValue",
      rows: valueRows,
      inherits: everyPropOf("meter", "Base UI Meter"),
    },
  ],
  variants: {
    axes: {
      track: ["solid", "segments"],
      size: ["sm", "md", "lg"],
      tone: ["brand", "default", "info", "success", "warning", "error"],
      state: ["default", "over", "no-value"],
    },
    except: [
      {
        when: {
          state: ["no-value"],
          tone: ["default", "info", "success", "warning", "error"],
        },
        why: "Without a value there is nothing to colour.",
      },
    ],
  },
  accessibility:
    'A meter, named by a MeterLabel, aria-label or aria-labelledby: the types ask for one of them. A screen reader reads the value as it is written, then the label of its band, such as "97%, Nearly full". Older ones know the role only as a group or a progress bar, so keep a MeterValue in it for everybody to see, and write the band there too where the colour matters. Without a value it is a group that says "No data", since the role must have a number. Marks below the bar are hidden, so say a limit in words as well. In forced colours the level has the system\'s highlight colour.',
  motion: "The bar moves to a new value over 150 ms, and at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-meter-height",
      default: "0.5rem",
      description: "How thick the bar is.",
      part: "meter-track",
    },
  ],
} as const satisfies Item;

import type { GaugeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps = {
  value: { type: "number | null", description: "The reading. With null there is no pointer." },
  label: { type: "string", description: "Accessible name of the gauge." },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label under the dial.",
  },
  min: { type: "number", default: "0", description: "Where the arc begins." },
  max: { type: "number", default: "100", description: "Where the arc ends." },
  sweep: { type: "180 | 240 | 300", default: "240", description: "How far round the arc goes." },
  indicator: {
    type: '"fill" | "needle" | "marker"',
    default: '"fill"',
    description: "A bar from zero, a needle, or a dot on the arc.",
  },
  bands: {
    type: "readonly MeasureBand[]",
    description: "Zones, each { to, label, tone }, that say whether a reading is good.",
  },
  track: {
    type: '"solid" | "bands" | "segments"',
    default: '"bands" with bands, else "solid"',
    description: "What the arc is drawn as.",
  },
  target: {
    type: "number | null",
    description: "A value to reach, marked across the arc. One beyond the ends is only named.",
  },
  targetLabel: { type: "string", default: '"Target"', description: "Its name, before the number." },
  ticks: {
    type: "boolean | number | readonly number[]",
    default: "false",
    description:
      "Numbers round the arc: true for about five round ones, about how many, or your own.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At most 12, 16 or 20rem wide.",
  },
  showValue: {
    type: "boolean",
    default: "true",
    description: "Whether the number stands in the dial.",
  },
  caption: { type: "string", description: "A line under the dial, read as its description." },
  noValueLabel: { ...chartRows.noValueLabel, description: "Stands for a missing reading." },
  format: chartRows.format,
  locale: chartRows.locale,
  labels: {
    type: "Partial<GaugeLabels>",
    default: "English",
    description:
      'What a screen reader says for the value: "72 of 100". `max` is null for a percentage, and where the scale doesn\'t begin at 0.',
  },
} satisfies PropDocs<GaugeOwnProps>;

export default {
  kind: "chart",
  id: "gauge",
  title: "Gauge",
  description: "One reading on an arc, with zones that say whether it is good.",
  category: "charts",
  keywords: ["dial", "speedometer", "radial meter", "score", "kpi"],
  imports: ["Gauge"],
  usage: 'export function Battery() {\n  return <Gauge label="Battery" value={72} />;\n}',
  examples: ["gauge-basic", "gauge-bands", "gauge-needle", "gauge-live"],
  exampleTitles: {
    "gauge-bands": "Zones and a target",
    "gauge-needle": "A needle past the end",
    "gauge-live": "A reading that changes",
  },
  props: [{ component: "Gauge", rows: ownProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      sweep: ["180", "240", "300"],
      indicator: ["fill", "needle", "marker"],
      track: ["solid", "bands", "segments"],
      state: ["default", "no-value"],
    },
    except: [
      {
        when: { state: ["no-value"], indicator: ["needle", "marker"] },
        why: "Without a value there is no pointer to tell them apart.",
      },
    ],
  },
  notes: [
    {
      id: "which-gauge",
      title: "When a dial helps",
      text: "Take a Gauge for one reading that people judge at a glance. Progress Ring is for several goals, and Meter for rows of quotas.",
    },
    {
      id: "past-the-ends",
      title: "Past the ends, and no value",
      text: "A reading beyond `min` or `max` stops the pointer at that end with a small arrow past it, and the number stays true. `null`, or a `min` that isn't below `max`, is no reading: there is no pointer, never one at zero.",
    },
    {
      id: "nearly-there",
      title: "Nearly there isn't there",
      text: 'A value that would be rounded to an end, a target or the border of a zone gets the digits that tell them apart, whatever `format` says: 99.995 % is written "99.995%", not "100%".',
    },
    layoutNote(
      "A Gauge is as wide as its place, up to 12, 16 or 20rem with `size`, and only as high as what it draws.",
      "A dial isn't mirrored in a right-to-left page.",
    ),
    chartColoursNote,
  ],
  accessibility:
    'With a value the gauge is a meter that says it with its zone: "72 of 100, Good". The target and the caption are its description. Without a value there is no meter, since one has to have a number, but a group with the same name that says No data. A gauge takes no focus.',
  motion:
    "The pointer and the fill move to a new value in 500 ms, and are there at once with reduced motion.",
} as const satisfies Item;

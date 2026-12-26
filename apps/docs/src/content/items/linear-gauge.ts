import type { LinearGaugeOwnProps, LinearGaugeValue, MeasureBand } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const linearGaugeProps = {
  value: {
    type: "number | null",
    description: "The reading. With null the scale stands alone, with noValueLabel.",
  },
  values: {
    type: "readonly LinearGaugeValue[]",
    description:
      "Up to four readings on one scale, in place of value. Each has a pointer and a name.",
  },
  label: { type: "string", description: "Accessible name of the gauge." },
  min: { type: "number", default: "0", description: "Where the scale begins." },
  max: { type: "number", default: "100", description: "Where the scale ends." },
  bands: {
    type: "readonly MeasureBand[]",
    description: "Stretches of the scale that say what a reading means.",
  },
  variant: {
    type: '"soft" | "solid"',
    default: '"soft"',
    description: "How strong the colours of the bands are.",
  },
  target: {
    type: "number | null",
    description: "A value to reach or to keep, marked by a diamond.",
  },
  targetLabel: {
    type: "string",
    default: '"Target"',
    description: "Its name, before the number.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: 'Which way the scale runs. With indicator="bulb" it always stands.',
  },
  indicator: {
    type: '"marker" | "fill" | "bulb"',
    default: '"marker"',
    description:
      "A pointer on the scale; a bar from zero, or from the end that is nearest to it; or a thermometer, whose liquid has the tone of the band it reaches. Several readings always have pointers.",
  },
  ticks: {
    type: "number | readonly number[]",
    default: "5",
    description: "About how many round numbers to mark, or which ones. 0 marks none.",
  },
  tickLabels: {
    type: '"all" | "ends" | "none"',
    default: '"all"',
    description:
      "Where numbers stand: at every mark that has room for one, at both ends, or nowhere.",
  },
  second: {
    type: "{ format?, convert: { factor, offset } }",
    description:
      "Writes a second scale on the other side, such as Fahrenheit: each value times factor plus offset. The reading has it too.",
  },
  showValue: {
    type: "boolean",
    default: "true",
    description: "Whether the reading is written beside its pointer.",
  },
  legend: {
    type: "boolean",
    default: "true",
    description:
      "Whether the bands and the target are named below the scale. Screen readers hear them in any case.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The track is 4, 8 or 12px thick, and a vertical gauge 8, 12 or 18rem high.",
  },
  format: chartRows.format,
  locale: chartRows.locale,
  noValueLabel: { ...chartRows.noValueLabel, description: "Stands for a missing reading." },
  bandText: {
    type: "string",
    default: '"{label} up to {to}"',
    description: "How a band is read out by screen readers.",
  },
} satisfies PropDocs<LinearGaugeOwnProps>;

const linearGaugeValueProps = {
  id: { type: "string", description: "Tells the reading apart from the others." },
  label: { type: "string", description: "Its name, over its pointer or beside it." },
  value: { type: "number | null", description: "The reading, or null for none." },
} satisfies PropDocs<LinearGaugeValue>;

const linearGaugeBandProps = {
  to: {
    type: "number",
    description: "Where the band ends. A value right on it belongs to the next one.",
  },
  label: { type: "string", description: "What a reading in it is, such as Comfortable." },
  tone: {
    type: '"neutral" | "success" | "warning" | "error"',
    description: "Its colour.",
  },
} satisfies PropDocs<MeasureBand>;

export default {
  kind: "chart",
  id: "linear-gauge",
  title: "Linear Gauge",
  description: "One reading on a straight scale with ticks, zones and a pointer.",
  category: "charts",
  keywords: ["thermometer", "scale", "range indicator", "52 week range", "ruler", "temperature"],
  imports: ["LinearGauge"],
  usage:
    'export function RoomTemperature() {\n  return (\n    <LinearGauge\n      label="Living room"\n      value={21}\n      max={40}\n      format={{ style: "unit", unit: "celsius" }}\n      bands={[\n        { to: 18, label: "Cold", tone: "neutral" },\n        { to: 25, label: "Comfortable", tone: "success" },\n        { to: 40, label: "Hot", tone: "error" },\n      ]}\n    />\n  );\n}',
  examples: [
    "linear-gauge-basic",
    "linear-gauge-bands",
    "linear-gauge-thermometer",
    "linear-gauge-several",
    "linear-gauge-balance",
  ],
  exampleTitles: {
    "linear-gauge-bands": "Bands and a target",
    "linear-gauge-thermometer": "A thermometer with two scales",
    "linear-gauge-several": "Several readings",
    "linear-gauge-balance": "A bar from zero",
  },
  props: [
    { component: "LinearGauge", rows: linearGaugeProps, inherits: renderNote("div") },
    { component: "LinearGauge values", rows: linearGaugeValueProps },
    { component: "LinearGauge bands", rows: linearGaugeBandProps },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      indicator: ["marker", "fill", "bulb"],
      bands: ["none", "soft", "solid"],
      size: ["sm", "md", "lg"],
      state: ["default", "no-value", "over"],
    },
    except: [
      {
        when: { orientation: ["horizontal"], indicator: ["bulb"] },
        why: "A thermometer always stands.",
      },
      {
        when: { state: ["no-value"], indicator: ["fill"] },
        why: "Without a value there is no mark, so it looks like the marker's.",
      },
      {
        when: { state: ["no-value"], bands: ["soft", "solid"] },
        why: "One empty scale for each size shows what a missing value does.",
      },
    ],
  },
  notes: [
    {
      id: "which-gauge",
      title: "When a scale helps",
      text: "Take a Linear Gauge where the place on a scale is what people want to know: a temperature, an acidity, a price between its lowest and its highest. For how much of something is used or done, a bar without a scale is calmer: Progress for a task, and a Progress Ring for a goal.",
    },
    {
      id: "past-the-ends",
      title: "Past the ends, and no value",
      text: "A reading beyond `min` or `max` rests at that end as an arrow, and its text goes on telling the true value. `null` is no reading: there is no pointer, never one at zero.",
    },
    layoutNote(
      "A horizontal Linear Gauge is as wide as its place, and in a narrow one it leaves out the numbers that have no room. A vertical one is as wide as its texts and 8, 12 or 18rem high with `size`; it grows with a larger height in `className`, such as `h-80`.",
      "In a right-to-left page the scale still runs from left to right, and the names below it follow the page.",
    ),
    chartColoursNote,
  ],
  accessibility:
    'With one reading the gauge is a meter that says the value and its band in words: "21°C, Comfortable". Several readings are a figure with a meter for each. Without a value there is no meter, since one has to have a number, but a group with the same name that says No data. The bands and the target are read as its description. Bands are told apart by gaps and by their names as well as by colour. A gauge takes no focus. Forced colours and print keep the scale.',
  motion:
    "Pointers and bars glide to a new value in 300 ms, and are there at once with reduced motion.",
  size: {
    limit: 3_200,
    why: "It draws a scale both ways, with bands, a target, and one reading or several.",
  },
  variables: [
    {
      name: "--glowyx-linear-gauge-track-size",
      default: "0.5rem",
      description: "How thick the track is. The mark on it and the foot of the glass follow.",
      part: ["linear-gauge-track", "linear-gauge-pointer"],
    },
  ],
} as const satisfies Item;

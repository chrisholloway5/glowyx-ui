import type { LiquidGaugeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows = {
  value: {
    type: "number | null",
    description:
      "How much is in it. null is for a value that nobody knows: the vessel is dashed and says so, where a 0 is an empty one.",
  },
  label: { type: "string", description: "Its accessible name: what is measured." },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label under the vessel.",
  },
  min: { type: "number", default: "0", description: "The value of an empty vessel." },
  max: { type: "number", default: "100", description: "The value of a full one." },
  format: chartRows.format,
  locale: chartRows.locale,
  shape: {
    type: '"circle" | "tank" | "battery" | "custom"',
    default: '"circle"',
    description: "The vessel. custom is the shape in path.",
  },
  path: {
    type: "string",
    description:
      "For custom: a closed SVG path in a box of 100 by 100. Draw it from the top of the box to the bottom, since the level is counted on the box.",
  },
  fillBy: {
    type: '"height" | "area"',
    default: '"height"',
    description:
      "What half full means in a circle: half its height, as on the gauge of a real tank, or half its area. The other shapes go by height.",
  },
  bands: {
    type: "MeasureBand[]",
    description:
      'What the levels mean: { to, label, tone }, with the tone "neutral", "success", "warning" or "error". The liquid takes the tone of its band, whose label stands under the vessel.',
  },
  target: { type: "number", description: "A level to reach, marked at the side." },
  targetLabel: {
    type: "string",
    default: '"Target"',
    description: "The word above the target's number.",
  },
  wave: {
    type: '"still" | "moving"',
    default: '"still"',
    description: "A moving one comes to rest after five seconds, unless playing is given.",
  },
  playing: {
    type: "boolean",
    description:
      "For a moving wave that goes on: whether it moves now. Give people a button that sets it to false.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The vessel is 6, 10 or 14rem high.",
  },
  showValue: {
    type: "boolean",
    default: "true",
    description: "Writes the value into the vessel. A long one is written smaller.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Stands in the vessel, and is read, when there is no value.",
  },
  valueText: {
    type: "({ value, max, band, target }) => string",
    default: '"1.4 of 2, Low, Target 1.8"',
    description:
      "What a screen reader says for the value. max is null with a percentage, and band and target are where there is none.",
  },
} satisfies PropDocs<LiquidGaugeOwnProps>;

export default {
  kind: "chart",
  id: "liquid-gauge",
  title: "Liquid Gauge",
  description: "A vessel filled to its level: a tank, a battery, a glass of water.",
  category: "charts",
  keywords: ["tank level", "water level", "battery", "fill gauge", "wave", "meter", "liquid fill"],
  imports: ["LiquidGauge"],
  usage:
    'export function Water() {\n  return (\n    <LiquidGauge\n      value={1.4}\n      max={2}\n      format={{ style: "unit", unit: "liter" }}\n      label="Water drunk today"\n    />\n  );\n}',
  examples: [
    "liquid-gauge-basic",
    "liquid-gauge-tank",
    "liquid-gauge-battery",
    "liquid-gauge-shape",
    "liquid-gauge-wave",
  ],
  exampleTitles: { "liquid-gauge-shape": "A shape of your own" },
  props: [{ component: "LiquidGauge", rows, inherits: renderNote("div") }],
  variants: {
    axes: {
      shape: ["circle", "tank", "battery"],
      wave: ["still", "moving"],
      fillBy: ["height", "area"],
      size: ["sm", "md", "lg"],
      state: ["default", "no-value"],
    },
    except: [
      {
        when: { shape: ["tank", "battery"], fillBy: ["area"] },
        why: "They are as wide at every height, so area and height are the same.",
      },
      {
        when: { state: ["no-value"], wave: ["moving"] },
        why: "An empty vessel has no wave.",
      },
      {
        when: { state: ["no-value"], fillBy: ["area"] },
        why: "Without a value nothing is filled.",
      },
    ],
  },
  notes: [
    {
      id: "height-or-area",
      title: "Height or area",
      text: 'In a circle a quarter of the height is only a fifth of the area. By default the level says it, as on the gauge of a real tank. With `fillBy="area"` a quarter of the disc is coloured, which is better where people compare several circles.',
    },
    {
      id: "honest-levels",
      title: "Empty, full and beyond",
      text: "0 is an empty vessel without a film on its ground, and 100 one that is full to the rim. Whatever lies between shows at least a drop, or a last gap. A value past an end stops there, and its number is the true one.",
    },
    {
      id: "other-measures",
      title: "When to take another",
      text: "People read a level well, but compare a row of bars better: take a Bar Chart for more than a few. For how far a task has got, take Progress.",
    },
    layoutNote(
      "The vessel is 6, 10 or 14rem high with `size`, and shrinks in a narrower place. Set `--glowyx-liquid-gauge-size` for another height, such as `[--glowyx-liquid-gauge-size:20rem]` in `className`.",
      "In a right-to-left page the target's mark stands on the left.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "A meter, named by label, that says its value, the band it is in and the target in words. A meter has to have a number, so without a value it is a group that holds noValueLabel. It isn't a stop of the Tab key, since there is nothing to do with it. The number is drawn in one colour on the liquid and in another above it, each with a contrast of 4.5:1. In forced colours the liquid has the system's highlight colour.",
  motion:
    "The level moves to a new value in 400 ms. A moving wave comes to rest after five seconds. With playing it goes on until you say otherwise, and it waits while it is out of view or in a hidden tab. With reduced motion nothing moves.",
  size: {
    limit: 3_100,
    why: "Three vessels, a level by height or by area, a wave that comes to rest, bands, a target, and a number in one colour on the liquid and in another above it.",
  },
  variables: [
    {
      name: "--glowyx-liquid-gauge-size",
      default: "10rem",
      description: "How high the vessel is. Its width follows.",
    },
  ],
} as const satisfies Item;

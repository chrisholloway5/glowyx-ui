import type { BarRaceChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows, chartKeyboard } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  legend: _legend,
  legendPlacement: _placement,
  indexAxis: _indexAxis,
  guide: _guide,
  rowWidth: _rowWidth,
  group: _group,
  range: _range,
  defaultRange: _defaultRange,
  onRangeChange: _onRange,
  hiddenSeries: _hidden,
  defaultHiddenSeries: _defaultHidden,
  onHiddenSeriesChange: _onHidden,
  idKey: _idKey,
  children: _children,
  ...baseRows
} = chartBaseRows;

const barRaceChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each name at each time, in any order. A name without a row or a value at a time is out of the ranking then.",
  },
  index: { type: "LabelKey<T> | TimeKey<T>", description: "The field with the time." },
  nameKey: {
    type: "LabelKey<T>",
    description: "The field with the name of whoever takes part: a city, a team, a product.",
  },
  valueKey: { type: "NumericKey<T>", description: "The number field that the places go by." },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "What the numbers are, in the tooltip and in what screen readers read.",
  },
  indexScale: {
    type: '"label" | "time" | "number"',
    default: '"number" for numbers, else "label"',
    description:
      'Texts stay in the order in which they first come. Numbers are sorted, and so are dates with "time", which are then written out in the reader\'s language.',
  },
  top: { type: "number", default: "10", description: "How many places there are." },
  labels: {
    type: '"inside" | "beside"',
    default: '"inside"',
    description:
      "The names at the end of their bars, and next to a bar that is too short for its name; or in a column before the bars. A name that fits nowhere is cut, and the tooltip has it whole.",
  },
  colors: {
    type: "Record<string, string>",
    default: "the chart colours",
    description:
      "Any CSS colour, by name. Without one a name gets the next chart colour when it first appears, and keeps it.",
  },
  icons: {
    type: "Record<string, ReactNode>",
    description: "A 16px picture before a name, such as a flag.",
  },
  total: {
    type: "boolean",
    default: "false",
    description:
      "Writes the sum of everybody at that time above the bars, also of those that aren't in sight.",
  },
  step: {
    type: "number",
    description: "Which of the times shows, counted from 0, when you hold it.",
  },
  defaultStep: { type: "number", default: "0", description: "The time it begins at." },
  onStepChange: { type: "(step) => void", description: "Called with the place of each new time." },
  playing: { type: "boolean", description: "Whether it plays, when you hold it." },
  defaultPlaying: {
    type: "boolean",
    default: "false",
    description: "Starts by itself, but not for people who ask for reduced motion.",
  },
  onPlayingChange: {
    type: "(playing) => void",
    description: "Called when it starts and when it stops, also at the last time.",
  },
  speed: { type: "number", default: "1", description: "Times for each second." },
  loop: { type: "boolean", default: "false", description: "Begins again after the last time." },
  timeLabel: {
    type: "string",
    default: '"Time"',
    description: 'Names the player and its slider, such as "Year".',
  },
  placeLabel: {
    type: "string",
    default: '"Place"',
    description: "What a place in the ranking is called, in tooltip and table.",
  },
  bestPlaceLabel: {
    type: "string",
    default: '"Best place"',
    description: "The table's column with the best place of each name.",
  },
  totalLabel: { type: "string", default: '"Total"', description: "Stands before the sum." },
  playLabel: { type: "string", default: '"Play"', description: "The button's name at rest." },
  pauseLabel: { type: "string", default: '"Pause"', description: "Its name while it plays." },
  restartLabel: { type: "string", default: '"Restart"', description: "Its name at the end." },
  ...baseRows,
  size: {
    ...baseRows.size,
    description: "Rows 1.5, 2.25 or 3rem high, with fewer or more ticks.",
  },
  summary: {
    ...baseRows.summary,
    description:
      "Without a description, tells screen readers in a sentence who has the first three places.",
  },
  indexLabel: { ...baseRows.indexLabel, default: "the name field's name" },
  timeZone: {
    ...baseRows.timeZone,
    description: 'Whose clock and calendar dates are read by, such as "Europe/Paris".',
  },
  annotations: {
    ...baseRows.annotations,
    description:
      "Targets and shaded stretches on the value axis, as plain data with axis: \"value\". One that the axis hasn't grown to yet isn't there.",
  },
  animate: {
    ...baseRows.animate,
    description:
      "With none it plays in whole steps, and nothing glides. With enter the bars also grow once, when they are first seen.",
  },
  value: {
    ...baseRows.value,
    description:
      "The name that is followed, when you hold it: it keeps its colour, and the others fade. With it, with defaultValue or with onValueChange, a click, a tap or Enter on a bar picks it, and a button below the chart does the same.",
  },
  defaultValue: {
    ...baseRows.defaultValue,
    description: "The name that is followed to begin with.",
  },
  onValueChange: {
    ...baseRows.onValueChange,
    description: "Called with the name that was picked, and with null when it is pressed again.",
  },
} satisfies PropDocs<BarRaceChartOwnProps<object>>;

export default {
  kind: "chart",
  id: "bar-race-chart",
  title: "Bar Race Chart",
  description: "A ranking that plays through time, with bars growing and changing places.",
  category: "charts",
  size: {
    limit: 3_900,
    why: "Beside the bars, whose names and numbers find their place by themselves, it has a player, the ranking in words and a table of its own. The sums are in a file of their own.",
  },
  keywords: ["ranking", "timeline", "animated bar chart", "leaderboard", "top ten", "over time"],
  imports: ["BarRaceChart"],
  usage:
    'export function LargestCities() {\n  const people = [\n    { city: "Calder", year: 2000, millions: 7.4 },\n    { city: "Miravel", year: 2000, millions: 5.1 },\n    { city: "Calder", year: 2010, millions: 8.2 },\n    { city: "Miravel", year: 2010, millions: 9.6 },\n  ];\n\n  return (\n    <BarRaceChart\n      data={people}\n      index="year"\n      nameKey="city"\n      valueKey="millions"\n      valueLabel="Millions of people"\n      timeLabel="Year"\n      label="The largest cities"\n    />\n  );\n}',
  examples: [
    "bar-race-chart-basic",
    "bar-race-chart-total",
    "bar-race-chart-story",
    "bar-race-chart-months",
  ],
  props: [{ component: "BarRaceChart", rows: barRaceChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      state: ["paused", "playing", "ended"],
      labels: ["inside", "beside"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "between",
      title: "Between two times",
      text: "While it plays, bars and numbers glide from one time to the next, rounded to the digits that your data has. These are a drawing and not data: tooltip, table and what screen readers read have only your own numbers, and as soon as it stops, the bars stand at a real time. Two bars change places when their values cross. Of equal ones the one that was in front stays there.",
    },
    {
      id: "missing",
      title: "Who comes and goes",
      text: "A name without a value at a time leaves the ranking below the last place, and comes back the same way. It is never drawn as 0. If your data has a gap that means nothing, fill it before you hand it over.",
    },
    {
      id: "axis",
      title: "The axis",
      text: "It ends at the largest value so far, so it grows with the race and never shrinks while it plays. The bar in front therefore fills the plot from the first time on, and hardly seems to grow: read places and distances from the bars, and growth from the numbers. Where growth itself is the point, a Line Chart shows it better.",
    },
    layoutNote(
      "The chart is as high as its rows and the player below them need.",
      "The plot doesn't mirror in a right-to-left page: bars grow to the right. The player follows the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the bars, then to the play button, then to the time." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "On the bars, goes to the next or the previous place.",
    },
    { keys: "Home or End", action: "On the bars, goes to the first or the last place." },
    chartKeyboard[5],
    chartKeyboard[6],
    { keys: "Enter or Space", action: "On the button, plays, pauses or restarts." },
    { keys: "Arrow keys", action: "On the time, pauses and goes to the next or the previous one." },
  ],
  accessibility: `The chart is a figure named by label, and described by description or by who has the first three places. The bars are one stop in the Tab order, a slider that reads each name with its value and its place. The player below is a button and a second slider. While it plays nothing is announced; when it stops, or when somebody moves the slider, the time and the first three places are said once. A table for screen readers has the last ranking and the best place of each name. Names stand beside or on their bars, so nobody has to tell colours apart.`,
  motion:
    "It never starts by itself unless you ask for it, and always has a button that stops it. It rests in a hidden tab and out of view. With reduced motion it goes from time to time without gliding, at most once in two seconds, and only when somebody presses Play.",
  variables: [
    {
      name: "--glowyx-bar-race-chart-radius",
      type: "radius",
      default: "calc(var(--radius) / 2)",
      description: "The two corners at the end of a bar.",
      part: "bar-race-chart-bar",
    },
  ],
} as const satisfies Item;

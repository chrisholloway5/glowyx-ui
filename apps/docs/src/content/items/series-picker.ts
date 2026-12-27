import type { SeriesPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<SeriesPickerOwnProps> = {
  series: {
    type: "readonly { id, label, group?, color?, detail? }[]",
    description: "What can be chosen. Those with the same group stand under its heading.",
  },
  value: {
    type: "readonly string[]",
    description: "The chosen ids, in order. With it they change only through this prop.",
  },
  defaultValue: {
    type: "readonly string[]",
    description: "The ids chosen to begin with. Without it those of start.",
  },
  onValueChange: { type: "(ids: string[]) => void", description: "The choice changed." },
  max: { type: "number", default: "8", description: "The most that can be chosen." },
  start: {
    type: "readonly string[]",
    description: "What “Back to the first choice” goes to. Without it defaultValue.",
  },
  rest: {
    type: '"pale" | "hidden"',
    default: '"pale"',
    description: "What your chart does with the lines that aren't chosen.",
  },
  onRestChange: {
    type: '(rest: "pale" | "hidden") => void',
    description: "With it the reader chooses between pale and hidden.",
  },
  onHover: {
    type: "(id: string | null) => void",
    description: "The line pointed at or walked to, so that your chart can light it, or null.",
  },
  variant: {
    type: '"panel" | "popover"',
    default: '"popover"',
    description: "Open on the page, or behind a button.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The height of the button." },
  disabled: { type: "boolean", default: "false", description: "Nothing can be changed." },
  locale: { type: "Intl.LocalesArgument", description: "The language of the numbers." },
  labels: {
    type: "Partial<SeriesPickerLabels>",
    description: "The words it writes, for another language.",
  },
};

export default {
  kind: "chart",
  id: "series-picker",
  title: "Series Picker",
  description: "Picks the few lines to read out of many, and keeps the colour of each.",
  category: "charts",
  keywords: [
    "legend filter",
    "choose series",
    "compare lines",
    "multi select legend",
    "isolate series",
  ],
  imports: ["SeriesPicker"],
  usageImports: [{ names: ["useState"], from: "react" }],
  clientUsage: true,
  usage:
    'export function Cities() {\n  const [chosen, setChosen] = useState(["oslo"]);\n\n  return (\n    <SeriesPicker\n      series={[\n        { id: "oslo", label: "Oslo" },\n        { id: "rome", label: "Rome" },\n      ]}\n      value={chosen}\n      onValueChange={setChosen}\n    />\n  );\n}',
  examples: ["series-picker-basic", "series-picker-groups", "series-picker-limit"],
  props: [{ component: "SeriesPicker", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { variant: ["popover", "panel"], size: ["sm", "md"] } },
  notes: [
    {
      id: "chart",
      title: "With your chart",
      text: "It draws nothing. Hand it your series, filter your chart by the choice, and give the chart the colours of `useSeriesColors(chosen)`, called where you keep the choice. A series keeps its colour while others come and go. Each call remembers for itself, so a chart that comes later than the picker may count anew: give your series a `color` then.",
    },
    layoutNote(
      "The panel is as wide as its place, at most 24rem, and its list at most 16rem high.",
      "In a right-to-left page the whole of it is mirrored.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Arrow keys", action: "In the search, move along the series." },
    { keys: "Page Up or Page Down", action: "Ten at a time." },
    { keys: "Enter", action: "Chooses the series, or lets it go." },
    { keys: "Shift + Enter", action: "Chooses only this one." },
    { keys: "Escape", action: "Empties the search, then closes." },
  ],
  accessibility:
    "A search field with a list in which several can be chosen. Each chosen series says its place and the most there may be, one that can't be chosen says why, and the chosen ones stand in a list of their own with buttons to remove them. How many are chosen is said once the choice has changed.",
} as const satisfies Item;

import type { TileMapCategory, TileMapOwnProps, TilePlace } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tileMapProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each place, in any order. Of two rows for one place the first counts. A place without a row, or without a value, is hatched.",
  },
  index: {
    type: "LabelKey<T>",
    description:
      "The field that names the place: its id, its short name or its full name in the layout, in capitals or not.",
  },
  series: {
    type: "{ key, label }",
    description:
      "The number field and what it is called. With categories, the field that holds the key of one.",
  },
  layout: {
    type: '"us-states" | "europe" | TilePlace[]',
    description: "Where the places lie: a layout by name, or your own.",
  },
  tile: {
    type: '"square" | "hexagon"',
    default: '"square"',
    description:
      "The shape of a tile. Hexagons give a softer outline: their odd rows stand half a tile further to the right.",
  },
  scale: {
    type: "ColorScaleOptions",
    default: "five equal steps",
    description:
      'How values turn into steps of colour: type ("sequential" or "diverging"), steps (3, 5 or 7), method ("equal", "quantile" or "sqrt"), thresholds, domain and midpoint. Pass a domain when two maps are to be compared.',
  },
  categories: {
    type: "TileMapCategory[]",
    description: "What a place can be, when it has a kind and not a number.",
  },
  showValues: {
    type: "boolean",
    default: "false",
    description:
      "Writes the value below the code, or the category's mark, where a tile has room for it. The code always shows.",
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Explains the colours below the map.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How large a tile gets: 2.25, 3 or 4rem. In a narrow place all get smaller.",
  },
  value: {
    type: "string | null",
    description:
      "The picked place, by its id in the layout, when you hold it. Without onValueChange it is shown, and people can't change it.",
  },
  defaultValue: { type: "string | null", description: "The place that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with the id of the place that was picked, and with null when it is picked again. With it a click, a tap or Enter picks a place, and a button below the map does the same.",
  },
  label: chartRows.label,
  description: {
    ...chartRows.description,
    description: "What the map shows, read after its name in place of the summary.",
  },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label and description above the map.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers which place is highest and lowest, or how many there are of each category.",
  },
  extremesLabel: {
    type: "string",
    default: '"Highest: {highest} in {highestAt}. Lowest: {lowest} in {lowestAt}."',
    description: "That sentence for numbers.",
  },
  rankText: {
    type: "(rank, count) => string",
    default: '"3rd of 50"',
    description:
      "How a place stands among those that have a value, the highest first. Return an empty text to leave it out.",
  },
  unknownLabel: {
    type: "string",
    default: '"Not on this map: {names}"',
    description: "Names the codes in the data that the layout doesn't have, below the map.",
  },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}" and "Deselect {name}"',
    description: "Names the button below the map.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a tile to select it"',
    description: "Stands in the button's place until a tile was pointed at.",
  },
  format: chartRows.format,
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the data is on its way: without any yet, a quiet placeholder stands in.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<TileMapOwnProps<object>>;

const placeProps = {
  id: { type: "string", description: "Its code in the data, and in value." },
  name: { type: "string", description: "Shown in the tooltip, and read." },
  short: { type: "string", description: "Written on the tile: two or three letters." },
  column: { type: "number", description: "Counted from the left." },
  row: { type: "number", description: "Counted from the top." },
} satisfies PropDocs<TilePlace>;

const categoryProps = {
  key: { type: "string", description: "What stands in the data." },
  label: { type: "string", description: "Its name in the legend, the tooltip and the table." },
  color: {
    type: "string",
    default: "var(--chart-<n>)",
    description: "Any CSS colour. The text on it turns black or white by itself.",
  },
  mark: {
    type: "string",
    default: "the label's first letter",
    description: "What showValues and forced colours write on the tile and in the legend.",
  },
} satisfies PropDocs<TileMapCategory>;

export default {
  kind: "chart",
  id: "tile-map",
  title: "Tile Map",
  description: "A country as equal tiles, so small states count as much as large ones.",
  category: "charts",
  keywords: [
    "us map",
    "state map",
    "europe map",
    "tile grid map",
    "choropleth",
    "cartogram",
    "hexagon map",
    "region",
  ],
  imports: ["TileMap"],
  usage:
    'export function Members() {\n  const members = [\n    { state: "California", share: 0.31 },\n    { state: "Texas", share: 0.24 },\n    { state: "VT", share: 0.42 },\n  ];\n\n  return (\n    <TileMap\n      data={members}\n      index="state"\n      series={{ key: "share", label: "Members" }}\n      layout="us-states"\n      label="Members by state"\n      format={{ style: "percent" }}\n    />\n  );\n}',
  examples: ["tile-map-basic", "tile-map-europe", "tile-map-plans", "tile-map-districts"],
  exampleTitles: {
    "tile-map-europe": "Hexagons with values",
    "tile-map-plans": "Kinds, to pick from",
    "tile-map-districts": "Places of your own",
  },
  props: [
    { component: "TileMap", rows: tileMapProps, inherits: renderNote("figure") },
    { component: "TilePlace", rows: placeProps },
    { component: "TileMapCategory", rows: categoryProps },
  ],
  variants: {
    axes: {
      tile: ["square", "hexagon"],
      layout: ["us-states", "europe"],
      showValues: ["no", "yes"],
      scale: ["sequential", "diverging", "categories"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { layout: ["europe"], scale: ["diverging", "categories"] },
        why: "The colours are the same on every layout.",
      },
      {
        when: { state: ["selected"], size: ["sm", "lg"] },
        why: "The line around the picked tile is as thick in every size.",
      },
      {
        when: { state: ["selected"], scale: ["diverging", "categories"] },
        why: "It is the same on every colour.",
      },
      {
        when: { state: ["empty"], tile: ["hexagon"] },
        why: "Without data there are no tiles.",
      },
      {
        when: { state: ["empty"], layout: ["europe"] },
        why: "Without data there are no tiles.",
      },
      {
        when: { state: ["empty"], showValues: ["yes"] },
        why: "Without data there are no values.",
      },
      {
        when: { state: ["empty"], scale: ["diverging", "categories"] },
        why: "Without data there are no colours.",
      },
    ],
  },
  notes: [
    {
      id: "layouts",
      title: "Layouts",
      text: '`us-states` has the fifty states and the District of Columbia. `europe` has 41 countries: the European Union, Iceland, Norway, Switzerland, the United Kingdom and their neighbours from Belarus to Türkiye, without the smallest states. The two are data, exported as `tileLayouts`, so that you can add a place, leave one out, or name them in another language: `tileLayouts.europe.map((place) => ({ ...place, name: names.of(place.id) }))` with `new Intl.DisplayNames("fr", { type: "region" })` as `names`. Keep your own layout outside of the component.',
    },
    {
      id: "codes",
      title: "Codes that don't fit",
      text: "A code that isn't in the layout is never dropped in silence: it is named below the map, and its value is in the table. Europe goes by ISO's codes, so statistics that write `EL` for Greece show up there. A place that is on the map and not in the data is hatched, which doesn't pass for zero.",
    },
    {
      id: "rates",
      title: "Show rates, not counts",
      text: "Tiles stop a large state from looking important for its size. They don't stop a populous one: a map of plain counts mostly shows where people live. Divide by the people, orders or households there first. For exact comparisons take a Bar Chart, sorted.",
    },
    layoutNote(
      "The map is as wide as its place, until its tiles are 2.25, 3 or 4rem wide with `size`; `max-w-none` in `className` lets it fill any width. At 320px a tile of the states is still about 25px wide.",
      "In a right-to-left page west stays on the left.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The map is a figure named by label, and described by description or by its highest and lowest place. Its plot is one stop in the Tab order: a slider that says each place with its value and its rank, such as Vermont: 66%, 23rd of 51. Touch users tap a tile. A table for screen readers lists every place by name, and codes that aren't on the map. Every tile has its code written on it. The legend is a list of the steps with their numbers. In forced colours tiles have an edge and their value, or their category's mark, instead of a colour.",
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the map, at the first place by name, the picked one, or the one you left.",
    },
    { keys: "Arrow keys", action: "Move to the nearest place that way, as the map shows it." },
    { keys: "Home or End", action: "Moves to the first or the last place by name." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the places by name." },
    {
      keys: "Enter or Space",
      action: "Picks the place, or lets go of it, where places can be picked.",
    },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  motion: "Nothing moves. Colours change at once with the data.",
  variables: [
    {
      name: "--glowyx-tile-map-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.4)",
      description: "The corner of a square tile.",
      part: ["tile-map-face", "tile-map-picked", "tile-map-swatch"],
    },
  ],
} as const satisfies Item;

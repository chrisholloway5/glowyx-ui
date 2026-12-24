import type { DotMapLink, DotMapOwnProps, DotMapPoint } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const dotMapProps = {
  points: {
    type: "readonly DotMapPoint[]",
    description: "The marked places, in any order. Up to about forty can be told apart.",
  },
  area: {
    type: '"world" | [west, south, east, north]',
    default: '"world"',
    description:
      "What the map shows, in degrees. The world comes without Antarctica. An area whose west is more than its east reaches over the date line.",
  },
  links: {
    type: "readonly DotMapLink[]",
    description:
      "Arcs from one point to another, the short way round the world. They grow stronger towards their end.",
  },
  highlight: {
    type: "readonly { longitude, latitude, radius }[]",
    description: "Colours the land within so many kilometres of a place.",
  },
  density: {
    type: '"coarse" | "fine"',
    default: '"coarse"',
    description:
      "About 1,900 dots for the world, or 6,500 for a map that is shown large. An area is always fine.",
  },
  dot: {
    type: '"circle" | "square" | "hexagon"',
    default: '"circle"',
    description: "The shape of a dot. Hexagons have a path some twenty times as long.",
  },
  pulse: {
    type: '"none" | "selected"',
    default: '"none"',
    description: "Sends three rings out from a point when it is picked.",
  },
  decorative: {
    type: "boolean",
    default: "true without a label and points",
    description:
      "Makes the map a picture that says nothing: hidden from screen readers, without a pointer or a tab stop. Points and links are still drawn.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The map is at most 10, 16 or 24rem high, and as wide as that makes it. Points and arcs grow with it.",
  },
  value: {
    type: "string | null",
    description:
      "The picked point's id, when you hold it. Without onValueChange it is shown, and people can't change it.",
  },
  defaultValue: { type: "string | null", description: "The point that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with the id of the point that was picked, and with null when it is picked again. With it a click, a tap or Enter picks a point, and a button below the map does the same.",
  },
  label: {
    type: "string",
    default: '"Map" with points',
    description: "Accessible name of the map, its slider and its table.",
  },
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
    description: "Without a description, tells screen readers how many places there are.",
  },
  summaryLabel: {
    type: "string",
    default: '"{count} places, from {first} in the west to {last} in the east."',
    description: "That sentence.",
  },
  indexLabel: {
    type: "string",
    default: '"Place"',
    description: "Heads the names in the table for screen readers.",
  },
  noteLabel: { type: "string", default: '"Note"', description: "Heads the notes there." },
  linksLabel: {
    type: "string",
    default: '"Links to"',
    description: "Stands before the places that a point's arcs lead to.",
  },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}" and "Deselect {name}"',
    description: "Names the button below the map.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a place to select it"',
    description: "Stands in the button's place until a point was pointed at.",
  },
  emptyLabel: {
    ...chartRows.emptyLabel,
    description: "Shown in place of a map with a label and without points or a highlight.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Whether the points are on their way: without any yet, a quiet placeholder stands in.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<DotMapOwnProps>;

const pointProps = {
  id: { type: "string", description: "Stands in links and in value." },
  name: { type: "string", description: "Shown in the tooltip, and read." },
  longitude: { type: "number", description: "East is positive: 13.4 for Berlin." },
  latitude: { type: "number", description: "North is positive: 52.5 for Berlin." },
  note: { type: "string", description: "A line about it, in the tooltip and the table." },
  tone: {
    type: '"brand" | "info" | "success" | "warning" | "error" | "default"',
    default: '"brand"',
    description: "Its colour. Say in the note what it means.",
  },
} satisfies PropDocs<DotMapPoint>;

const linkProps = {
  from: { type: "string", description: "The id of the point where the arc begins." },
  to: { type: "string", description: "The id of the point where it ends." },
} satisfies PropDocs<DotMapLink>;

export default {
  kind: "chart",
  id: "dot-map",
  title: "Dot Map",
  description: "A light world of dots with places marked on it, and no map service behind it.",
  category: "charts",
  keywords: [
    "world map",
    "map with markers",
    "dotted map",
    "locations",
    "offices",
    "arcs",
    "globe",
    "background",
  ],
  imports: ["DotMap"],
  usage:
    'export function Offices() {\n  const offices = [\n    { id: "ber", name: "Berlin", longitude: 13.4, latitude: 52.5 },\n    { id: "nbo", name: "Nairobi", longitude: 36.8, latitude: -1.3 },\n  ];\n\n  return <DotMap points={offices} label="Our offices" />;\n}',
  examples: ["dot-map-basic", "dot-map-arcs", "dot-map-area", "dot-map-backdrop"],
  exampleTitles: {
    "dot-map-arcs": "Where orders go",
    "dot-map-area": "One continent, with what is in reach",
    "dot-map-backdrop": "Behind a heading",
  },
  props: [
    { component: "DotMap", rows: dotMapProps, inherits: renderNote("figure") },
    { component: "DotMapPoint", rows: pointProps },
    { component: "DotMapLink", rows: linkProps },
  ],
  variants: {
    axes: {
      density: ["coarse", "fine"],
      dot: ["circle", "square", "hexagon"],
      pulse: ["none", "selected"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "decorative"],
    },
    except: [
      {
        when: { pulse: ["selected"], state: ["default", "decorative"] },
        why: "Only a picked point sends out rings.",
      },
      {
        when: { size: ["sm"], density: ["fine"] },
        why: "The dots would be smaller than a pixel.",
      },
    ],
  },
  notes: [
    {
      id: "land",
      title: "The land",
      text: "The dots come with the package, so no request leaves the page and nobody has to be named below the map. They say where land is and nothing about countries, so there are no borders to get wrong. All of them are one path, which costs a phone next to nothing. They stand 1.4° apart at the closest: below an area of some 20° there are too few to know a coast by.",
    },
    {
      id: "close-points",
      title: "Points close together",
      text: "Points that would lie on each other move apart a little, always in the same way, so London may stand a little west of itself when Paris is there too. A point outside of `area` isn't drawn, but it is in the table. An arc from or to an id that no point has isn't drawn either, and the table names that id.",
    },
    {
      id: "decoration",
      title: "As decoration",
      text: "`<DotMap />` alone is a picture of the world, hidden from screen readers. `decorative` does the same to a map with points and arcs, for a place behind a heading. Let it fade where the text stands with a `mask-image`, and give the heading what the picture says.",
    },
    layoutNote(
      "The map is as wide as its place, until it is 10, 16 or 24rem high with `size`; `max-w-none` in `className` lets it fill any width. Points keep their size on a phone, and one is picked from up to 24px away.",
      "In a right-to-left page west stays on the left.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "With points the map is a figure named by label, and described by description or by how many places there are. Its plot is one stop in the Tab order: a slider that goes through the places and says each name, its note and where its arcs lead. Touch users tap a point. A table for screen readers lists every place from west to east. A decorative map is hidden from all of that. In forced colours points, arcs and land take the system's colours.",
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the map, at the place furthest west, the picked one, or the one you left.",
    },
    { keys: "Arrow keys", action: "Move to the nearest place that way, as the map shows it." },
    { keys: "Home or End", action: "Moves to the place furthest west or east." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the places from west to east." },
    {
      keys: "Enter or Space",
      action: "Picks the place, or lets go of it, where places can be picked.",
    },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  motion:
    'Nothing moves by itself. With pulse="selected" a picked point sends out three rings in about four seconds, and none with reduced motion.',
} as const satisfies Item;

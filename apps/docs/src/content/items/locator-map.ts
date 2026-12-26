import type { LocatorMapOwnProps, LocatorMapPinOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const map: PropDocs<LocatorMapOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. What the map shows, such as "Our offices": its name for a screen reader.',
  },
  map: {
    type: '"world" | LocatorMapDrawing | LocatorMapPicture',
    default: '"world"',
    description:
      "What is under the pins: the outline of the world, a drawing of your own as { path, viewBox, bounds }, or a picture as { src, width, height, bounds }. The bounds are its edges in degrees: west, south, east, north.",
  },
  view: {
    type: '"fit" | "all"',
    default: '"fit"',
    description: "Closes in on the pins, or shows the whole map.",
  },
  land: {
    type: '"solid" | "outline"',
    default: '"solid"',
    description: "The land as a calm surface or as fine lines.",
  },
  ratio: {
    type: "number",
    description:
      "Width by height. Default 1.6 for the world closed in on, and else the shape of the map itself.",
  },
  value: { type: "string | null", description: "The chosen place, when you keep it." },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The place chosen at the start.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Runs when somebody chooses a place, by its pin or by its row.",
  },
  interactive: {
    type: "boolean",
    default: "false",
    description: "Whether people can move the map and enlarge it, as in a Pan Zoom.",
  },
  list: {
    type: '"none" | "beside" | "below"',
    default: '"none"',
    description:
      "The same places as rows, with their notes. Beside the map it goes below it where there is little room.",
  },
  labels: {
    type: "Partial<LocatorMapLabels>",
    description:
      "The words: map, list, joined and outside, and zoom with those of Pan Zoom, for another language.",
  },
  children: {
    type: "ReactNode",
    description:
      "The LocatorMapPins, straight in it, in the order of the list. What else you put in stands below the map.",
  },
};

const pin: PropDocs<LocatorMapPinOwnProps> = {
  value: { type: "string", description: "Required. Which place it is." },
  latitude: { type: "number", description: "Required. How far north, from -90 to 90." },
  longitude: { type: "number", description: "Required. How far east, from -180 to 180." },
  title: { type: "string", description: 'Required. Its name, such as "Lisbon".' },
  description: { type: "string", description: 'What it is, in a few words: "Head office".' },
  variant: {
    type: '"pin" | "dot" | "number" | "label"',
    description:
      'A pin, a dot, a disc with its number in the list, or a dot with the name beside it. Default "number" for a map with a list of its own, and else "pin".',
  },
  children: {
    type: "ReactNode",
    description:
      "Its note, in the list and on a press: the address, the opening hours, a link to directions.",
  },
};

export default {
  kind: "component",
  id: "locator-map",
  title: "Locator Map",
  description: "Shows where your offices or shops are, with a list, on a map that loads nothing.",
  category: "media",
  keywords: ["store locator", "office map", "find us", "pins", "branches", "location"],
  imports: ["LocatorMap", "LocatorMapPin"],
  usage:
    '<LocatorMap label="Our offices" list="beside">\n  <LocatorMapPin value="lisbon" title="Lisbon" description="Head office" latitude={38.72} longitude={-9.14}>\n    Rua das Flores 41\n  </LocatorMapPin>\n  <LocatorMapPin value="vienna" title="Vienna" latitude={48.21} longitude={16.37} />\n</LocatorMap>',
  examples: ["locator-map-offices", "locator-map-region", "locator-map-town"],
  exampleTitles: {
    "locator-map-offices": "Offices with their list",
    "locator-map-region": "Closed in on three cities",
    "locator-map-town": "A plan of a town, to move and enlarge",
  },
  variants: {
    axes: {
      land: ["solid", "outline"],
      variant: ["pin", "dot", "number", "label"],
      list: ["none", "beside", "below"],
      state: ["still", "interactive"],
    },
    except: [
      {
        when: { list: ["beside", "below"], state: ["interactive"] },
        why: "The map moves the same way with a list.",
      },
    ],
  },
  notes: [
    {
      id: "private",
      title: "Nobody else hears of the visitor",
      text: "The map is drawn with the page, on the server too: no tiles, no key, no cookie, and no address of a visitor sent to a map service. For streets that people can search, show a map service with the `VideoEmbed` that asks first.",
    },
    {
      id: "town",
      title: "A map of a town",
      text: "The outline of the world is too coarse for a town: it shows 16 degrees from side to side or more, and people can enlarge it to 6. Bring a drawing or a picture of the town for that, and say in `bounds` which degrees its edges are. The export of most map services tells them. For a plan that isn't to scale, give a drawing `project`, which answers with the point of a place. A function can't come from a server component, so that one needs a client component around it.",
      code: 'const town = {\n  src: "/town.webp",\n  darkSrc: "/town-dark.webp",\n  width: 1280,\n  height: 800,\n  // West, south, east, north.\n  bounds: [13.0, 47.79, 13.08, 47.823],\n} as const;\n\n<LocatorMap label="Our shops" map={town} list="below">',
    },
    {
      id: "close",
      title: "Pins that lie on each other",
      text: "Pins closer than 28 px stand as one, with their count. A press lists them, and they come apart as people enlarge an `interactive` map. A name that finds no room beside its pin goes to the other side, and else into the note.",
    },
    {
      id: "own-list",
      title: "The list in a place of your own",
      text: "Put a `LocatorMapList` into the map in place of `list`, with a heading or in a card of yours. With a height and `overflow-y-auto` it scrolls by itself, and goes along to the pin that was pressed.",
      code: '<LocatorMap label="Our shops">\n  {pins}\n  <h3>All shops</h3>\n  <LocatorMapList className="max-h-80 overflow-y-auto" />\n</LocatorMap>',
    },
    {
      id: "missing",
      title: "What isn't on the map",
      text: "A place beyond the edges of your map stays in the list, which says so. One whose numbers can't be, as when the two are swapped, does the same, and a warning in development names it. When a picture can't be loaded, the list takes its place, also with `list=\"none\"`.",
    },
  ],
  props: [
    {
      component: "LocatorMap",
      rows: { ...map, render: renderRow },
      inherits: {
        ...renderNote("div"),
        text: "Also takes any figure attribute. More on render in",
      },
    },
    {
      component: "LocatorMapPin",
      rows: pin,
      inherits: {
        text: "Also takes any button attribute, for the pin on the map. Its note is a",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    {
      component: "LocatorMapList",
      rows: {
        className: { type: "string", description: "Classes for the list, such as its height." },
      },
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the pins, in the order of the list." },
    { keys: "Enter, Space", action: "Opens the note of a pin, or chooses a row." },
    { keys: "Esc", action: "Closes the note and goes back to the pin." },
    {
      keys: "+, -, 0, Arrow keys",
      action:
        "With interactive, while the map itself has the focus: enlarge it, make it smaller, show all of it and move it. A pin that Tab reaches out of view comes into view.",
    },
  ],
  accessibility:
    "The map is a figure with the name you give it, and the land is hidden from screen readers. Each pin is a button with the name of its place and what it is, at least 24 px large. The list holds the same places with the same notes, so nobody needs the map. The chosen place is marked as the current one in both. The map isn't mirrored on a page that is written from right to left.",
  size: {
    limit: 5100,
    why: "It is a map, its pins in four looks and its list, which know of each other, and the look of each.",
  },
  motion:
    "A pin grows a little under the pointer. An interactive map glides to a place that is out of view. Neither moves with reduced motion.",
  variables: [
    {
      name: "--glowyx-locator-map-list-width",
      default: "17rem",
      description: "How wide the list is beside the map.",
      part: "locator-map-row",
    },
  ],
} as const satisfies Item;

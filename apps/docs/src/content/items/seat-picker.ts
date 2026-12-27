import type { SeatPickerMapOwnProps, SeatPickerOwnProps, SeatPickerSeatOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const DIV = "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div";

const props: PropDocs<SeatPickerOwnProps> = {
  seats: {
    type: "readonly Seat[]",
    description:
      'The seats: { id, row, number, x, y, zone, status, price?, note? }. x and y are the middle, in seat widths from the left and from the front. status is "free", "taken", "held" or "blocked". Hand on a new list when one of them changes.',
  },
  zones: {
    type: "readonly SeatPickerZone[]",
    description:
      "The parts of the hall: { id, label, price?, color? }. Without a color they take the chart colours, one after the other. A seat's own price wins.",
  },
  value: {
    type: "readonly string[]",
    description: "The ids of the chosen seats, when you control them.",
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "Those at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string[], details: SeatPickerChange) => void",
    description:
      'Runs with every change. details has the ids that came or went, the event, and the reason: "choose", "remove", "best", or "taken" when a chosen seat isn\'t free any more.',
  },
  max: {
    type: "number",
    description:
      "How many can be chosen. With 1 a press on another seat moves the choice there, otherwise a line explains it.",
  },
  onLimit: {
    type: "(max: number) => void",
    description: "Runs on a press when max are chosen. The plan explains it by itself.",
  },
  noGaps: {
    type: "boolean",
    default: "false",
    description: "Warns when a single free seat would be left alone. It forbids nothing.",
  },
  actionsRef: {
    type: "Ref<SeatPickerActions>",
    description:
      "Has best(count, { zone, notes }), which chooses the best free seats, says so and returns their ids, or null when there aren't so many. It never chooses more than max.",
  },
  seatShape: {
    type: '"round" | "square"',
    default: '"round"',
    description: "The shape of a seat.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How far seats are apart when there is room for all: 24 or 32px.",
  },
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s. One is needed as soon as there are prices.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language prices are written in. Default: the visitor's.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. Each seat's id is one entry.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "At least one seat has to be chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the plan out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the choice of a finished booking, also when its seats are taken by now.",
  },
  labels: {
    type: "Partial<SeatPickerLabels>",
    description:
      "The words. place, seat, status, note, refused, limit, lost, lonely, best, bestNone, count and remove are functions that return a word or a sentence; name, closer, zoomIn, zoomOut, zoomFit, legend, legendChosen, legendTaken, legendHeld, list, empty and total are texts.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts in an order of yours. Default: the legend, the plan, and the list beside or below it.",
  },
};

const mapProps: PropDocs<SeatPickerMapOwnProps> = {
  stage: {
    type: "string",
    description:
      "What everybody looks at, in a word. An arc of light with it stands before the first row.",
  },
  decor: {
    type: "readonly SeatPickerDecor[]",
    description:
      "Doors, stairs and the like: { x, y, width, height, label?, round? }, in seat widths, x and y being the middle.",
  },
  renderSeat: {
    type: "(seat: Seat, state: { selected: boolean; active: boolean }) => ReactElement",
    description:
      "Draws a seat: hand both on to a SeatPickerSeat. Make it outside the component, or every press draws all seats.",
  },
  showRows: {
    type: "boolean",
    default: "true",
    description: "Writes the names of the rows beside them.",
  },
  showZoom: {
    type: "boolean",
    default: "true",
    description: "Puts a SeatPickerZoom below the plan.",
  },
};

const seatProps: PropDocs<SeatPickerSeatOwnProps> = {
  seat: { type: "Seat", description: "The seat, as renderSeat gets it." },
  selected: { type: "boolean", default: "false", description: "Whether it is chosen." },
  active: { type: "boolean", default: "false", description: "Whether Tab goes to it." },
  children: {
    type: "ReactNode",
    description:
      "SVG in place of its number, drawn round 0, 0. A seat is about 16 units wide. A chosen seat has its tick instead.",
  },
};

export default {
  kind: "component",
  id: "seat-picker",
  title: "Seat Picker",
  description:
    "Chooses seats on a plan of a hall, a bus or a plane, by hand or the best ones free.",
  category: "commerce",
  keywords: [
    "seat map",
    "seating plan",
    "seat selection",
    "tickets",
    "theatre",
    "cinema",
    "booking",
    "reserve seats",
  ],
  imports: ["SeatPicker", "seatBlock"],
  clientUsage: true,
  size: {
    limit: 9000,
    why: "A whole plan: seats in four states with their keys, zoom by press, pinch and button, zones and prices, a legend, the choice as a list, the best seats, and the words for all of it.",
  },
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'const seats = seatBlock({ rows: 6, perRow: 10, aisleAfter: 5, zone: "stalls" });\nconst zones = [{ id: "stalls", label: "Stalls", price: 28 }];\n\nexport function Seats() {\n  const [chosen, setChosen] = useState(["stalls-C-5"]);\n  return (\n    <SeatPicker\n      seats={seats}\n      zones={zones}\n      currency="EUR"\n      max={4}\n      value={chosen}\n      onValueChange={setChosen}\n    />\n  );\n}',
  examples: [
    "seat-picker-basic",
    "seat-picker-hall",
    "seat-picker-best",
    "seat-picker-bus",
    "seat-picker-round",
  ],
  exampleTitles: {
    "seat-picker-hall": "A curved hall, with notes on seats",
    "seat-picker-best": "Four together at a press",
    "seat-picker-bus": "One seat on a bus, in a form",
    "seat-picker-round": "Your own places round a ring",
  },
  notes: [
    {
      id: "parts",
      title: "Parts in your own order",
      text: "`SeatPickerLegend` tells the zones with their prices and the signs that occur, `SeatPickerList` the choice in words with a cross for each seat and the sum, and `SeatPickerZoom` has the three buttons, for when `showZoom` is off and they belong elsewhere. They have no props besides the attributes of their element.",
    },
    {
      id: "places",
      title: "Where the seats come from",
      text: '`seatBlock` makes straight or curved rows with aisles: `seatBlock({ rows: 6, perRow: 12, aisleAfter: [3, 9], curve: 1, zone: "stalls" })`. Put several into one list, each with its own `origin` and `zone`. For a round hall count `x` and `y` yourself. One seat is 1 wide, and 1 apart from the next.',
    },
    {
      id: "server",
      title: "Holding seats is up to your server",
      text: "The plan shows what your `seats` say. Ask your server again every few seconds, and hand on the new list: a chosen seat that isn't free in it is let go, and a line names it. Give the seats that you hold for this visitor as `free`, or they are let go too. How long you hold them, and more time for people who need it, is yours to show.",
    },
    {
      id: "small",
      title: "A large hall on a phone",
      text: "Where seats are less than 23 px apart, a press comes closer and chooses nothing, so that no thumb books the neighbour. The plan can be pinched, dragged and zoomed by its buttons. The plain wheel scrolls the page, and with Ctrl or Command it zooms.",
    },
    {
      id: "best",
      title: "Seats for people who don't want a plan",
      text: 'A button that calls `best(2, { zone: "stalls" })` is quicker for most people, and for some the only good way. It looks for seats side by side near the middle, a third of the way back. Places with the notes `wheelchair` and `companion` are never given unasked: `notes: ["wheelchair", "companion"]` asks for them.',
    },
    {
      id: "notes",
      title: "Notes on a seat",
      text: "`note` is any words, such as `limited view`. The seat then has a dot, and the legend, the list and its name say the note. A seat with the note `wheelchair` has that sign in place of its number.",
    },
  ],
  props: [
    {
      component: "SeatPicker",
      rows: props,
      inherits: {
        text: "aria-label, aria-labelledby and aria-describedby go to the plan, className, ref and the rest to the element around it, a",
        label: "div",
        href: DIV,
      },
    },
    {
      component: "SeatPickerMap",
      rows: mapProps,
      inherits: { text: "It also takes the attributes of a", label: "div", href: DIV },
    },
    {
      component: "SeatPickerSeat",
      rows: seatProps,
      inherits: {
        text: "It stands in renderSeat only, and takes the attributes of an SVG",
        label: "g",
        href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/g",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      seatShape: ["round", "square"],
      state: ["free", "some chosen", "at the limit", "read only"],
    },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the plan: the seat one was at, a chosen one, or the first free one.",
    },
    { keys: "Arrow keys", action: "Go to the nearest seat on that side, also over an aisle." },
    { keys: "Home, End", action: "Go to the ends of the row." },
    { keys: "Space, Enter", action: "Choose the seat, or let it go." },
    { keys: "+, -, 0", action: "Zoom in, zoom out, and show the whole plan." },
  ],
  accessibility:
    "A grid with one stop for Tab. A seat's name says all that is seen: Row F, seat 12, Stalls, €45.00, free, limited view. Taken seats can be reached, and say why they can't be chosen. States differ by shape as well as by colour: free seats are filled with a tint, taken ones small and hollow, held ones hatched, chosen ones ticked. A lost seat, the limit and what best has chosen are shown in a line and said once. The list can take every seat out without the plan. The plan isn't mirrored on a page from right to left, since it shows a room.",
  motion: "The zoom glides for 200 ms, and jumps with reduced motion. Nothing else moves.",
  variables: [
    {
      name: "--glowyx-seat-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame round the plan.",
      part: "seat-picker-frame",
    },
    {
      name: "--glowyx-seat-picker-fill",
      type: "color",
      default: "var(--primary)",
      description: "A seat that was chosen.",
      part: ["seat-picker-seat>circle", "seat-picker-seat>rect"],
    },
  ],
} as const satisfies Item;

import type {
  PickupPickerItemOwnProps,
  PickupPickerListOwnProps,
  PickupPickerMapOwnProps,
  PickupPickerOwnProps,
  PickupPickerSearchOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<PickupPickerOwnProps> = {
  places: {
    type: "readonly PickupPlace[]",
    description:
      "The places to choose from, the nearest first. Each has an id and a name, and may have address, distance in metres, hours, stock, readyAt, position, note and disabled.",
  },
  value: {
    type: "string | null",
    description: "The id of the chosen place, when you hold it. null is none.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The place that is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "Called with the id of the place somebody chooses.",
  },
  onSearch: {
    type: "(text: string, signal: AbortSignal) => unknown",
    description:
      'Finds places for a town or a postcode, and passes them in as places. An emptied field gives "". Return a promise, and the list shows that it is loading, or that it failed.',
  },
  onLocate: {
    type: "(position: PickupPosition, signal: AbortSignal) => unknown",
    description:
      'The same for the visitor\'s position. It adds the "Near me" button, and only a press on that asks the browser.',
  },
  status: {
    type: '"loading" | "ready" | "error"',
    description:
      "Where the search stands, when you hold that too. It is worked out from the promises.",
  },
  units: {
    type: '"auto" | "km" | "mi"',
    default: '"auto"',
    description:
      "What distances are written in. auto takes miles where the country of the locale uses them.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the distances, days and times. Default: the reader's.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for AM and PM, or 24. Default: the locale's.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says already which places are open.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the rows and the text.",
  },
  name: {
    type: "string",
    description: "Submits the id of the chosen place with a form under this name.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether the form needs a choice.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be chosen." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The choice can be read, not changed.",
  },
  labels: {
    type: "Partial<PickupPickerLabels>",
    description:
      "The words, for another language. openingHours and stock take those of Opening Hours and Stock Status.",
  },
  children: {
    type: "ReactNode",
    description: "The parts. Default: the search, if there is one, and the list.",
  },
};

const search: PropDocs<PickupPickerSearchOwnProps> = {
  defaultQuery: {
    type: "string",
    default: '""',
    description: "The text at the start. It isn't looked for: pass the places that belong to it.",
  },
  delay: {
    type: "number",
    default: "500",
    description:
      "How long people have to stop typing until it searches, in milliseconds. 0 waits for Enter.",
  },
  placeholder: { type: "string", description: "Shown in the empty field." },
  fieldProps: { type: "SearchFieldProps", description: "More props for the SearchField." },
  error: {
    type: "ReactNode",
    description: "What is wrong, in place of what it says itself about the position.",
  },
  children: { type: "ReactNode", description: "Filters, below the field." },
};

const list: PropDocs<PickupPickerListOwnProps> = {
  limit: {
    type: "number",
    default: "20",
    description: "How many places it shows until somebody asks for all.",
  },
  children: {
    type: "(place: PickupPlace) => ReactNode",
    description: "Draws a place, when you add something to it. Default: a PickupPickerItem.",
  },
};

const item: PropDocs<PickupPickerItemOwnProps> = {
  place: { type: "PickupPlace", description: "The place that is drawn, as it is in places." },
  children: {
    type: "ReactNode",
    description:
      "More about it, at the end of the row. A link or a button in it can be pressed by itself.",
  },
};

const map: PropDocs<PickupPickerMapOwnProps> = {
  children: {
    type: "(map: PickupPickerMapState) => ReactNode",
    description:
      "Draws your map. It is given places, value and onValueChange, for the pins and what a press on one does.",
  },
};

export default {
  kind: "component",
  id: "pickup-picker",
  title: "Pickup Picker",
  description: "Finds a shop or a parcel station near by, with its hours, distance and stock.",
  category: "commerce",
  keywords: [
    "store locator",
    "click and collect",
    "parcel locker",
    "collection point",
    "pickup point",
  ],
  imports: ["PickupPicker"],
  usage:
    '<PickupPicker\n  name="pickup"\n  places={[\n    { id: "mill", name: "Mill Lane", address: "4 Mill Lane, Cork", distance: 850, stock: "in-stock" },\n    { id: "quay", name: "Harbour", address: "17 Quay Street, Cork", distance: 1240, stock: "low" },\n  ]}\n/>',
  examples: [
    "pickup-picker-basic",
    "pickup-picker-search",
    "pickup-picker-with-a-map",
    "pickup-picker-parcel-stations",
  ],
  exampleTitles: {
    "pickup-picker-with-a-map": "With a map",
    "pickup-picker-parcel-stations": "Parcel stations in a form",
  },
  notes: [
    {
      id: "places",
      title: "Where the places come from",
      text: "The piece knows no shops and sends nothing to anybody. `onSearch` is given the text and `onLocate` a position; ask your own server or your carrier, sort by distance, and pass the answer as `places`. Give the `signal` to `fetch`, so that an old answer never overwrites a newer one.",
    },
    {
      id: "chosen",
      title: "The choice outlives a search",
      text: "Somebody who chose a place and then looks at another town still has it: it stays at the top of the list, marked as the choice so far, until they choose another. A place that isn't in `places` from the start can't be shown, so put the chosen one among them.",
    },
    {
      id: "hours",
      title: "Hours count where the place is",
      text: "`hours` holds the time zone of the place and its hours by weekday; `overrides` holds those of single dates and wins over the weekday. Hours that end after midnight, 18:00 to 02:00, belong to the day on which they begin.",
    },
    {
      id: "stock",
      title: "A place without stock",
      text: "It stays in the list, says so and can't be chosen. With `readyAt` it also says from when. If people may order it to that place, use `back-order`, which can be chosen.",
    },
    {
      id: "map",
      title: "Bring your own map",
      text: "`PickupPickerMap` gives any map library its room, the places and the choice. The pin of a place that can't be chosen in the list chooses nothing. While the list is seen on a narrow page the map is hidden and has no size, so a library that measures itself only once has to be told when that changes. Set the height with `--glowyx-pickup-picker-height`.",
    },
  ],
  props: [
    {
      component: "PickupPicker",
      rows: { ...root, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PickupPickerSearch",
      rows: { ...search, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PickupPickerList",
      rows: list,
      inherits: {
        text: "Also takes any attribute of a",
        label: "div",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/div",
      },
    },
    {
      component: "PickupPickerItem",
      rows: { ...item, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "PickupPickerMap",
      rows: map,
      inherits: {
        text: "Also takes any attribute of a",
        label: "section",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/section",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      layout: ["list", "list and map"],
      state: ["filled", "searching", "none near", "failed", "position refused"],
    },
  },
  size: {
    limit: 6300,
    why: "Five parts with a search, a position, a list with five states, rows with hours and stock, and room for a map.",
  },
  keyboard: [
    {
      keys: "Enter in the field",
      action: "Searches at once, and doesn't send the form around it.",
    },
    { keys: "Arrow keys", action: "Choose the next or the previous place that can be chosen." },
    { keys: "Enter or Space on Opening hours", action: "Shows the hours of the week." },
    { keys: "Enter or Space on Skip the map", action: "Goes past the map." },
  ],
  accessibility:
    "The places are one radio group. Each is named with its distance in whole words, whether it is open and whether what is bought is there; its address is its description. After a search the number of places is read, or that there are none, or that it failed. The position is asked for only on a press, and a refusal leads back to the field. The list says everything the map does. A choice on the map scrolls the list and leaves the focus where it is.",
  motion: "The hours fold out in 150 ms, and at once with reduced motion.",
} as const satisfies Item;

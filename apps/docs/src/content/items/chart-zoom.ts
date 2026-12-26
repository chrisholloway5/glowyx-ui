import type { ChartZoomProps, ChartZoomToolbarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const text = {
  type: "Partial<ChartZoomText>",
  description:
    "The words it writes, for another language: toolbar, zoomIn, zoomOut, reset, back, forward, hint and keys.",
} as const;

const zoomRows = {
  wheel: {
    type: '"with-ctrl" | "focused" | "off"',
    default: '"with-ctrl"',
    description:
      "When the wheel zooms: with Ctrl or Command held, which a pinch on a trackpad sends too; also without them while the chart has the focus; or never.",
  },
  drag: {
    type: '"pan" | "select"',
    default: '"pan"',
    description:
      "What dragging with a mouse does: move along, or mark the stretch to zoom to. With Shift held it does the other.",
  },
  toolbar: {
    type: '"corner" | "none"',
    default: '"corner"',
    description:
      "The buttons above the plot's upper end corner, or none, for a ChartZoomToolbar in another place.",
  },
  text,
} satisfies PropDocs<ChartZoomProps>;

const toolbarRows = {
  container: {
    type: "Element | RefObject<Element> | null",
    default: "below the plot",
    description: "The element to stand in, or a ref to it, anywhere on the page.",
  },
  text,
} satisfies PropDocs<ChartZoomToolbarOwnProps>;

export default {
  kind: "chart",
  id: "chart-zoom",
  title: "Chart Zoom",
  description: "Zoom and pan inside a chart by wheel, pinch, drag, buttons or keys.",
  category: "charts",
  keywords: ["zoomable chart", "pan", "pinch to zoom", "drag to zoom", "range selection"],
  imports: ["AreaChart", "ChartZoom"],
  usage:
    'export function Visits() {\n  const days = Array.from({ length: 90 }, (_, i) => ({\n    day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),\n    visits: 400 + ((i * 37) % 90),\n  }));\n\n  return (\n    <AreaChart\n      data={days}\n      index="day"\n      indexScale="time"\n      series={[{ key: "visits", label: "Visits" }]}\n      label="Visits by day"\n    >\n      <ChartZoom />\n    </AreaChart>\n  );\n}',
  examples: [
    "chart-zoom-basic",
    "chart-zoom-select",
    "chart-zoom-periods",
    "chart-zoom-header",
    "chart-zoom-scatter",
  ],
  props: [
    { component: "ChartZoom", rows: zoomRows },
    { component: "ChartZoomToolbar", rows: toolbarRows, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      toolbar: ["corner", "none"],
      state: ["full view", "zoomed", "at the end"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "It stands inside a chart on a Chart Frame, such as Area Chart, as a child. What shows is the chart's own `range`, `defaultRange` and `onRangeChange`, so your buttons, a brush and the zoom work together without wiring, and in a Chart Group all charts go along.",
    },
    {
      id: "scrolling",
      title: "The page keeps scrolling",
      text: "A plain wheel over the chart scrolls the page. Whoever points at the plot, turns the wheel and rests reads how to zoom instead. A sideways swipe moves the chart only while it is zoomed in: in full view it goes back a page, as everywhere else. On a touch screen one finger scrolls the page or reads the values, and two zoom.",
    },
    {
      id: "limits",
      title: "How far it goes",
      text: "The zoom stops at three rows, or on an axis of times and numbers at the shortest stretch that three of them take. Moving stops at the first and the last row. The value axis fits what shows, unless it has to begin at zero, as under areas and bars. Where rows run down, fewer rows make a lower chart: a height in `className`, such as `h-80`, keeps it still.",
    },
    {
      id: "toolbar-elsewhere",
      title: "Buttons in another place",
      text: '`ChartZoomToolbar` stays a child of the chart, and draws itself into the element you name as `container`, such as the header of a card. Leave out the ones in the corner with `toolbar="none"`. It comes with the script, so give that element a height of `min-h-6`.',
    },
  ],
  keyboard: [
    { keys: "+ or −", action: "Zooms in or out round the row one is on." },
    { keys: "0", action: "Shows everything." },
    {
      keys: "Shift with Arrow Left or Right",
      action:
        "Moves a quarter of what shows, while zoomed in. Where rows run down, up and down too.",
    },
    { keys: "Escape", action: "Gives up the stretch that is being marked." },
  ],
  accessibility:
    "Everything a gesture does, a named button does too. The chart's description tells the keys, and once the range has rested for half a second it is said once, such as Showing Dec 9 to Dec 14, 6 of 30. A button that has reached its limit keeps the focus. The faded edges only show what the buttons say.",
  motion: "The part that shows follows the hand at once. Buttons and keys don't glide either.",
  size: {
    limit: 4_300,
    why: "It answers a wheel, a trackpad, two fingers, a mouse and the keys, and has its buttons with it. A page loads it once for all charts.",
  },
  variables: [
    {
      name: "--glowyx-chart-zoom-fill",
      type: "color",
      default: "var(--primary)",
      description: "The part that is drawn to zoom in: its edge, and a tenth of it for the ground.",
      part: "chart-zoom-box",
    },
  ],
} as const satisfies Item;

import type { ConfettiOptions, ConfettiProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<Omit<ConfettiProps, keyof ConfettiOptions>> = {
  fire: {
    type: "string | number | boolean | null",
    description:
      "Fires when it changes to another value that isn't empty: the number of an order, a count, true. Never for the value that it begins with.",
  },
  onMount: {
    type: "boolean",
    default: "false",
    description:
      "Fires for the value that it begins with too, and without fire as soon as it is there: for a page that is all about the good news.",
  },
  onDone: {
    type: "() => void",
    description:
      "Called when the last piece is gone, and at once where nothing flies. Not after Confetti itself is taken away.",
  },
};

const options: PropDocs<ConfettiOptions> = {
  preset: {
    type: '"burst" | "sides" | "rain" | "fireworks"',
    default: '"burst"',
    description:
      "burst flies up from one point, sides from both lower corners, rain falls from the top, and fireworks are three bursts in the air.",
  },
  from: {
    type: "Element | RefObject | { x: number; y: number } | null",
    default: "the middle",
    description:
      "Where a burst begins: an element or a ref to one, or a place in the window as fractions of its width and height, from 0 to 1. An element that is gone counts as the middle.",
  },
  count: {
    type: "number",
    default: "90",
    range: [10, 400, 10],
    description: "How many pieces. There are never more than 400 on the page, whoever sent them.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's three glows and two of its chart colours",
    description: "Any CSS colours, also variables. They are read at the moment of the shot.",
  },
  shapes: {
    type: 'readonly ("paper" | "dot" | "streamer")[]',
    default: "all three",
    description: "What flies. fireworks have no streamers.",
  },
  spread: {
    type: "number",
    default: "70",
    range: [10, 180, 10],
    description: "How wide a burst opens, in degrees. Each of the two sides opens half as wide.",
  },
  duration: {
    type: "number",
    default: "4",
    range: [1, 5, 0.5],
    description: "How long rain falls, in seconds, from 1 to 5.",
  },
};

export default {
  kind: "effect",
  id: "confetti",
  title: "Confetti",
  description: "Paper and streamers for a moment worth celebrating, once and gone.",
  category: "interactive-effects",
  keywords: [
    "celebrate",
    "celebration",
    "party",
    "fireworks",
    "success",
    "congratulations",
    "canvas",
    "streamers",
  ],
  imports: ["Button", "Confetti"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function PlaceOrder() {\n  const [orderId, setOrderId] = useState<string>();\n  return (\n    <>\n      <Button onClick={() => setOrderId("A-1042")}>Place order</Button>\n      <p role="status">{orderId && `Order ${orderId} is placed.`}</p>\n      <Confetti fire={orderId} />\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "confetti-order-placed",
    "confetti-from-button",
    "confetti-end-of-tour",
    "confetti-own-colours",
  ],
  exampleTitles: {
    "confetti-order-placed": "For a new order",
    "confetti-from-button": "From the button",
    "confetti-end-of-tour": "At the end of a tour",
    "confetti-own-colours": "Colours of your own",
  },
  notes: [
    {
      id: "function",
      title: "From a handler",
      text: "`fireConfetti` does the same without a component, from any handler, and takes the options below. It returns a promise that is fulfilled when the last piece is gone. It works in browsers alone: on a server it does nothing.",
      code: 'await fireConfetti({ preset: "sides" });\nrouter.push("/welcome");',
    },
    {
      id: "next-page",
      title: "When the app moves on",
      text: "A shower ends in peace when the page under it changes, because its canvas belongs to no component. So you can fire and go on to the thank-you page in one handler. Where the browser loads a new page, fire there, with `onMount`.",
    },
    {
      id: "many",
      title: "Many shots",
      text: "All share one canvas, which goes with the last piece. Two shots with the same preset from the same place in one frame are one. With 400 pieces in the air, another shot sends none and is over at once. A tab that is hidden drops the rest.",
    },
  ],
  picture: { press: "Place order", after: 700 },
  props: [
    { component: "Confetti", rows: own },
    { component: "Confetti and fireConfetti", rows: options },
  ],
  variants: {
    axes: {
      preset: ["burst", "sides", "rain", "fireworks"],
      shapes: ["mixed", "paper", "dot", "streamer"],
    },
    except: [
      {
        when: { preset: ["fireworks"], shapes: ["streamer"] },
        why: "Fireworks have no streamers.",
      },
    ],
  },
  accessibility:
    'The canvas is hidden from assistive tech, and presses go through it to the page. Nobody who can\'t see it, or has asked for reduced motion, learns anything from it: say "Order placed" in words as well, in a status or a Toast. No piece turns more than twice a second, which keeps it slower than what can bring on a seizure.',
  motion:
    "It is over within four seconds, and rain within the duration, five seconds at most. It draws 400 pieces at most, on a canvas of two pixels for one at most, and lasts as long on a faster screen. When the visitor has asked their system for reduced motion nothing is drawn, and onDone and the promise come at once, so that code which waits goes on.",
} as const satisfies Item;

import type { UsePositionReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UsePositionReturn> = {
  status: {
    type: '"idle" | "asking" | "known" | "refused" | "unavailable" | "timeout"',
    description:
      "`idle` before the first question and after `stop`, `asking` while the browser is asked, `known` with a position, and the three ways an answer goes wrong.",
  },
  position: {
    type: "Position | null",
    description:
      "The last position the browser gave: `latitude`, `longitude`, `accuracy` in metres, `altitude`, `heading` and `speed` (each `null` where the device doesn't give it), and `at` as `Date.now()` gives it. `null` until there is one.",
  },
  ask: {
    type: "() => Promise<Position | null>",
    description:
      "Asks the browser now, in a press. Gives the position, or `null` when it isn't known. A second `ask` drops the first, whose promise then gives `null`.",
  },
  stop: {
    type: "() => void",
    description:
      "Ends a watch or drops the answer still to come. The status becomes `known` when there is a position, else `idle`.",
  },
};

export default {
  kind: "hook",
  id: "use-position",
  title: "usePosition",
  description: "Says where the reader is, how sure that is, and why it isn't known, after a press.",
  category: "hooks",
  keywords: [
    "geolocation",
    "current position",
    "latitude longitude",
    "find nearest store",
    "watch position",
    "GPS accuracy",
    "location permission",
  ],
  imports: ["usePosition", "Button"],
  usage:
    'export function NearestShop() {\n  const { status, position, ask } = usePosition();\n\n  return (\n    <div>\n      <Button onClick={() => void ask()}>\n        {status === "asking" ? "Looking…" : "Find the nearest shop"}\n      </Button>\n      {position && <p>Within {Math.round(position.accuracy)} metres.</p>}\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-position-basic", "use-position-watch"],
  exampleTitles: {
    "use-position-basic": "The nearest shop, after a press",
    "use-position-watch": "Following somebody who walks",
  },
  notes: [
    {
      id: "after-a-press",
      title: "It never asks by itself",
      text: "Nothing goes to the browser until `ask` is called, so the question the browser asks with never comes before the person has pressed anything. A question that comes before the component is on the page — during rendering, or on a server — gets a no and is not kept.",
    },
    {
      id: "secure",
      title: "It needs https",
      text: "A page that isn't secure is shown nothing by the browser, wherever it stands, so `ask` gives `unavailable` and `null` there. On localhost it works all the same.",
    },
    {
      id: "watch",
      title: "Watching somebody",
      text: "With `watch`, each `ask` starts a watch that goes on until `stop` or unmounting, and `onPosition` is called with every new place. A fault during a watch keeps the last position and says the status: the browser may still find one, so the watch is left to it.",
    },
    {
      id: "options",
      title: "Changing the options",
      text: "`watch`, `precise`, `maximumAge` and `timeout` are read at each `ask`. A change in the middle of a question counts at the next one, not at the one now open.",
    },
    {
      id: "by-hand",
      title: "What you have to do yourself",
      text: 'The hook says nothing aloud and shows nothing. Put the status in a `role="status"` region so that it is read out, and keep a way to type an address for those who say no or have no place to give.',
    },
  ],
  signature: "usePosition(options?: UsePositionOptions): UsePositionReturn",
  parameters: {
    "options.watch": {
      type: "boolean",
      default: "false",
      description: "Goes on telling the browser until `stop` or unmounting. Read at each `ask`.",
    },
    "options.precise": {
      type: "boolean",
      default: "false",
      description: "The browser's `enableHighAccuracy`: slower, and nearer the truth.",
    },
    "options.maximumAge": {
      type: "number",
      default: "0",
      description: "How old an answer the browser may take from memory, in milliseconds.",
    },
    "options.timeout": {
      type: "number",
      default: "10000",
      description: "How long to wait for an answer, in milliseconds.",
    },
    "options.onPosition": {
      type: "(position: Position) => void",
      description: "Called with every position the browser gives, the first included.",
    },
  },
  returns: {
    type: "UsePositionReturn",
    description: "The status, the last position, and the two things you call.",
    rows,
  },
  accessibility:
    "Say on the button what the place is used for, and always offer to type an address as well.",
} as const satisfies Item;

import type {
  ConnectionNoticeContext,
  ConnectionNoticeLabels,
  ConnectionNoticeOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ConnectionNoticeOwnProps> = {
  ping: {
    type: "string | (() => Promise<boolean>)",
    description:
      "How to find out whether your server answers: an address, or a function whose promise says so. Without it only the browser's word is left, and there is no Try now.",
  },
  interval: {
    type: "readonly number[]",
    default: "[2000, 5000, 15000, 30000]",
    description: "The waits before each new try, in milliseconds. The last one repeats.",
  },
  connection: {
    type: "UseConnectionReturn",
    description:
      "The answer of a useConnection of your own, which your requests can report to. In place of ping.",
  },
  status: {
    type: '"online" | "offline" | "unreachable" | "reconnecting" | "degraded"',
    description:
      "What you know yourself, such as from a WebSocket. It then looks for nothing by itself.",
  },
  retryAt: {
    type: "number | Date | null",
    description: "With status: when the next try is due, as a time stamp. It is counted down.",
  },
  onRetry: {
    type: "() => void",
    description:
      'With status: runs when Try now is pressed. Set status to "reconnecting" in it. Without it there is no button.',
  },
  variant: {
    type: '"pill" | "bar" | "toast"',
    default: '"pill"',
    description: "A capsule over the page, a bar across it, or a toast, which needs the Toaster.",
  },
  position: {
    type: '"top" | "bottom"',
    default: '"top"',
    description: "The edge it stands at. A toast stands where the others do.",
  },
  graceMs: {
    type: "number",
    default: "2000",
    description:
      "How long an outage lasts before it is shown, in milliseconds. A shorter one passes in silence.",
  },
  backForMs: {
    type: "number",
    default: "3000",
    description:
      "How long it says that the connection is back, in milliseconds. Only to those who saw it go.",
  },
  pendingChanges: {
    type: "number",
    default: "0",
    description: "How many changes wait to be sent. The notice then says so.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page.",
  },
  labels: {
    type: "Partial<ConnectionNoticeLabels>",
    description: "Its words, for another language: see Labels.",
  },
  children: {
    type: "(context: ConnectionNoticeContext) => ReactNode",
    description: "Draws the notice in your own way, while there is something to say.",
  },
};

const context: PropDocs<ConnectionNoticeContext> = {
  status: {
    type: '"offline" | "unreachable" | "reconnecting" | "degraded" | "back"',
    description: '"back" comes by itself after an outage that was shown.',
  },
  secondsLeft: {
    type: "number | null",
    description: "Whole seconds until the next try, or null when none is planned.",
  },
  retry: {
    type: "(() => void) | null",
    description: "Tries now. null when there is nothing to try.",
  },
};

const labels: PropDocs<ConnectionNoticeLabels> = {
  offline: {
    type: "string",
    default: '"You are offline"',
    description: "The browser says that there is no network.",
  },
  unreachable: {
    type: "string",
    default: '"Can\'t reach the server"',
    description: "There is a network, but your server doesn't answer.",
  },
  reconnecting: {
    type: "string",
    default: '"Reconnecting…"',
    description: "A try is on its way.",
  },
  degraded: {
    type: "string",
    default: '"The connection is weak"',
    description: 'For a status of your own that is "degraded".',
  },
  back: { type: "string", default: '"Back online"', description: "After the outage." },
  retryIn: {
    type: "(seconds: number) => string",
    default: '"Trying again in 12 s"',
    description: "In minutes from one minute on.",
  },
  retry: { type: "string", default: '"Try now"', description: "The button." },
  pendingChanges: {
    type: "(count: number) => string",
    default: '"3 changes will be sent later"',
    description: "With pendingChanges.",
  },
  region: {
    type: "string",
    default: '"Connection"',
    description: "The notice's name in a screen reader's list of regions.",
  },
};

export default {
  kind: "component",
  id: "connection-notice",
  title: "Connection Notice",
  description: "Says that the connection is gone, when it tries again, and that it is back.",
  category: "feedback",
  keywords: ["offline", "online", "network", "reconnecting", "no internet", "WebSocket"],
  imports: ["ConnectionNotice"],
  usage:
    'export function Layout({ children }: { children: React.ReactNode }) {\n  return (\n    <>\n      {children}\n      <ConnectionNotice ping="/api/health" />\n    </>\n  );\n}',
  examples: [
    "connection-notice-basic",
    "connection-notice-socket",
    "connection-notice-pending",
    "connection-notice-variants",
  ],
  exampleTitles: {
    "connection-notice-basic": "Play an outage",
    "connection-notice-socket": "Fed by a socket",
    "connection-notice-pending": "With changes that wait",
    "connection-notice-variants": "Pill, bar and toast",
  },
  notes: [
    {
      id: "once",
      title: "Once, in the layout",
      text: "Put one into your root layout, in no box with a transform or a filter. If there are several, only the first with something to say is drawn. Until then it draws nothing.",
    },
    {
      id: "words",
      title: "Whose fault it is",
      text: 'It says "You are offline" only when the browser says so. If only your server fails to answer, it says "Can\'t reach the server", so that nobody looks for the fault in their Wi-Fi. An outage of less than two seconds, as in a lift, isn\'t shown. What to give as `ping` is on the page of `useConnection`.',
    },
    {
      id: "requests",
      title: "With your requests",
      text: "Your requests know about an outage first. Call `useConnection` yourself, tell it through `report` how they went, and pass its answer on:",
      code: 'const connection = useConnection({ ping: "/api/health" });\n// Where you fetch: connection.report(false) when no answer came.\n\n<ConnectionNotice connection={connection} />;',
    },
    {
      id: "own-markup",
      title: "A notice of your own",
      text: "A function as the child draws it in your own way. When it shows and goes, and what screen readers hear, stay as they are.",
      code: '<ConnectionNotice ping="/api/health">\n  {({ status, secondsLeft, retry }) => (\n    <MyNotice status={status} secondsLeft={secondsLeft} onRetry={retry} />\n  )}\n</ConnectionNotice>;',
    },
  ],
  picture: { example: "connection-notice-socket", press: "Cut the socket", after: 900 },
  props: [
    {
      component: "ConnectionNotice",
      rows,
      inherits: {
        text: "Also takes ref, className and any section attribute. A bar is a",
        label: "Banner",
        href: "/docs/components/banner/",
      },
    },
    { component: "The function child", rows: context },
    { component: "ConnectionNotice labels", rows: labels },
  ],
  size: {
    limit: 3_600,
    why: "Three looks, five states with their words, the grace at both ends, and handing on the focus.",
  },
  // It draws nothing until there is an outage, and then only once in the page: an example plays them all.
  variants: null,
  accessibility:
    "Gone and back are each said once, politely. The seconds aren't read out, nor is each new try. The button keeps the focus while the text changes. When the notice goes with the focus in it, the focus moves to the main part of the page. Each state has an icon and words of its own, not only a colour.",
  motion:
    "The pill fades and slides in over 150 ms, and nothing pulses. With reduced motion it appears at once.",
} as const satisfies Item;

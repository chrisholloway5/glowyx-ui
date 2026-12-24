import type { UseConnectionOptions, UseConnectionReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseConnectionOptions> = {
  ping: {
    type: "string | (() => Promise<boolean>)",
    description:
      "How to find out whether requests get through: an address of your own server, or a function whose promise says so. Any answer from the address counts, also a 404. Without it, only the browser's word is left.",
  },
  interval: {
    type: "readonly number[]",
    default: "[2000, 5000, 15000, 30000]",
    description:
      "The waits before each new try while offline, in milliseconds. The last one repeats. Up to a fifth is added by chance, so that not all your visitors come back in the same second.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: 'false stops looking, and says "online".',
  },
};

const rows: PropDocs<UseConnectionReturn> = {
  status: {
    type: '"online" | "offline" | "checking"',
    description:
      '"checking" while a ping runs that a failed request, the browser or check() asked for. The tries that repeat while offline leave it at "offline", so that a notice doesn\'t flicker.',
  },
  since: {
    type: "number | null",
    description: "When status changed last, as a time stamp. null until it does.",
  },
  retryAt: {
    type: "number | null",
    description:
      "When the next try is due, as a time stamp, for a countdown. null when none is planned.",
  },
  check: {
    type: "() => Promise<boolean>",
    description:
      "Tries now, for a button. Resolves with whether it got through. The same function at every render.",
  },
  report: {
    type: "(ok: boolean) => void",
    description:
      "Tell it how a request went: false when no answer came, true when one did. A failure leads to a check, an answer straight to online. The same function at every render.",
  },
};

export default {
  kind: "hook",
  id: "use-connection",
  title: "useConnection",
  description: "Tells whether requests really get through, not only what the browser believes.",
  category: "hooks",
  keywords: [
    "offline",
    "online",
    "network status",
    "navigator.onLine",
    "reconnect",
    "retry",
    "ping",
  ],
  imports: ["useConnection"],
  usage:
    'export function Offline() {\n  const { status, check } = useConnection({ ping: "/api/health" });\n\n  if (status === "online") return null;\n  return (\n    <p role="status">\n      No connection. <button type="button" onClick={check}>Try again</button>\n    </p>\n  );\n}',
  clientUsage: true,
  examples: ["use-connection-basic", "use-connection-reported"],
  exampleTitles: {
    "use-connection-basic": "Three networks",
    "use-connection-reported": "Fed by your requests",
  },
  notes: [
    {
      id: "why",
      title: "Why not navigator.onLine",
      text: "The browser knows whether there is a network, not whether it leads anywhere. A virtual adapter or a hotel's sign-in page makes it say yes for ever. Only its no is sure. So an outage that it reports counts at once, and when it says that the connection is back, your server is asked first.",
    },
    {
      id: "ping",
      title: "What to ping",
      text: "A small address that is always there and needs no sign-in, such as `/api/health`. It is asked without cookies and past the browser's cache, and given eight seconds. If a service worker answers it from a cache of its own, it says nothing about the network: leave the address out there. Nothing is asked until there is a sign of trouble, while the tab is hidden, or while the browser says that there is no network.",
    },
    {
      id: "report",
      title: "From your data layer",
      text: "Requests know about an outage first. Call `report(false)` when one failed for want of an answer, which is when `fetch` rejects, and `report(true)` when one came through. A page with an error status is an answer too.",
      code: 'async function request(url: string) {\n  try {\n    const response = await fetch(url);\n    report(true);\n    return response;\n  } catch (error) {\n    // Your own code gave up. The network has nothing to do with it.\n    if ((error as Error).name !== "AbortError") report(false);\n    throw error;\n  }\n}',
    },
    {
      id: "once",
      title: "Once in the app",
      text: "Each component that calls the hook looks for itself. Call it once, near the root, and hand its answer on.",
    },
  ],
  signature: "useConnection(options?: UseConnectionOptions): UseConnectionReturn",
  parameters: {
    "options.ping": options.ping,
    "options.interval": options.interval,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "UseConnectionReturn",
    description:
      'What is known, and two functions. On a server and until the page is hydrated the status is "online".',
    rows,
  },
  accessibility:
    "Say in a status region that the connection is gone and that it is back, once each. Keep a countdown out of it, or a screen reader reads every second.",
} as const satisfies Item;

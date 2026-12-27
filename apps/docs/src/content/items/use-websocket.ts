import type { UseWebSocketOptions, UseWebSocketReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseWebSocketOptions> = {
  onMessage: {
    type: "(data: unknown, event: MessageEvent) => void",
    required: true,
    description:
      "Called with what the server sends. It isn't kept as state, or a busy feed would redraw the page all the time.",
  },
  onOpen: {
    type: "(event: Event, isReturn: boolean) => void",
    description:
      "Called when it is open. `isReturn` is true after a cut: something may have been missed, so ask the server for it. What you send here goes before what `queue` has kept.",
  },
  onClose: {
    type: "(event: CloseEvent) => void",
    description:
      "Called when the browser says that the server or the network has ended it. A missing heartbeat doesn't: then only `status` changes.",
  },
  protocols: { type: "string | string[]", description: "The subprotocols to ask for." },
  retry: {
    type: "{ attempts, delay, factor, maxDelay, jitter }",
    description:
      "The pauses between the tries, which grow. By default from half a second to 30, without an end. They begin with the shortest again when a connection has held for ten seconds.",
  },
  shouldReconnect: {
    type: "(event: CloseEvent) => boolean",
    description:
      "Whether to try again after this end. By default not after the codes 1008 and 4000 to 4999, with which a server says that it doesn't want you.",
  },
  heartbeat: {
    type: "{ message: SocketData; every: number; timeout: number }",
    description:
      "Finds a cut that nobody tells of, as after a laptop slept: sends `message` when nothing has come for `every` milliseconds, and tries anew when nothing comes back within `timeout`.",
  },
  queue: {
    type: "number",
    default: "0",
    description: "How many messages `send` keeps until it is open.",
  },
  create: {
    type: "(address: string) => WebSocket",
    default: "(address) => new WebSocket(address, protocols)",
    description:
      "Makes the socket: for a test, for one of another kind, or to set its `binaryType`.",
  },
};

const rows: PropDocs<UseWebSocketReturn> = {
  status: {
    type: '"idle" | "connecting" | "open" | "waiting" | "reconnecting" | "closed"',
    description:
      '"idle" without an address and on a server, "connecting" at the first try and "reconnecting" at each later one, "waiting" in the pause before it, and "closed" when no more is tried by itself.',
  },
  retryAt: {
    type: "number | null",
    description: "When the next try begins, as `Date.now()` counts, or null.",
  },
  send: {
    type: "(data: SocketData) => boolean",
    description:
      "Sends, or keeps it for later as `queue` allows. false when it did neither. true doesn't mean that it has arrived: let your server answer what matters.",
  },
  reconnect: {
    type: "() => void",
    description: "Tries now, also after `close` and when the server said no.",
  },
  close: {
    type: "() => void",
    description: "Ends it, until `reconnect` or another address.",
  },
};

export default {
  kind: "hook",
  id: "use-websocket",
  title: "useWebSocket",
  description: "A WebSocket that comes back after a cut and tells how it is.",
  category: "hooks",
  keywords: [
    "websocket",
    "realtime",
    "reconnect",
    "live feed",
    "chat connection",
    "socket status",
    "heartbeat",
    "backoff",
  ],
  imports: ["ConnectionNotice", "useWebSocket"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `const notices = {
  idle: "online",
  connecting: "online",
  open: "online",
  waiting: "unreachable",
  reconnecting: "reconnecting",
  closed: "unreachable",
} as const;

export function Price() {
  const [price, setPrice] = useState("");
  const { status, retryAt, reconnect } = useWebSocket("wss://example.com/price", {
    onMessage: (data) => setPrice(String(data)),
  });

  return (
    <>
      <ConnectionNotice status={notices[status]} retryAt={retryAt} onRetry={reconnect} />
      <p>{price}</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-websocket-basic", "use-websocket-token"],
  exampleTitles: {
    "use-websocket-basic": "Cut the line and see it come back",
    "use-websocket-token": "A fresh ticket for each connection",
  },
  notes: [
    {
      id: "once",
      title: "One connection for the app",
      text: "Each component that calls the hook has a connection of its own. Call it once, near the root, and hand `status`, `send` and the data on through a context or a store.",
    },
    {
      id: "address",
      title: "A fresh address for each try",
      text: "A browser can't send headers with a WebSocket, so a ticket stands in the address and soon runs out. Give a function: it is asked at each try, and one that fails counts as a try. Another function isn't another address: to end one room and begin another, give the component a `key`.",
    },
    {
      id: "try",
      title: "When it tries again",
      text: "After growing pauses, and at once when the network is back or somebody looks at the page again. A page that the browser keeps for the way back lets go of its connection and opens a new one when it is shown. A browser doesn't say why a server refused before the connection was open: let yours accept it and then close with 1008 or a code from 4000 to 4999, or it is tried for ever. An address that isn't one closes it at once, with the browser's error in the console.",
    },
    {
      id: "one-way",
      title: "If only the server speaks",
      text: "Server-sent events are simpler: they go over plain HTTP. Take a WebSocket when both sides speak often, as in a chat, a game or a page that several people edit.",
    },
  ],
  signature:
    "useWebSocket(address: SocketAddress, options: UseWebSocketOptions): UseWebSocketReturn",
  parameters: {
    address: {
      type: "string | null | (() => string | Promise<string>)",
      description:
        "What to connect to: an address, a function that gives a fresh one for each try, or null for nothing. Another address ends the old connection, and nothing more is heard of it.",
      required: true,
    },
    "options.onMessage": options.onMessage,
    "options.onOpen": options.onOpen,
    "options.onClose": options.onClose,
    "options.protocols": options.protocols,
    "options.retry": options.retry,
    "options.shouldReconnect": options.shouldReconnect,
    "options.heartbeat": options.heartbeat,
    "options.queue": options.queue,
    "options.create": options.create,
  },
  returns: {
    type: "UseWebSocketReturn",
    description: "How it is, and what you can do. The functions stay the same.",
    rows,
  },
  accessibility:
    "Say that the connection is lost once, after a few seconds, and not at each try: `ConnectionNotice` does that, as in the usage. Don't read each message aloud, only what somebody waits for.",
} as const satisfies Item;

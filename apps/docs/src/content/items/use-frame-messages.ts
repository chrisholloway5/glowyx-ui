import type { UseFrameMessagesOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFrameMessagesOptions> = {
  frame: {
    type: "RefObject<HTMLIFrameElement | null>",
    description: "The iframe to talk with. Without it, it is the page around this one.",
  },
  origin: {
    type: "string",
    required: true,
    description:
      'Whose page it has to be, such as `"https://pay.example.com"`. `"null"` for an iframe with `sandbox` but without `allow-same-origin`. `"*"` throws.',
  },
  onMessage: {
    type: "(data: Incoming, event: MessageEvent) => void",
    required: true,
    description: "Called with each message of that page.",
  },
  accepts: {
    type: "(data: unknown) => data is Incoming",
    description: "Whether a message has the form you expect. What it turns down is left out.",
  },
};

export default {
  kind: "hook",
  id: "use-frame-messages",
  title: "useFrameMessages",
  description: "Talks with the page in an iframe, and hears no other page.",
  category: "hooks",
  keywords: ["postMessage", "iframe", "embed", "widget", "cross origin", "parent window"],
  imports: ["Button", "useFrameMessages"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Checkout() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [paid, setPaid] = useState(false);
  const send = useFrameMessages<{ type: "start" }, { type: "paid" }>({
    frame,
    origin: "https://pay.example.com",
    onMessage: () => setPaid(true),
  });

  return (
    <>
      <iframe ref={frame} title="Payment" src="https://pay.example.com" />
      <Button onClick={() => send({ type: "start" })}>{paid ? "Thank you" : "Pay"}</Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-frame-messages-basic", "use-frame-messages-checkout"],
  exampleTitles: {
    "use-frame-messages-basic": "A frame as tall as its page",
    "use-frame-messages-checkout": "A payment, with messages that are looked at",
  },
  notes: [
    {
      id: "who",
      title: "Whom it hears",
      text: "Every page can send messages to yours. This hook hears only the window in your frame, and only while the page in it has the origin that you name. A frame that goes to another page is heard no more.",
    },
    {
      id: "form",
      title: "Look at what comes",
      text: "The types in the angle brackets are a promise that TypeScript can't check. Give `accepts` for pages that others make, or that change without you.",
    },
    {
      id: "loading",
      title: "While the frame loads",
      text: "A message to a page that isn't there yet would be lost. The last 50 are kept until the frame has loaded or has said something. If the page in it needs longer to listen, let it say when it is ready.",
    },
    {
      id: "awake",
      title: "What the frame says too early",
      text: "On a page that your server draws, a frame may load and speak before React is awake, and nobody hears it. Send a question from an effect, and let the page in the frame answer it.",
    },
    {
      id: "inside",
      title: "In the page inside",
      text: "Leave `frame` out, and the hook talks with the page around it. On a page that stands alone the function that sends returns `false`.",
      code: 'const send = useFrameMessages({ origin: "https://shop.example.com", onMessage });',
    },
  ],
  signature:
    "useFrameMessages<Outgoing, Incoming>(options: UseFrameMessagesOptions<Incoming>): (message: Outgoing) => boolean",
  parameters: {
    "options.frame": options.frame,
    "options.origin": options.origin,
    "options.onMessage": options.onMessage,
    "options.accepts": options.accepts,
  },
  returns: {
    type: "(message: Outgoing) => boolean",
    description:
      "Sends a message, or keeps it while the frame loads. `false` when there is nobody to send to. Always the same function.",
  },
  accessibility:
    "An iframe needs a `title` that says what is in it. Say in a status region of your own what a message has changed on the page.",
} as const satisfies Item;

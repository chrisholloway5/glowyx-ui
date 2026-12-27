import type { UsePushMessagesOptions, UsePushMessagesReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePushMessagesOptions> = {
  publicKey: {
    type: "string",
    description:
      "Your server's public VAPID key, as base64url text: what `web-push generate-vapid-keys` prints. A subscription made with another key counts as off.",
  },
  save: {
    type: "(subscription: PushSubscriptionJSON) => unknown",
    description:
      "Hands the subscription to your server. Messages are on once it is done, and stay as they were when it fails.",
  },
  remove: {
    type: "(endpoint: string) => unknown",
    description: "Tells your server which one to forget, also one that was made with an older key.",
  },
};

const returned: PropDocs<UsePushMessagesReturn> = {
  status: {
    type: '"unknown" | "unsupported" | "blocked" | "off" | "on"',
    description:
      'Whether messages come to this device. `"unknown"` on a server and until the first look, `"unsupported"` where the browser has none, `"blocked"` when somebody refused them.',
  },
  pending: { type: "boolean", description: "Whether one of the functions is at work." },
  error: {
    type: "Error | null",
    description: "What went wrong the last time. The next call clears it.",
  },
  subscribe: {
    type: "() => Promise<boolean>",
    description:
      "Asks for the permission if it has to, and turns messages on. Call it from a press. Resolves with whether they are on.",
  },
  unsubscribe: {
    type: "() => Promise<boolean>",
    description: "Turns messages off. Resolves with whether they are off.",
  },
};

export default {
  kind: "hook",
  id: "use-push-messages",
  title: "usePushMessages",
  description: "Turns push messages on and off, those that come while your site is closed.",
  category: "hooks",
  keywords: [
    "push notifications",
    "web push",
    "vapid",
    "push subscription",
    "service worker",
    "pushmanager",
    "background notifications",
  ],
  imports: ["Button", "usePushMessages"],
  usage: `export function ParcelMessages({ publicKey }: { publicKey: string }) {
  const { status, pending, error, subscribe, unsubscribe } = usePushMessages({
    publicKey,
    save: async (subscription) => {
      const answer = await fetch("/api/push", {
        method: "POST",
        body: JSON.stringify(subscription),
      });
      if (!answer.ok) throw new Error("Messages couldn't be turned on. Try again.");
    },
  });

  if (status === "blocked") return <p>Allow messages in your browser's settings.</p>;
  return (
    <>
      <Button disabled={pending} onClick={status === "on" ? unsubscribe : subscribe}>
        {status === "on" ? "Turn messages off" : "Turn messages on"}
      </Button>
      <p role="status">{error?.message}</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-push-messages-basic", "use-push-messages-settings"],
  exampleTitles: {
    "use-push-messages-basic": "Offer messages about a parcel",
    "use-push-messages-settings": "A switch among the settings",
  },
  notes: [
    {
      id: "needs",
      title: "What it needs around it",
      text: "A service worker that your app registers and that shows the message on the `push` event, and a server that sends it, such as with the `web-push` package. This is the part between them. Without a worker `subscribe` fails after three seconds, and nobody is asked for anything.",
    },
    {
      id: "refused",
      title: "Asked once",
      text: 'Somebody who refuses is never asked again, and only the settings of the browser change that. So don\'t ask when the page opens, but on a press of a button that says what will come. An iPhone has push only for a site on the home screen: elsewhere the status is `"unsupported"`.',
    },
    {
      id: "agree",
      title: "Device and server agree",
      text: "When `save` throws, the subscription it was to hand over is ended again, so nobody waits for messages that no server sends. So throw when your server's answer isn't `ok`. When `remove` fails, messages are off all the same: at its next message your server hears that the address is gone.",
    },
    {
      id: "person",
      title: "One for the browser, not for a person",
      text: "The subscription belongs to the browser, whoever is signed in. So call `unsubscribe` when somebody signs out, or messages for them come to whoever sits there next. A browser may also exchange the subscription by itself: your worker hears of that as `pushsubscriptionchange`, and hands your server the new one.",
    },
  ],
  signature: "usePushMessages(options: UsePushMessagesOptions): UsePushMessagesReturn",
  parameters: options,
  returns: {
    type: "UsePushMessagesReturn",
    description: "The functions are the same in every render.",
    rows: returned,
  },
  accessibility:
    "Say what will come and how often before the browser asks. Show the status and the error in words, in a status region that is there from the start.",
} as const satisfies Item;

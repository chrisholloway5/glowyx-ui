import type { UseNotificationOptions, UseNotificationReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseNotificationOptions> = {
  onlyAway: {
    type: "boolean",
    default: "true",
    description:
      "Shows nothing while people are in the page, where a Toast is right. With `false` it stays until they press it, or until they come back to the page.",
  },
};

const rows: PropDocs<UseNotificationReturn> = {
  notify: {
    type: "(title: string, message?: { body?, icon?, tag?, silent?, onPress? }) => Promise<boolean>",
    description:
      "Gives a message to the system. false when it wasn't taken: no permission, no way to show it, or people are in the page. The promise never rejects. A newer message with the same `tag` takes the place of the older one, also one of another tab.",
  },
  clear: {
    type: "(tag?: string) => void",
    description: "Takes back the message with this tag, or all of this component.",
  },
};

export default {
  kind: "hook",
  id: "use-notification",
  title: "useNotification",
  description: "Tells people with a message of the system when they are in another tab or program.",
  category: "hooks",
  keywords: [
    "notification",
    "system notification",
    "desktop notification",
    "notify when away",
    "background message",
    "web notification",
    "tab hidden",
  ],
  imports: ["Button", "useNotification"],
  usage: `export function ExportButton({ make }: { make: () => Promise<void> }) {
  const { notify } = useNotification();

  const start = async () => {
    await make();
    await notify("Your export is ready", { tag: "export" });
  };

  return <Button onClick={start}>Export</Button>;
}`,
  clientUsage: true,
  examples: ["use-notification-basic", "use-notification-fallback"],
  exampleTitles: {
    "use-notification-basic": "Tell that a long job is done",
    "use-notification-fallback": "A Toast when the system doesn't take it",
  },
  notes: [
    {
      id: "permission",
      title: "Ask first, and with a reason",
      text: 'The hook never asks. `usePermission("notifications")` does, in a press: browsers block pages that ask on arrival, and a no can\'t be asked again. `PermissionPrompt` says what it is for before the browser asks.',
    },
    {
      id: "taken",
      title: "What `true` means",
      text: "The system has taken the message. It may hold it back, as in a focus mode, and doesn't tell. So what it says must stand in the page as well.",
    },
    {
      id: "back",
      title: "Gone when people come back",
      text: "The messages close as soon as people are in the page again, also when the component that sent them has gone. What they came back for must therefore stand in the page.",
    },
    {
      id: "android",
      title: "On Android it needs a service worker",
      text: "Chrome lets only a service worker show messages there. The hook takes yours if there is one, and gives `false` if not. A press then arrives in the worker, not in `onPress`:",
      code: `self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((tabs) => tabs[0]?.focus() ?? clients.openWindow("/")),
  );
});`,
    },
    {
      id: "where",
      title: "Where there are none",
      text: "Browsers show them only for pages over HTTPS, and not for a page in a frame of another site. On an iPhone or iPad only an app on the home screen has them, there too with a service worker. `usePermission` says `unsupported` where the browser has none at all.",
    },
    {
      id: "closed",
      title: "Not for a page that is closed",
      text: "The hook works while your page is open, also in the background. To reach people later you need push messages from your server.",
    },
  ],
  signature: "useNotification(options?: UseNotificationOptions): UseNotificationReturn",
  parameters: { "options.onlyAway": options.onlyAway },
  returns: {
    type: "UseNotificationReturn",
    description: "Two functions, which stay the same.",
    rows,
  },
  accessibility:
    'The system reads the message out by its own rules. Many people switch these messages off: say the same in the page, in a `role="status"` region or a Toast, and let people choose what they are told of.',
} as const satisfies Item;

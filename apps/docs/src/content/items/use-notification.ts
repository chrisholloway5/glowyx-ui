import type { UseNotificationOptions, UseNotificationReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseNotificationOptions> = {
  onlyHidden: {
    type: "boolean",
    default: "true",
    description: "Shows nothing while people see the page, where a Toast is right.",
  },
};

const rows: PropDocs<UseNotificationReturn> = {
  notify: {
    type: "(title: string, message?: { body?, icon?, tag?, silent?, onPress? }) => Promise<boolean>",
    description:
      "Gives a message to the system. false when it wasn't taken: no permission, no way to show it, or people see the page. The promise never rejects. A newer message with the same `tag` takes the place of the older one, also one of another tab.",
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
    "notify when hidden",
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
      id: "closed",
      title: "Not for a page that is closed",
      text: "The hook works while your page is open, also in the background. To reach people later you need push messages from your server.",
    },
  ],
  signature: "useNotification(options?: UseNotificationOptions): UseNotificationReturn",
  parameters: { "options.onlyHidden": options.onlyHidden },
  returns: {
    type: "UseNotificationReturn",
    description: "Two functions, which stay the same.",
    rows,
  },
  accessibility:
    'The system reads the message out by its own rules. Many people switch these messages off: say the same in the page, in a `role="status"` region or a Toast, and let people choose what they are told of.',
} as const satisfies Item;

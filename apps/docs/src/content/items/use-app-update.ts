import type { UseAppUpdateOptions, UseAppUpdateReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAppUpdateOptions> = {
  every: {
    type: "number",
    default: "3600000",
    description:
      "How often it looks for a new version, in milliseconds. A page in the background waits until it is seen again. `0` for never.",
  },
  message: {
    type: "unknown",
    default: '{ type: "SKIP_WAITING" }',
    description: "What tells your worker to call `skipWaiting()`.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: 'Whether it watches. Without, the status is `"none"`.',
  },
};

const rows: PropDocs<UseAppUpdateReturn> = {
  status: {
    type: '"none" | "ready" | "applying"',
    description:
      '`"ready"` while a new version waits, or once it has taken over behind this page, `"applying"` from `apply()` until the page is loaded anew. `"none"` otherwise, and on a server.',
  },
  check: {
    type: "() => Promise<boolean>",
    description:
      "Looks now, for a button. Resolves with whether there is a new version, once it is loaded. It never rejects: without a network nothing new is found.",
  },
  apply: {
    type: "() => void",
    description:
      "Changes to the new version and loads the page anew. What isn't saved is lost. Does nothing when none waits.",
  },
};

export default {
  kind: "hook",
  id: "use-app-update",
  title: "useAppUpdate",
  description: "Tells when a new version of your app waits behind the one that is open.",
  category: "hooks",
  keywords: [
    "service worker",
    "new version",
    "update available",
    "skipWaiting",
    "reload page",
    "pwa",
    "offline",
  ],
  imports: ["Button", "useAppUpdate"],
  usage: `export function UpdateBar() {
  const { status, apply } = useAppUpdate();

  return (
    <div role="status">
      {status !== "none" && (
        <p>
          A new version is ready.
          <Button loading={status === "applying"} onClick={apply}>
            Reload
          </Button>
        </p>
      )}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-app-update-basic", "use-app-update-check"],
  exampleTitles: {
    "use-app-update-basic": "A bar with a button",
    "use-app-update-check": "Looking when somebody asks",
  },
  notes: [
    {
      id: "register",
      title: "Your worker",
      text: "The hook watches the service worker that your app has registered, and registers none. Without one, and on a page without HTTPS, nothing happens.",
    },
    {
      id: "message",
      title: "What the worker has to do",
      text: 'A new worker waits until every tab with the old one is closed. `apply()` sends it `{ type: "SKIP_WAITING" }`, and it has to answer with `self.skipWaiting()`, as the workers of most build tools do. A worker that calls `skipWaiting()` by itself never waits: the status is `"ready"` once it has taken over, and `apply()` only loads the page. When nothing has happened after five seconds the status is `"ready"` again.',
    },
    {
      id: "first",
      title: "The first visit",
      text: 'The first worker of all isn\'t an update, and the status stays `"none"`.',
    },
    {
      id: "tabs",
      title: "Other tabs",
      text: 'The change is for all tabs at once, but only the one in which `apply()` was called is loaded anew. The others go on with the old page, so that nobody loses what they are writing, and say `"ready"` until `apply()` loads them too. Files that they load meanwhile come from the new version.',
    },
  ],
  signature: "useAppUpdate(options?: UseAppUpdateOptions): UseAppUpdateReturn",
  parameters: {
    "options.every": options.every,
    "options.message": options.message,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "UseAppUpdateReturn",
    description: "What waits, and two functions that stay the same on every render.",
    rows,
  },
  accessibility:
    "Say in a status region that a new version is ready, and leave the moment to people: the page is loaded anew only when `apply()` is called. Keep the region on the page before its text comes, or it isn't read.",
} as const satisfies Item;

import type { UseIdleOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseIdleOptions> = {
  onIdle: {
    type: "(since: number) => void",
    description:
      "Called once when the time is over, with the moment of the last sign of life, as Date.now() gives it.",
  },
  onActive: { type: "() => void", description: "Called once when somebody is back." },
  tabs: {
    type: "string",
    description:
      "A name. All tabs of the site that use the same one count as one. Without it each tab counts alone.",
  },
  ignoreWhile: {
    type: "boolean",
    default: "false",
    description: "Counts as a sign of life for as long as it is true, while a video plays.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false listens to nothing and answers false.",
  },
};

export default {
  kind: "hook",
  id: "use-idle",
  title: "useIdle",
  description: "Tells when nobody has touched the page for a while, in any of its tabs.",
  category: "hooks",
  keywords: [
    "idle",
    "inactivity",
    "auto logout",
    "session timeout",
    "away",
    "presence",
    "idle timer",
  ],
  imports: ["useIdle"],
  usage: `export function Presence() {
  const away = useIdle(5 * 60_000);

  return <p>{away ? "Away" : "Here"}</p>;
}`,
  clientUsage: true,
  examples: ["use-idle-basic", "use-idle-sign-out"],
  exampleTitles: {
    "use-idle-basic": "Here or away",
    "use-idle-sign-out": "A warning before signing out, shared by all tabs",
  },
  notes: [
    {
      id: "signs",
      title: "What is a sign of life",
      text: "Moving the mouse, pressing, typing, touching and turning the wheel. A scroll that a script makes isn't one, nor a mouse that lies still. Showing the tab counts only if it isn't too late already. What happens inside a frame isn't heard.",
    },
    {
      id: "sleep",
      title: "After a night asleep",
      text: "Timers stand still while a computer sleeps. This hook goes by the clock, and asks it before it takes the first press for a sign of life. So whoever comes back in the morning is signed out, as they should be.",
    },
    {
      id: "sign-out",
      title: "Warn, then sign out",
      text: "Use it twice, with the shorter time for the warning and the longer one for the end, as the example does. A countdown from `useDeadline` shows what is left. It protects people who walk away; that a session really ends is the server's work.",
      code: `const warned = useIdle(14 * 60_000, { tabs: "account" });
useIdle(15 * 60_000, { tabs: "account", onIdle: signOut });`,
    },
    {
      id: "tabs",
      title: "Several tabs",
      text: "With `tabs`, the time of the last sign is stored in `localStorage` under `glowyx-idle:` and the name, at most once in a second. `ignoreWhile` in one tab holds the others back as well. Where storage is forbidden, each tab counts alone.",
    },
  ],
  signature: "useIdle(after: number, options?: UseIdleOptions): boolean",
  parameters: {
    after: {
      type: "number",
      description:
        "How long nobody may touch the page, in milliseconds. It may change: a longer time can make it active again.",
    },
    "options.onIdle": options.onIdle,
    "options.onActive": options.onActive,
    "options.tabs": options.tabs,
    "options.ignoreWhile": options.ignoreWhile,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "boolean",
    description: "true while nobody is there. false on a server and at first.",
  },
  accessibility:
    "Reading, and listening to a screen reader, make no events, so idle doesn't mean gone. Before anything is lost, WCAG 2.2.1 asks for a warning with at least 20 seconds and a simple way to stay.",
} as const satisfies Item;

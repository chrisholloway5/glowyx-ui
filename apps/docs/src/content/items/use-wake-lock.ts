import type { UseWakeLockReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseWakeLockReturn> = {
  active: {
    type: "boolean",
    description:
      "Whether the screen is really kept on for this component now. It turns true once the browser has said yes.",
  },
  supported: {
    type: "boolean | undefined",
    description:
      "Whether the browser can do it. undefined on a server and until the page is hydrated, false in older browsers and on a page without https.",
  },
  error: {
    type: "Error | undefined",
    description: "Why the browser refused. It is asked again when people come back to the page.",
  },
};

export default {
  kind: "hook",
  id: "use-wake-lock",
  title: "useWakeLock",
  description: "Keeps the screen from going dark while somebody cooks, presents or scans.",
  category: "hooks",
  keywords: ["wake lock", "keep screen on", "screen sleep", "no sleep", "recipe", "presentation"],
  imports: ["Label", "Switch", "useWakeLock"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function KeepOn() {\n  const [wanted, setWanted] = useState(false);\n  const { active, supported } = useWakeLock(wanted);\n\n  return (\n    <div className="flex items-center gap-3">\n      <Switch\n        id="keep-on"\n        checked={wanted}\n        onCheckedChange={setWanted}\n        disabled={supported === false}\n      />\n      <Label htmlFor="keep-on">Keep the screen on</Label>\n      <span>{active ? "It stays on" : "It may go dark"}</span>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-wake-lock-basic", "use-wake-lock-timer"],
  exampleTitles: { "use-wake-lock-timer": "For as long as something runs" },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "For a recipe, a timer, a presentation, a ticket at the entrance or a long upload on a phone. Turn it on with a switch that people see, or for the length of something they started. A screen that stays on empties the battery. A video that plays keeps the screen on by itself.",
    },
    {
      id: "coming-back",
      title: "When people leave and come back",
      text: "The browser lets go whenever the page is hidden, even for one look at a message, and doesn't take it up again. The hook asks again as soon as the page is seen. Several components may want it at once: they share one lock, and the screen may sleep when the last of them lets go.",
    },
    {
      id: "refused",
      title: "When it is refused",
      text: "A phone that saves power may say no. Then `error` is set, `active` is `false`, and the next try comes when people return to the page or when any component turns `wanted` on. Safari may also say no before anybody has pressed something on the page, so start it from a press rather than from a setting you remembered.",
    },
    {
      id: "limits",
      title: "What it needs, and what it can't do",
      text: "The page needs https, and an iframe needs `allow=\"screen-wake-lock\"`. Where the browser can't do it, nothing happens. The old trick, a hidden video that plays, empties the battery and isn't used here. A computer still sleeps when its lid is shut.",
    },
  ],
  signature: "useWakeLock(wanted: boolean): UseWakeLockReturn",
  parameters: {
    wanted: {
      type: "boolean",
      description: "Whether the screen should stay on. Only while the page is seen.",
    },
  },
  returns: {
    type: "UseWakeLockReturn",
    description: "What the browser made of it. Unmounting lets go.",
    rows,
  },
  accessibility:
    "It helps people who read slowly, and those who can't touch the screen just then: offer it wherever one follows steps. Say in words whether the screen stays on, not by a colour or an icon alone.",
} as const satisfies Item;

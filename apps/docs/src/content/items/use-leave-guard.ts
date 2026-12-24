import type { LeaveRouter, UseLeaveGuardOptions, UseLeaveGuardReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseLeaveGuardOptions> = {
  links: {
    type: "boolean",
    default: "true",
    description: "Holds clicks on links that would leave the page in this tab.",
  },
  unload: {
    type: "boolean",
    default: "true",
    description: "Lets the browser ask before the tab is closed or loaded again.",
  },
  allow: {
    type: "(to: string) => boolean",
    description:
      "Addresses at which the work is kept, such as the next step of the same form. true lets one through without a question.",
  },
  onAttempt: {
    type: "(to: string) => void",
    description: "Called once for each attempt that is held.",
  },
  router: {
    type: "LeaveRouter",
    description:
      "Your app's router. One with block is asked before each of its navigations. push takes people to a link that is gone from the page by then, such as one in a menu.",
  },
};

const router: PropDocs<LeaveRouter> = {
  push: { type: "(to: string) => void", description: "Goes to an address within the app." },
  block: {
    type: "(ask: (to: string, goOn?: () => void) => boolean) => () => void",
    description:
      "For a router that can hold a navigation back. It calls ask before each one, and doesn't go when that returns true. goOn is its own way to go on later. It returns a function that ends this.",
  },
};

const rows: PropDocs<UseLeaveGuardReturn> = {
  blocked: {
    type: "{ to: string } | null",
    description:
      "Where somebody tries to go, while that is held: ask them now. A path within this site, the whole address of another one.",
  },
  proceed: { type: "() => void", description: "Goes where they wanted to." },
  stay: { type: "() => void", description: "Forgets about it." },
};

export default {
  kind: "hook",
  id: "use-leave-guard",
  title: "useLeaveGuard",
  description: "Asks before unsaved work is lost by a link, the back button or a closed tab.",
  category: "hooks",
  keywords: [
    "unsaved changes",
    "beforeunload",
    "navigation guard",
    "block navigation",
    "dirty form",
    "confirm leave",
  ],
  imports: ["ConfirmDialog", "Textarea", "useLeaveGuard"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Note() {\n  const [text, setText] = useState("");\n  const { blocked, proceed, stay } = useLeaveGuard(text !== "");\n\n  return (\n    <>\n      <Textarea\n        aria-label="Note"\n        value={text}\n        onChange={(event) => setText(event.target.value)}\n      />\n      <ConfirmDialog\n        open={blocked !== null}\n        onOpenChange={(open) => !open && stay()}\n        title="Leave without saving?"\n        action="Leave"\n        cancel="Keep editing"\n        onConfirm={proceed}\n      />\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-leave-guard-basic", "use-leave-guard-save-first", "use-leave-guard-router"],
  exampleTitles: {
    "use-leave-guard-save-first": "Save and leave",
    "use-leave-guard-router": "With a router that can block",
  },
  notes: [
    {
      id: "what-it-catches",
      title: "What it can hold back, and what it can't",
      text: "It holds every click on a link that would leave the page in this tab, whoever draws the link. `router.push()` from your code and the back button are held only by a router with `block`. When the tab is closed or loaded again, browsers show a question of their own, whose words nobody can change, and only after people have done something on the page. A phone may end a tab without any question, so keep long texts with `useDraft` as well.",
    },
    {
      id: "saved",
      title: "After saving",
      text: "Once `when` is false nothing is held any more, and what was held goes on by itself. So you can save and navigate in the same handler. Turn it false after the server has answered, not before. A plain form that the browser sends by itself also leaves the page: make `when` false as it is submitted.",
      code: 'async function submit() {\n  await send(values);\n  setSaved(values); // when is now false\n  router.push("/orders");\n}',
    },
    {
      id: "nextjs",
      title: "Next.js",
      text: "The app router can't hold a navigation back, so links are what is caught, with the browser's question for the rest. Pass `useRouter()`: it takes people to links that are gone by the time they answer. For the back button there is no safe way, and we don't patch the browser's history to make one.",
      code: 'import { useRouter } from "next/navigation";\n\nconst guard = useLeaveGuard(dirty, { router: useRouter() });',
    },
    {
      id: "react-router",
      title: "React Router",
      text: "Its `useBlocker` works with a data router, such as `createBrowserRouter`. This turns it into a `LeaveRouter`, with the back button and every option of `navigate`.",
      code: 'import { createPath, useBlocker, useNavigate } from "react-router";\n\nfunction useLeaveRouter(): LeaveRouter {\n  const navigate = useNavigate();\n  const ask = useRef<((to: string, goOn: () => void) => boolean) | null>(null);\n  const blocker = useBlocker(({ nextLocation: to, historyAction }) => {\n    const goOn = () =>\n      historyAction === "POP"\n        ? latest.current.proceed?.()\n        : navigate(to, { state: to.state, replace: historyAction === "REPLACE" });\n    return ask.current?.(createPath(to), goOn) ?? false;\n  });\n  const latest = useRef(blocker);\n  useEffect(() => {\n    latest.current = blocker;\n  });\n  return useMemo(\n    () => ({\n      push: (to) => navigate(to),\n      block(next) {\n        ask.current = next;\n        return () => {\n          ask.current = null;\n        };\n      },\n    }),\n    [navigate],\n  );\n}\n\nconst guard = useLeaveGuard(dirty, { router: useLeaveRouter() });',
    },
    {
      id: "tanstack-router",
      title: "TanStack Router",
      text: "Its history can block by itself. Leave the browser's question to the hook.",
      code: 'import { useRouter } from "@tanstack/react-router";\n\nfunction useLeaveRouter(): LeaveRouter {\n  const { history } = useRouter();\n  return useMemo(\n    () => ({\n      push: (to) => history.push(to),\n      block: (ask) =>\n        history.block({\n          enableBeforeUnload: false,\n          blockerFn: async ({ nextLocation }) => ask(nextLocation.href),\n        }),\n    }),\n    [history],\n  );\n}\n\nconst guard = useLeaveGuard(dirty, { router: useLeaveRouter() });',
    },
  ],
  signature: "useLeaveGuard(when: boolean, options?: UseLeaveGuardOptions): UseLeaveGuardReturn",
  parameters: {
    when: {
      type: "boolean",
      description:
        "Whether there is work that would be lost. Compare the form with what was saved, rather than noting that something was typed: whoever takes a change back needn't be asked.",
    },
    "options.links": options.links,
    "options.unload": options.unload,
    "options.allow": options.allow,
    "options.onAttempt": options.onAttempt,
    "options.router": options.router,
    "router.push": router.push,
    "router.block": router.block,
  },
  returns: {
    type: "UseLeaveGuardReturn",
    description: "What is held, and the two answers to it.",
    rows,
  },
  accessibility:
    'Ask in an alert dialog, such as ConfirmDialog, and let its buttons say what they do: "Leave" and "Keep editing" rather than "Yes" and "No". A held link gets the focus, so when people stay, the dialog gives it back to the link they pressed. Clicks with Ctrl, Cmd or Shift, links to another tab, downloads and places on the same page are never held.',
} as const satisfies Item;

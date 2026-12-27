import type { UseSendOnLeaveOptions, UseSendOnLeaveReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSendOnLeaveOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description: "false sends nothing.",
  },
  headers: {
    type: "Record<string, string>",
    description: "Headers of the request.",
  },
  onSent: {
    type: "(ok: boolean) => void",
    description:
      "How it went, if the page is still there to hear it. false also for a body that is too large.",
  },
};

const rows: PropDocs<UseSendOnLeaveReturn> = {
  sendNow: {
    type: "() => boolean",
    description:
      "Sends now what would be sent on leaving, such as before your own navigation. false when nothing went: there was nothing new, it was too large, or it is switched off.",
  },
};

export default {
  kind: "hook",
  id: "use-send-on-leave",
  title: "useSendOnLeave",
  description: "Sends the last words when somebody closes the page or changes the app.",
  category: "hooks",
  keywords: [
    "sendBeacon",
    "keepalive",
    "before unload",
    "save on exit",
    "analytics flush",
    "page hide",
  ],
  imports: ["useSendOnLeave"],
  usageImports: [{ names: ["useEffect", "useRef"], from: "react" }],
  usage:
    'export function Reading({ id }: { id: string }) {\n  const started = useRef(0);\n  useEffect(() => {\n    started.current = Date.now();\n  }, []);\n  useSendOnLeave("/api/read", () => ({ id, seconds: (Date.now() - started.current) / 1000 }));\n\n  return <article>…</article>;\n}',
  clientUsage: true,
  examples: ["use-send-on-leave-basic"],
  notes: [
    {
      id: "when",
      title: "When it sends",
      text: "When the page becomes hidden, and when it is left. A phone often gives no more than the first. A page that comes back and is left again with the same body sends nothing.",
    },
    {
      id: "promise",
      title: "No promise of arrival",
      text: "Save what matters while people work, and take this for the rest. It asks nothing: useLeaveGuard does.",
    },
    {
      id: "size",
      title: "Small things only",
      text: "A browser carries 64 KB at most for all such requests together. A larger body is not sent: onSent gets false, and the console says why.",
    },
    {
      id: "beacon",
      title: "Older browsers",
      text: "Where fetch can't outlive the page, navigator.sendBeacon sends it, without your headers but Content-Type.",
    },
  ],
  signature:
    "useSendOnLeave(url: string, getBody: () => BodyInit | object | null, options?: UseSendOnLeaveOptions): UseSendOnLeaveReturn",
  parameters: {
    url: { type: "string", description: "Where it is posted." },
    getBody: {
      type: "() => BodyInit | object | null",
      description: "Asked at the moment of leaving. An object goes as JSON; null sends nothing.",
    },
    "options.enabled": options.enabled,
    "options.headers": options.headers,
    "options.onSent": options.onSent,
  },
  returns: {
    type: "UseSendOnLeaveReturn",
    description: "A way to send by hand.",
    rows,
  },
  accessibility: "It draws and says nothing.",
} as const satisfies Item;

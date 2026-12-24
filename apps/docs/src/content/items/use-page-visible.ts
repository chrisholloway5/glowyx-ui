import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-page-visible",
  title: "usePageVisible",
  description: "Whether the browser tab is visible.",
  category: "hooks",
  keywords: ["page visibility", "hidden tab", "background tab", "pause", "visibilitychange"],
  imports: ["usePageVisible"],
  usageImports: [{ from: "react", names: ["useEffect"] }],
  usage:
    "export function Inbox({ refresh }: { refresh: () => void }) {\n  const visible = usePageVisible();\n\n  useEffect(() => {\n    if (!visible) return;\n    const timer = setInterval(refresh, 30_000);\n    return () => clearInterval(timer);\n  }, [visible, refresh]);\n\n  return <p>New messages appear here.</p>;\n}",
  clientUsage: true,
  examples: ["use-page-visible-timer"],
  signature: "usePageVisible(): boolean",
  parameters: {},
  returns: {
    type: "boolean",
    description:
      "false while the tab is hidden: another tab is in front of it, or its window is minimised. Always true on the server, and until the page hydrates.",
  },
} as const satisfies Item;

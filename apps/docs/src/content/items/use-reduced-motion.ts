import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-reduced-motion",
  title: "useReducedMotion",
  description: "Whether the user has asked their system for reduced motion.",
  category: "hooks",
  keywords: ["prefers-reduced-motion", "accessibility", "animation", "motion setting"],
  imports: ["useReducedMotion"],
  usage:
    'export function BackToTop() {\n  const reduced = useReducedMotion();\n\n  return (\n    <button\n      type="button"\n      onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" })}\n    >\n      Back to top\n    </button>\n  );\n}',
  clientUsage: true,
  examples: ["use-reduced-motion-scroll"],
  notes: [
    {
      id: "css",
      title: "In CSS",
      text: "A style needs no hook. Tailwind's `motion-safe:` and `motion-reduce:` do the same without a script, and from the first paint. Use the hook for motion that a script starts.",
    },
  ],
  signature: "useReducedMotion(): boolean",
  parameters: {},
  returns: {
    type: "boolean",
    description:
      "true while the user's system asks for reduced motion, and it follows a change of that setting. Always false on the server, and until the page hydrates.",
  },
} as const satisfies Item;

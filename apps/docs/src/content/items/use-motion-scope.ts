import type { MotionScopeValue } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<MotionScopeValue> = {
  paused: {
    type: "boolean",
    description: "Whether everything inside the scope has been asked to stand still.",
  },
  setPaused: {
    type: "(next: boolean) => void",
    description: "Asks everything inside to stand still, or to go on.",
  },
};

export default {
  kind: "hook",
  id: "use-motion-scope",
  title: "useMotionScope",
  description: "Whether the page, or a part of it, has been asked to stand still.",
  category: "hooks",
  keywords: [
    "pause animations",
    "stop motion",
    "pause button",
    "autoplay",
    "context",
    "WCAG 2.2.2",
  ],
  imports: ["useMotionScope"],
  usage:
    'export function OnAir() {\n  const paused = useMotionScope()?.paused === true;\n\n  return (\n    <span\n      className="animate-pulse motion-reduce:animate-none"\n      style={{ animationPlayState: paused ? "paused" : "running" }}\n    >\n      On air\n    </span>\n  );\n}',
  clientUsage: true,
  examples: ["use-motion-scope-basic", "use-motion-scope-own-loop"],
  exampleTitles: {
    "use-motion-scope-basic": "One button for all that moves",
    "use-motion-scope-own-loop": "A canvas of your own",
  },
  notes: [
    {
      id: "scope",
      title: "Provide the scope",
      text: "`MotionScopeContext` carries the answer. Put its provider around the page, or around the part that one button stops. Keep the value the same between renders with `useMemo`.",
      code: "export function PageMotion({ children }: { children: ReactNode }) {\n  const [paused, setPaused] = useState(false);\n  const scope = useMemo(() => ({ paused, setPaused }), [paused]);\n  return <MotionScopeContext.Provider value={scope}>{children}</MotionScopeContext.Provider>;\n}",
    },
    {
      id: "own-paused",
      title: "Beside a prop of your own",
      text: "Let `paused` on your component add to the scope, never lift it: somebody who stopped the page meant this too.",
      code: "const scope = useMotionScope();\nconst still = paused || scope?.paused === true;",
    },
    {
      id: "nested",
      title: "A scope inside a scope",
      text: "The nearest provider answers. When you provide a scope that may stand inside another, read the outer one and pass on `paused` when either of the two is.",
      code: "const outer = useMotionScope();\nconst paused = own || outer?.paused === true;",
    },
    {
      id: "none",
      title: "Without a scope",
      text: "It returns `null`, and nothing has been asked to stop. Your component works the same on a page that has no such button.",
    },
  ],
  signature: "useMotionScope(): MotionScopeValue | null",
  parameters: {},
  returns: {
    type: "MotionScopeValue | null",
    description: "The nearest scope, or null where there is none.",
    rows,
  },
  accessibility:
    "What moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2). One button for the whole page is easier to find than one on each part. Put it before what moves, and let its words say what it does next: Pause motion, Resume motion. Reduced motion is a separate wish: ask `useReducedMotion` as well.",
} as const satisfies Item;

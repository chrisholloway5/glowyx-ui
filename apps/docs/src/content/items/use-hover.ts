import type { UseHoverOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseHoverOptions> = {
  openDelay: {
    type: "number",
    default: "0",
    description: "How long the pointer has to rest before the answer is true, in milliseconds.",
  },
  closeDelay: {
    type: "number",
    default: "0",
    description: "How long after it has left the answer stays true, in milliseconds.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false listens to nothing and answers false.",
  },
  onChange: {
    type: "(hovered: boolean) => void",
    description:
      "Called at each change. Each true is followed by a false, also when the component goes.",
  },
};

export default {
  kind: "hook",
  id: "use-hover",
  title: "useHover",
  description: "Tells whether a pointer rests on an element, with a short wait if you like.",
  category: "hooks",
  keywords: ["hover", "mouse over", "pointer over", "hover intent", "hover delay", "preview"],
  imports: ["useHover"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Name({ name, role }: { name: string; role: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const hovered = useHover(ref, { openDelay: 200 });
  const [focused, setFocused] = useState(false);

  return (
    <button ref={ref} type="button" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
      {name}
      {(hovered || focused) && <span> · {role}</span>}
    </button>
  );
}`,
  clientUsage: true,
  examples: ["use-hover-basic", "use-hover-intent"],
  exampleTitles: {
    "use-hover-basic": "Show more on hover and on focus",
    "use-hover-intent": "Wait, so that a passing pointer does nothing",
  },
  notes: [
    {
      id: "not-for",
      title: "For looks and for text that appears",
      text: "For looks, `hover:` does it without script. For a label or a hint that appears, there is `Tooltip`. Take the hook when your code has to know, such as to load something or to start a video.",
    },
    {
      id: "focus",
      title: "Focus too",
      text: "Whatever hover shows, focus has to show as well, and it has to stay while the pointer is over it (WCAG 1.4.13). The first example shows it on focus, the second one on a press, which also serves fingers.",
    },
    {
      id: "touch",
      title: "Fingers and pens",
      text: "A finger doesn't count, as it has no way to rest on a thing without pressing it. A pen that hovers does.",
    },
    {
      id: "goes",
      title: "When the element goes",
      text: "No event comes when an element vanishes from under the pointer. The hook notices it, and also when another element takes its place or `enabled` turns false. A disabled button counts as well.",
    },
  ],
  signature: "useHover(ref: RefObject<Element | null>, options?: UseHoverOptions): boolean",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The element. Its children count too." },
    "options.openDelay": options.openDelay,
    "options.closeDelay": options.closeDelay,
    "options.enabled": options.enabled,
    "options.onChange": options.onChange,
  },
  returns: { type: "boolean", description: "true while the pointer rests. false on a server." },
  accessibility:
    "Hover is for people who have a pointer and can hold it still. Give the same by focus, or by a press, and keep nothing that matters behind hover alone.",
} as const satisfies Item;

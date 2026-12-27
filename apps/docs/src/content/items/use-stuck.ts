import type { UseStuckOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseStuckOptions> = {
  edge: {
    type: '"top" | "bottom" | "start" | "end"',
    default: '"top"',
    description:
      'The edge that the element sticks to. `"start"` and `"end"` follow the direction of writing.',
  },
};

export default {
  kind: "hook",
  id: "use-stuck",
  title: "useStuck",
  description: "Tells when a sticky header or column is stuck, such as to give it a shadow.",
  category: "hooks",
  keywords: [
    "sticky header shadow",
    "position sticky",
    "is sticky",
    "detect stuck",
    "sticky column",
    "scroll shadow",
  ],
  imports: ["useStuck"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Header() {
  const header = useRef<HTMLElement>(null);
  const stuck = useStuck(header);

  return (
    <header ref={header} className={\`sticky top-0 bg-background \${stuck ? "shadow-md" : ""}\`}>
      Plants to water
    </header>
  );
}`,
  clientUsage: true,
  examples: ["use-stuck-basic", "use-stuck-column"],
  exampleTitles: {
    "use-stuck-basic": "Headings that get a shadow",
    "use-stuck-column": "The first column of a wide table",
  },
  notes: [
    {
      id: "css",
      title: "Your CSS does the sticking",
      text: "Give the element `position: sticky` and a distance, such as `top: 0`. The hook asks where it stands and where it would stand without sticking, so it needs no extra element, no number of yours, and holds at any distance, in any box and in both directions of writing.",
    },
    {
      id: "never",
      title: "When it never gets stuck",
      text: "Then CSS doesn't stick it either. Look for an `overflow` other than `visible` on a box around it, as it sticks inside that box, and for a parent that is no larger than the element itself.",
    },
    {
      id: "several",
      title: "Pushed out by the next one",
      text: "Where headings follow each other, the end of a section pushes its heading out. That one still counts as stuck until it is out of view.",
    },
    {
      id: "grows",
      title: "Content that comes later",
      text: "When something above it grows, such as a picture that has loaded, the hook finds its place again at the next scroll. Most browsers scroll by themselves then, to hold what is seen. In one that doesn't, such as an older Safari, the answer may be the old one until somebody scrolls.",
    },
  ],
  signature: "useStuck(ref: RefObject<HTMLElement | null>, options?: UseStuckOptions): boolean",
  parameters: {
    ref: { type: "RefObject<HTMLElement | null>", description: "The sticky element." },
    ...options,
  },
  returns: {
    type: "boolean",
    description:
      "Whether it is stuck just now. `false` on a server and until the element is measured. The component renders only when it changes.",
  },
  accessibility:
    "It is for looks alone: a shadow, a line, a smaller logo. Nothing that people need may hang on it.",
} as const satisfies Item;

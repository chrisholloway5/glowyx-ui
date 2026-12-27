import type { UseScrollSyncOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseScrollSyncOptions> = {
  axis: {
    type: '"x" | "y" | "both"',
    default: '"y"',
    description: "Which way the boxes follow each other.",
  },
  by: {
    type: '"share" | "distance"',
    default: '"share"',
    description:
      '`"share"`: each is as far through as the one that is scrolled, for contents of different length. `"distance"`: each is as many pixels from its start, for rows of the same height.',
  },
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "`false` lets go of them. Once it is `true` again, the others go to where the last one was scrolled.",
  },
};

export default {
  kind: "hook",
  id: "use-scroll-sync",
  title: "useScrollSync",
  description: "Keeps boxes that scroll in step, such as a text and its preview.",
  category: "hooks",
  keywords: [
    "sync scroll",
    "scroll together",
    "linked scrolling",
    "side by side",
    "markdown preview",
    "compare versions",
    "diff scroll",
  ],
  imports: ["useScrollSync"],
  usageImports: [{ from: "react", names: ["type ReactNode", "useRef"] }],
  usage: `export function Compare({ before, after }: { before: ReactNode; after: ReactNode }) {
  const left = useRef<HTMLElement>(null);
  const right = useRef<HTMLElement>(null);
  useScrollSync([left, right]);

  return (
    <div className="flex gap-4">
      <section ref={left} aria-label="Before" tabIndex={0} className="h-64 flex-1 overflow-y-auto">
        {before}
      </section>
      <section ref={right} aria-label="After" tabIndex={0} className="h-64 flex-1 overflow-y-auto">
        {after}
      </section>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-scroll-sync-basic", "use-scroll-sync-distance"],
  exampleTitles: {
    "use-scroll-sync-basic": "A text and its preview",
    "use-scroll-sync-distance": "Two lists, row beside row",
  },
  notes: [
    {
      id: "who",
      title: "Who leads",
      text: "Whichever box somebody scrolls, with a wheel, a finger, the keys or its scrollbar. The others are there in the same frame, also when their CSS makes them glide. A box that shows all it has neither leads nor follows, and one whose content gets longer or shorter doesn't take the lead by that.",
    },
    {
      id: "boxes",
      title: "Which boxes",
      text: "As many as you like, also a textarea. The array may be a new one in each render, and a box may come later. It is for boxes on the page and not for the page itself.",
    },
    {
      id: "share",
      title: "In step by share",
      text: "The starts and the ends meet, and what is between them only about. Where a heading has to stand beside its heading, give both sides rows of the same height and choose `distance`.",
    },
  ],
  signature:
    "useScrollSync(refs: ReadonlyArray<RefObject<Element | null>>, options?: UseScrollSyncOptions): void",
  parameters: {
    refs: {
      type: "ReadonlyArray<RefObject<Element | null>>",
      description: "The boxes that scroll.",
    },
    ...options,
  },
  returns: { type: "void", description: "Nothing: it scrolls the boxes." },
  accessibility:
    "Give each box a name and `tabIndex={0}`, so that the arrow keys can scroll it. People who compare two different places want them apart: offer a switch for `enabled`.",
} as const satisfies Item;

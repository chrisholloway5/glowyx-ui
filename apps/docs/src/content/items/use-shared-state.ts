import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-shared-state",
  title: "useSharedState",
  description: "State that several parts of an app share, without a provider or a package.",
  category: "hooks",
  keywords: [
    "shared state",
    "global state",
    "cart",
    "cross-component state",
    "store without context",
    "zustand alternative",
    "state outside React",
  ],
  imports: ["createSharedState", "useSharedState"],
  usage: `import { createSharedState, useSharedState } from "glowyx-ui";

// Outside of components, so a socket's handler may write to the same one.
const cart = createSharedState<{ items: string[] }>({ items: [] });

export function Basket() {
  const [items, setCart] = useSharedState(cart, (now) => now.items);
  return (
    <button type="button" onClick={() => setCart((now) => ({ ...now, items: [...now.items, "cup"] }))}>
      Add a cup ({items.length})
    </button>
  );
}`,
  clientUsage: true,
  examples: ["use-shared-state-basic", "use-shared-state-select"],
  exampleTitles: {
    "use-shared-state-basic": "A counter in one part of the page and its number in another",
    "use-shared-state-select": "A list where each row chooses only its own part",
  },
  notes: [
    {
      id: "creating",
      title: "Make the store outside of components",
      text: "`createSharedState` is called once, at the top of a module, and the same store is then used everywhere. It needs no provider, so a component, a router and a socket's handler can all reach it. `get`, `set`, `reset` and `subscribe` work without `this`, so they may be passed on as they are.",
      code: 'const cart = createSharedState<Cart>({ items: [] });\n\nsocket.on("stock", (stock) => cart.set((now) => ({ ...now, stock })));\n\ncart.reset();',
    },
    {
      id: "select",
      title: "Choose the part to read",
      text: "The second argument chooses the part a component reads, and the component renders again only when that part changes. The third argument says when two of those parts count as the same, which keeps a component from rendering again for a part that didn't change: it is there for a select that makes a new object or list at each call. Without it, `Object.is` is used.",
      code: "const [items, setCart] = useSharedState(cart, (now) => now.items);\nconst [rows, setCart] = useSharedState(cart, (now) => now.items.map(toRow), (a, b) => a.length === b.length);",
    },
    {
      id: "server",
      title: "On a server",
      text: "While React takes the page over, every component gets the value the store was created with, so the pages of two people never mix. A `set` on a server does nothing and warns in development. The store is made once per server process, so give each request its own if the value belongs to one person.",
    },
    {
      id: "announce",
      title: "Nothing is announced",
      text: "The hook has no accessibility of its own. When a change elsewhere on the page matters to the reader, say it with `useAnnounce`.",
    },
  ],
  signature:
    "useSharedState<T, Part = T>(state: SharedState<T>, select?: (now: T) => Part, same?: (a: Part, b: Part) => boolean): [value: Part, set: (next: T | ((now: T) => T)) => void]",
  parameters: {
    state: {
      type: "SharedState<T>",
      required: true,
      description:
        "A store made with `createSharedState`. The same store is read and written everywhere.",
    },
    select: {
      type: "(now: T) => Part",
      description:
        "The part of the store to read. Without it the whole value is read. The last answer is kept while the store's value is the same.",
    },
    same: {
      type: "(a: Part, b: Part) => boolean",
      default: "Object.is",
      description:
        "When two chosen parts count as unchanged, so that a select making a new object at each call doesn't render for ever.",
    },
  },
  returns: {
    type: "[value, set]",
    description: "The chosen part, and the set function of the store.",
    rows: {
      value: {
        type: "Part",
        description:
          "What the store holds now, or the part `select` chooses. On a server and until React has taken the page over, the value the store was created with.",
      },
      set: {
        type: "(next: T | ((now: T) => T)) => void",
        description:
          "Writes a new value, or one made from the value now, and tells every `useSharedState`. An equal value tells nobody. It is always the same function, and works outside of React.",
      },
    },
  },
  accessibility:
    "None of its own. If a change elsewhere on the page matters to the reader, say it with useAnnounce.",
} as const satisfies Item;

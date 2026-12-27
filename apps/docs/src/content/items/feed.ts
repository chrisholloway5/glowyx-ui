import type { FeedItemOwnProps, FeedNewOwnProps, FeedOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const feedProps: PropDocs<FeedOwnProps<unknown>> = {
  items: {
    type: "Item[]",
    description:
      "Required. What it shows, the newest or best first. Of two with the same key only the first is drawn.",
  },
  getKey: {
    type: "(item: Item) => string | number",
    description: "Required. What tells an item from the others for good, such as its id.",
  },
  children: {
    type: "(item: Item, index: number) => ReactNode",
    description: "Required. Draws an item, with a FeedItem around it.",
  },
  label: {
    type: "string",
    description: "What is in it, for screen readers. Give this or labelledBy.",
  },
  labelledBy: { type: "string", description: "The id of a heading that names it." },
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether there are more items below.",
  },
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Fetches the next items and puts them behind yours. The promise settles when that is done, and a rejection shows the error with a button to try again.",
  },
  auto: {
    type: "boolean | number",
    default: "3",
    description:
      "How often it loads by itself as people come near the end: always, never, or so many times. After that a button waits for a press.",
  },
  hasNewer: {
    type: "boolean",
    default: "false",
    description: "Whether there are newer items above, in a feed that begins in the middle.",
  },
  onLoadNewer: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Fetches the newer items and puts them before yours, by a button above the feed. What people read stays where it is.",
  },
  total: {
    type: "number",
    description: "How many items there are in all, if you know it. Screen readers say it.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The first items are on their way, or a page that something else fetches.",
  },
  error: {
    type: "unknown",
    description:
      "An error that is kept elsewhere, as by a data library whose promise doesn't reject.",
  },
  newCount: {
    type: "number",
    default: "0",
    description: "How many new items wait to be shown. They are offered on a pill.",
  },
  onShowNew: {
    type: "() => unknown",
    description:
      "The pill was pressed: put the new items before yours. It may return a promise. Without this there is no pill.",
  },
  fresh: {
    type: '"offer" | "show"',
    default: '"offer"',
    description:
      "show calls onShowNew by itself while people are at the beginning of the feed and have the focus elsewhere.",
  },
  initialKey: {
    type: "string | number",
    description: "The item to begin at, such as the one that people come back from.",
  },
  separation: {
    type: '"gap" | "lines"',
    default: '"gap"',
    description:
      "Room between the items, or a thin line in the middle of more room. Side by side they always have room.",
  },
  columns: {
    type: "1 | 2 | 3",
    default: "1",
    description: "How many stand side by side at most. Each has at least 14rem.",
  },
  skeleton: {
    type: "ReactNode",
    description:
      "What stands in for one item while some are on their way. It is drawn three times. null for nothing.",
  },
  empty: {
    type: "ReactNode",
    description: "What a feed without items shows instead of the word in labels.",
  },
  resetKey: {
    type: "string | number",
    description:
      "A new value, such as the filter, starts over: the request under way is aborted and forgotten.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls. By default the nearest one around it, or the page.",
  },
  href: {
    type: "string",
    description:
      "The next page's address. Until the page's script runs, the button is a link to it.",
  },
  labels: {
    type: "Partial<FeedLabels>",
    description:
      "The words it writes itself, for another language: new and empty, and those of Load More: load, loading, retry, error, end, count and added.",
  },
};

const itemProps: PropDocs<FeedItemOwnProps> = {
  labelledBy: {
    type: "string",
    description: "The id of what names the item, such as its heading.",
  },
  describedBy: {
    type: "string",
    description: "The id of what a screen reader says after the name, such as the first words.",
  },
};

const newProps: PropDocs<FeedNewOwnProps> = {
  count: {
    type: "number",
    description: "Required. How many are new. With 0 there is no pill.",
  },
  label: {
    type: "(count: number) => string",
    default: '"4 new"',
    description: "Its words.",
  },
  direction: {
    type: '"up" | "down"',
    default: '"up"',
    description: "Where the new ones are, which turns the arrow.",
  },
};

export default {
  kind: "component",
  id: "feed",
  title: "Feed",
  description: "A stream of posts or news that grows as people read, with a notice of new ones.",
  category: "data-display",
  keywords: ["infinite scroll", "timeline", "posts", "news", "stream", "new items pill"],
  imports: ["Feed", "FeedItem"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    "interface Post {\n  id: string;\n  title: string;\n}\n\nexport function News({ first, total }: { first: Post[]; total: number }) {\n  const [posts, setPosts] = useState(first);\n  return (\n    <Feed\n      label=\"News\"\n      items={posts}\n      getKey={(post) => post.id}\n      hasMore={posts.length < total}\n      onLoadMore={async ({ signal }) => {\n        const answer = await fetch('/api/posts?from=' + posts.length, { signal });\n        if (!answer.ok) throw new Error(answer.statusText);\n        const next: Post[] = await answer.json();\n        setPosts((posts) => [...posts, ...next]);\n      }}\n    >\n      {(post) => (\n        <FeedItem labelledBy={post.id}>\n          <h2 id={post.id}>{post.title}</h2>\n        </FeedItem>\n      )}\n    </Feed>\n  );\n}",
  clientUsage: true,
  examples: ["feed-news", "feed-new-ones", "feed-go-back"],
  exampleTitles: {
    "feed-news": "News from a server",
    "feed-new-ones": "New ones on a pill",
    "feed-go-back": "Back at the same place",
  },
  notes: [
    {
      id: "new-ones",
      title: "New items",
      text: "Keep what your server sends apart, and give the feed only its number. The pill offers them and stays in sight. When it is pressed, `onShowNew` puts them before the others, and the feed goes to its beginning with the focus on the first. If items come in before the others in any other way, what people read stays where it is.",
      code: "<Feed\n  items={posts}\n  newCount={waiting.length}\n  onShowNew={() => {\n    setPosts([...waiting, ...posts]);\n    setWaiting([]);\n  }}\n>",
    },
    {
      id: "back",
      title: "Coming back",
      text: "Give `initialKey` the item that people left from, and the items that were there. The feed begins at that one, with the focus on it if nothing else has it. For a list of links that has to remember this by itself, there is `useListPlace`.",
    },
    {
      id: "keys",
      title: "Say which keys there are",
      text: "Few people know that Page Down goes to the next item of a feed, and Ctrl and End past it. Say so in your page's help on keys.",
    },
    {
      id: "header",
      title: "Under a bar that stays",
      text: "If your page has a bar at its top that stays, say how high it is in `--glowyx-sticky-top`. The pill then stands below it, and the feed never goes to an item that lies under it. App Shell writes it by itself. In a box that scrolls by itself, set it to zero on the box.",
      code: "main {\n  --glowyx-sticky-top: 4rem;\n}",
    },
    {
      id: "thousands",
      title: "Thousands of items",
      text: "Every item stays in the page, with what people have opened or typed in it. For thousands of plain rows, take `VirtualList`.",
    },
  ],
  props: [
    { component: "Feed", rows: feedProps, inherits: renderNote("div") },
    {
      component: "FeedItem",
      rows: itemProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of an article. More on render in",
      },
    },
    {
      component: "FeedNew",
      rows: newProps,
      inherits: {
        text: "Its other props go to a Button. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      separation: ["gap", "lines"],
      columns: [1, 2, 3],
      state: ["ready", "loading", "new", "end", "empty"],
    },
    except: [
      {
        when: { separation: ["lines"], columns: [2, 3] },
        why: "Side by side the items always have room between them.",
      },
      {
        when: { columns: [2, 3], state: ["loading", "new", "end", "empty"] },
        why: "These look the same with one column.",
      },
      {
        when: { separation: ["lines"], state: ["loading", "new", "end", "empty"] },
        why: "Only the items have lines between them.",
      },
    ],
  },
  keyboard: [
    { keys: "Page Down, Page Up", action: "Go to the next item, and to the one before." },
    { keys: "Ctrl + End", action: "Goes to what follows the feed." },
    {
      keys: "Ctrl + Home",
      action: "Goes to the pill with the new items, or to what comes before the feed.",
    },
    { keys: "Tab", action: "Goes through the items and what is in them." },
  ],
  accessibility:
    'A feed of articles. Each takes the focus and says its place and how many there are, or that nobody knows how many. The feed isn\'t marked as busy while more items are on their way, because some screen readers leave out what is busy. A field, a slider or a list in an item keeps Page Up and Page Down to itself. New items are said politely as "4 new", at most once a minute, and never push in. When an item that has the focus is taken out, the focus goes to the next.',
  motion:
    "The pill comes down as it fades in. With reduced motion it only fades. The skeletons pulse, and stand still with reduced motion.",
  size: {
    limit: 4_100,
    why: "It holds the place of the reader in every browser when items come in above, and beside that the pill, the keys of a feed, the way back to an item and the focus of one that is taken out.",
  },
  variables: [
    {
      name: "--glowyx-feed-gap",
      default: "1rem",
      description: "The space between two posts. A line stands in the middle of it.",
      part: "feed-items",
    },
  ],
} as const satisfies Item;

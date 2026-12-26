import type {
  FloatingReactionOptions,
  FloatingReactionsActions,
  FloatingReactionsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<FloatingReactionsOwnProps> = {
  actionsRef: {
    type: "Ref<{ send(reaction, options) }>",
    description: "Gets send, for presses and for a socket.",
  },
  latest: {
    type: "{ id, reaction, name?, label?, from? } | null",
    description: "The newest reaction, when you keep it as state. It rises when its id is new.",
  },
  from: {
    type: '"start" | "center" | "end" | Element',
    default: '"end"',
    description:
      "Where they rise: in a column at one side or in the middle, or from an element such as the button that was pressed.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How large they are: 20, 28 or 40px, a little more or less for each.",
  },
  duration: {
    type: "number",
    default: "2.4",
    description: "How long each can be seen, in seconds, from 0.5 to 10.",
  },
  lane: {
    type: "number",
    default: "80",
    description: "How wide the column is that they sway in, in pixels, from 0 to 600.",
  },
  max: {
    type: "number",
    default: "24",
    description: "At most so many at once, from 1 to 60.",
  },
  names: {
    type: "boolean",
    default: "false",
    description: "Shows who sent each, in small words below it.",
  },
  announce: {
    type: "boolean",
    default: "true",
    description: "Tells a screen reader how many came, every ten seconds at most.",
  },
  summaryLabel: {
    type: "(count: number, kinds: readonly string[]) => string",
    default: '"3 reactions: 👏, ❤️"',
    description: "What it is told: how many, and which, the most frequent first.",
  },
};

const actions: PropDocs<FloatingReactionsActions> = {
  send: {
    type: "(reaction: ReactNode, options?: FloatingReactionOptions) => void",
    description: "Lets an emoji, an icon or a small picture rise.",
  },
};

const options: PropDocs<FloatingReactionOptions> = {
  id: {
    type: "string | number",
    description:
      "Its own name on every screen: the same id is shown once, and goes the same way for everybody.",
  },
  name: { type: "string", description: "Who sent it. Shown with names." },
  label: {
    type: "string",
    description:
      "What it is, for a screen reader. An emoji has a name already, an icon needs one here.",
  },
  from: {
    type: '"start" | "center" | "end" | Element',
    description: "Where it rises, in place of the layer's from.",
  },
};

export default {
  kind: "effect",
  id: "floating-reactions",
  title: "Floating Reactions",
  description: "Reactions that rise and drift away over a stream or a call.",
  category: "interactive-effects",
  keywords: [
    "live reactions",
    "emoji reactions",
    "floating hearts",
    "floating emoji",
    "live stream",
    "video call",
  ],
  imports: ["FloatingReactions"],
  usage: `export function Stream({ latest }: { latest: { id: string; reaction: string } | null }) {
  return (
    <div style={{ position: "relative" }}>
      <video src="/stream.mp4" controls />
      <FloatingReactions latest={latest} />
    </div>
  );
}`,
  notes: [
    {
      id: "parent",
      title: "Where it lies",
      text: 'It covers its parent, which needs `position: relative`, and stands after what it covers. Every press goes through it. Keep it in the page from the start, also while nothing rises: a reaction that is there already when it appears isn\'t shown. Names and counts have the colours of the page. Over a dark film, `className="dark"` gives them dark ones by day too.',
    },
    {
      id: "send",
      title: "Presses and sockets",
      text: "Call `send` for each reaction as it comes. `latest` is for a page that keeps the newest one as state: React draws only the last of several states that come at the same moment, so a busy stream loses some there.",
      code: "const floating = useRef<FloatingReactionsActions>(null);\n\n<FloatingReactions actionsRef={floating} />\n\nsocket.onmessage = ({ data }) => {\n  const { id, emoji } = JSON.parse(data);\n  floating.current?.send(emoji, { id });\n};",
    },
    {
      id: "ids",
      title: "The same on every screen",
      text: "Its way, size and lean come from the `id`, so give each reaction one on your server. A socket may repeat itself: the same id is shown once.",
    },
    {
      id: "many",
      title: "When very many come",
      text: "Equal ones that come within a tenth of a second rise as one with a count. With `max` of them on their way, an equal one is counted on one that is there. Another takes the place of the oldest if that has gone half of its way, or isn't drawn. What comes while the tab is hidden is dropped.",
    },
    {
      id: "icons",
      title: "Icons and pictures",
      text: "An `svg` or `img` takes the size of an emoji. Give it a `label`: a screen reader is told that word, and two icons count as equal by it.",
    },
  ],
  examples: [
    "floating-reactions-stream",
    "floating-reactions-call",
    "floating-reactions-article",
    "floating-reactions-own-icons",
  ],
  exampleTitles: {
    "floating-reactions-stream": "Over a stream",
    "floating-reactions-call": "With names, in a call",
    "floating-reactions-article": "From the button",
    "floating-reactions-own-icons": "Icons of your own",
  },
  picture: { press: "Heart", after: 700 },
  props: [
    { component: "FloatingReactions", rows: props, inherits: renderNote("div") },
    { component: "What actionsRef gets", rows: actions },
    { component: "The options of send", rows: options },
  ],
  // At rest it looks like nothing at all, and what its props change is gone after seconds.
  variants: null,
  size: {
    limit: 2_900,
    why: "Beside the drawing it keeps a storm of reactions to a few, and sums them up for screen readers.",
  },
  accessibility:
    "What rises is hidden from screen readers. They are told how many came and which, politely: first after one second, then every ten seconds at most, and not at all with announce={false}. Say it on the button or beside it as well when a reaction counts, since nothing stays of one that has risen.",
  motion:
    "Each rises for 2.4 seconds, 480 pixels at most, sways a little and fades, and is then taken out of the page. Only transform and opacity change. Nothing moves by itself. With reduced motion they don't rise: each appears in its place, stays for about a second and fades.",
  variables: [
    {
      name: "--glowyx-floating-reactions-size",
      default: "1.75rem",
      description: "How large they are, a little more or less for each.",
      part: ">span",
    },
  ],
} as const satisfies Item;

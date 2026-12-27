import type { PullToRefreshButtonOwnProps, PullToRefreshOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PullToRefreshOwnProps> = {
  onRefresh: {
    type: "({ signal }: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Required. Fetches what is new and puts it in your content. The promise settles when that is done, and a rejection shows the words for a failure. signal is aborted when the component goes away.",
  },
  refreshing: {
    type: "boolean",
    default: "false",
    description:
      "For a refresh that something else has under way, such as a tab that was pressed again.",
  },
  error: {
    type: "unknown",
    description:
      "An error that is kept elsewhere, as by a data library whose promise doesn't reject. It is looked at when a refresh ends.",
  },
  threshold: {
    type: "number",
    default: "64",
    description:
      "How far the content has to come down for a refresh, in px. The finger goes a little over twice as far.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    default: "the nearest one around it that scrolls, or the page",
    description: "The element that scrolls. A pull begins only when it stands at its very top.",
  },
  button: {
    type: '"auto" | "always" | "none"',
    default: '"auto"',
    description:
      "The button that does the same. auto hides it where there is only a finger, until it has the focus. none is for a page with a PullToRefreshButton of its own.",
  },
  header: {
    type: "ReactNode",
    description:
      "What stands above the content, beside the button, and stays there during a pull: a heading, or a bar with a PullToRefreshButton.",
  },
  variant: {
    type: '"disc" | "text"',
    default: '"disc"',
    description:
      "text puts a line of words beside the ring: what to do, and once it is known, when the content was fetched.",
  },
  updatedAt: {
    type: "Date | number",
    default: "the end of the last refresh",
    description: "When the content was last fetched, for the variant text.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Leaves the pull to the browser. The button can't be used.",
  },
  labels: {
    type: "Partial<PullToRefreshLabels>",
    description:
      "The words it writes itself: pull, release, refreshing, done, failed (a text or a function of the error), button, and updated, a function of the time.",
  },
};

const buttonProps: PropDocs<PullToRefreshButtonOwnProps> = {
  hiddenUntilFocus: {
    type: "boolean",
    default: "false",
    description: "Shows it only while it has the focus, for a page where people pull.",
  },
};

export default {
  kind: "component",
  id: "pull-to-refresh",
  title: "Pull to Refresh",
  description: "Pull a list down to fetch what is new, with a button that does the same.",
  category: "navigation",
  keywords: ["refresh", "reload", "swipe down", "feed", "update", "touch", "mobile"],
  imports: ["PullToRefresh"],
  clientUsage: true,
  usage:
    "export function News({ posts, reload }: { posts: string[]; reload: () => Promise<void> }) {\n  return (\n    <PullToRefresh onRefresh={reload} header={<h2>News</h2>}>\n      <ul>\n        {posts.map((post) => (\n          <li key={post}>{post}</li>\n        ))}\n      </ul>\n    </PullToRefresh>\n  );\n}",
  examples: [
    "pull-to-refresh-feed",
    "pull-to-refresh-in-a-box",
    "pull-to-refresh-failed",
    "pull-to-refresh-outside",
    "pull-to-refresh-text",
    "pull-to-refresh-own-button",
  ],
  exampleTitles: {
    "pull-to-refresh-feed": "A feed",
    "pull-to-refresh-in-a-box": "In a box that scrolls",
    "pull-to-refresh-failed": "When it fails",
    "pull-to-refresh-outside": "Started from elsewhere",
    "pull-to-refresh-text": "With words",
    "pull-to-refresh-own-button": "A button of your own",
  },
  notes: [
    {
      id: "when-it-pulls",
      title: "When a pull begins",
      text: "Only a finger pulls, and only when the list stood at its very top as the finger came down. A scroll that arrives at the top doesn't turn into a refresh, a sideways swipe goes to the row under it, and pushing back up before letting go cancels. A mouse and a pen have the button.",
    },
    {
      id: "browser-pull",
      title: "The browser's own pull",
      text: "Some browsers reload the page when it is pulled down. While Pull to Refresh is on the page it sets `overscroll-behavior-y: contain` on what scrolls, and gives back what was there when it goes or is `disabled`. Until the page's script runs, the browser's own pull works.",
    },
    {
      id: "own-button",
      title: "There is always a button",
      text: 'Not everybody can pull, so a button has to do the same. If the built-in one doesn\'t suit, set `button="none"` and put a `PullToRefreshButton` in `header` or in the content. With neither, a warning in development says so.',
      code: '<PullToRefresh\n  onRefresh={reload}\n  button="none"\n  header={<PullToRefreshButton variant="outline">Look for new orders</PullToRefreshButton>}\n>\n  …\n</PullToRefresh>',
    },
    {
      id: "data-libraries",
      title: "With a data library",
      text: "Pass the function that fetches again as `onRefresh`. Many of them resolve their promise after a failure too: pass what they keep as `error`, or people are told that all is up to date.",
      code: "<PullToRefresh onRefresh={() => query.refetch()} error={query.error}>\n  …\n</PullToRefresh>",
    },
    {
      id: "older-entries",
      title: "Older entries",
      text: "This is for what is new, at the top. For more at the end of a list use Load More.",
    },
  ],
  props: [
    { component: "PullToRefresh", rows: props, inherits: renderNote("div") },
    {
      component: "PullToRefreshButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  size: {
    limit: 4_000,
    why: "The pull itself, holding one's place while entries come in above it, the button and the ring.",
  },
  variants: {
    axes: {
      variant: ["disc", "text"],
      button: ["always", "none"],
      state: ["rest", "refreshing"],
    },
    except: [
      {
        when: { variant: ["text"], state: ["rest"] },
        why: "At rest there is no sign, and both look the same. A pull itself can't be asked for with a prop.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the button, refreshes. The button keeps the focus." },
  ],
  accessibility:
    'A button always does what the pull does. Where there is only a finger the built-in one can\'t be seen, but screen readers find it, and it shows when it has the focus. While it runs the content has aria-busy, and "Refreshing", then "Up to date" or the words for a failure, are said politely. The focus isn\'t moved. When entries come in above the one that is being read, that one stays where it is.',
  motion:
    "The content follows the finger, at half its way and less and less, 120px at most, and closes up in 200 ms. With reduced motion it closes at once and the ring doesn't turn.",
} as const satisfies Item;

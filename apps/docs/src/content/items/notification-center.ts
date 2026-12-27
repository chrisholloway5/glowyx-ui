import type {
  NotificationCenterBodyOwnProps,
  NotificationCenterContentProps,
  NotificationCenterHeaderOwnProps,
  NotificationCenterOwnProps,
  NotificationCenterTabsOwnProps,
  NotificationCenterTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import { alignRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<NotificationCenterOwnProps> = {
  unseen: {
    type: "number",
    default: "0",
    description:
      "How many have come since somebody last opened it: the number on the bell. It isn't the number of those that are unread.",
  },
  onSeen: {
    type: "() => void",
    description: "Called when it opens. Set unseen to 0, and leave the rows unread.",
  },
  form: {
    type: '"auto" | "popover" | "drawer"',
    default: '"auto"',
    description:
      "A popover under the bell that is a sheet from the bottom on phones, a popover everywhere, or a panel at the side of the screen.",
  },
  side: {
    type: '"left" | "right"',
    default: '"right"',
    description: "The side of the screen that a drawer comes from.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when it opens or closes.",
  },
  labels: {
    type: "Partial<NotificationCenterLabels>",
    description:
      "The words it writes itself, for another language: title, trigger, arrived and close.",
  },
  children: {
    type: "ReactNode",
    description: "A NotificationCenterTrigger and a NotificationCenterContent.",
  },
};

const triggerProps: PropDocs<NotificationCenterTriggerOwnProps> = {
  variant: {
    type: "ButtonProps['variant']",
    default: '"ghost"',
    description: "The look of the button, as on Button.",
  },
  size: {
    type: "ButtonProps['size']",
    default: '"icon"',
    description: "The size of the button, as on Button.",
  },
  max: {
    type: "number",
    default: "99",
    description: 'The highest number that is written out: above it stands "99+".',
  },
  dot: {
    type: "boolean",
    default: "false",
    description: "A dot in place of the number. The name of the button still holds the number.",
  },
  children: {
    type: "ReactNode",
    default: "a bell",
    description: "Another icon.",
  },
};

const contentProps: PropDocs<
  Pick<NotificationCenterContentProps, "side" | "align" | "sideOffset" | "container">
> = {
  side: sideRow("the popover", "the bell"),
  align: alignRow("the popover", "the bell", '"end"'),
  sideOffset: sideOffsetRow("the popover", "the bell"),
  container: containerRow("it"),
};

const headerProps: PropDocs<NotificationCenterHeaderOwnProps> = {
  title: {
    type: "ReactNode",
    default: "labels.title",
    description: "The heading. It names the window.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4",
    default: "2",
    description: "The level of the heading.",
  },
  children: {
    type: "ReactNode",
    description: "Buttons beside the heading, such as one that marks all as read.",
  },
};

const tabsProps: PropDocs<NotificationCenterTabsOwnProps> = {
  tabs: {
    type: "{ value: string; label: ReactNode; count?: number | null }[]",
    required: true,
    description: "The tabs, in their order. A count of 0 is shown, null isn't.",
  },
  children: {
    type: "(value: string) => ReactNode",
    required: true,
    description: "Gives a tab its NotificationCenterBody. Only the chosen one is drawn.",
  },
  label: {
    type: "string",
    default: '"Show"',
    description: "Names the row of tabs, for screen readers.",
  },
  value: {
    type: "string",
    description: "The chosen tab. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string",
    default: "the first tab",
    description: "The tab at the start, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called when another tab is chosen.",
  },
};

const bodyProps: PropDocs<NotificationCenterBodyOwnProps> = {
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether there are more, further back.",
  },
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Fetches the next ones and puts them into your list, as somebody comes near the end, or at once while loaded is 0. When its promise is rejected, a button offers another try.",
  },
  loaded: {
    type: "number",
    description: "How many are in the list. With 0 and hasMore the first ones are fetched.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "For a request that is kept elsewhere: some are on their way.",
  },
  error: {
    type: "unknown",
    description:
      "For a request that is kept elsewhere: it has failed. The button for another try needs onLoadMore.",
  },
  labels: {
    type: "Partial<LoadMoreLabels>",
    description:
      "The words of that button and of what is said about loading, as on Load More, for another language.",
  },
  children: {
    type: "ReactNode",
    description: "A NotificationList.",
  },
};

export default {
  kind: "component",
  id: "notification-center",
  title: "Notification Center",
  description:
    "A bell with a count that opens the notifications, as a popover, a sheet on phones, or a drawer.",
  category: "feedback",
  keywords: [
    "notification bell",
    "inbox",
    "notification popover",
    "unread badge",
    "notification drawer",
    "whats new",
    "alerts",
    "notification panel",
  ],
  imports: [
    "NotificationCenter",
    "NotificationCenterBody",
    "NotificationCenterContent",
    "NotificationCenterFooter",
    "NotificationCenterHeader",
    "NotificationCenterTrigger",
    "NotificationContent",
    "NotificationItem",
    "NotificationList",
  ],
  usage:
    'export function Bell({ unseen, onSeen }: { unseen: number; onSeen: () => void }) {\n  return (\n    <NotificationCenter unseen={unseen} onSeen={onSeen}>\n      <NotificationCenterTrigger />\n      <NotificationCenterContent>\n        <NotificationCenterHeader />\n        <NotificationCenterBody>\n          <NotificationList>\n            <NotificationItem href="/files/plan" unread>\n              <NotificationContent>\n                <b>Ana Silva</b> commented on <b>Plan</b>\n              </NotificationContent>\n            </NotificationItem>\n          </NotificationList>\n        </NotificationCenterBody>\n        <NotificationCenterFooter>\n          <a href="/notifications">All notifications</a>\n        </NotificationCenterFooter>\n      </NotificationCenterContent>\n    </NotificationCenter>\n  );\n}',
  clientUsage: true,
  examples: [
    "notification-center-basic",
    "notification-center-tabs",
    "notification-center-live",
    "notification-center-drawer",
    "notification-center-page",
    "notification-center-whats-new",
  ],
  exampleTitles: {
    "notification-center-basic": "A bell in a header",
    "notification-center-tabs": "Tabs, and older ones that load",
    "notification-center-live": "New ones arrive",
    "notification-center-drawer": "What a toast said, kept in a drawer",
    "notification-center-page": "The same list as a page",
    "notification-center-whats-new": "News of the product, behind a dot",
  },
  notes: [
    {
      id: "seen",
      title: "Seen is not read",
      text: "The number on the bell is of those that have come since somebody last looked. It goes when the window opens, in `onSeen`. A row stays unread until somebody opens it. Keep the two apart in your data, or the bell shows a number that nobody can get rid of.",
      code: "<NotificationCenter\n  unseen={news.filter((each) => each.at > lookedAt).length}\n  onSeen={() => setLookedAt(Date.now())}\n>",
    },
    {
      id: "arrivals",
      title: "While they arrive",
      text: "When `unseen` grows while it is closed, the bell swings, and a screen reader is told the number once: a second after the first one, and at most every ten seconds. While it is open, put nothing into the list by yourself. Pass the number to the list as `newCount`, and it offers a button for them.",
    },
    {
      id: "older",
      title: "Older ones",
      text: "Pass `hasMore`, `loaded` and `onLoadMore` to the body. With nothing loaded yet it fetches the first ones as it opens and shows grey rows until they are there. It says that there are none only once it knows. When a request fails, the rows stay and a button below them tries again.",
    },
    {
      id: "form",
      title: "Popover, sheet or drawer",
      text: "On its own it is a popover on wide screens and a sheet on phones. Take the drawer where people work through a long list and want to see much of it at once. The form is settled when it opens. The parts are the same in all of them.",
    },
    {
      id: "links",
      title: "Links close it",
      text: "A press on a link in it closes the window, once the browser or your router has begun to go there. A link that opens in another tab leaves it open, and so does every button.",
    },
    {
      id: "several-bells",
      title: "Two bells",
      text: "It keeps no notifications. An app with one bell in the header for phones and another in the sidebar gives both the same `unseen`, `onSeen` and rows.",
    },
  ],
  props: [
    { component: "NotificationCenter", rows: rootProps },
    {
      component: "NotificationCenterTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes every prop, but for render and loading, of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "NotificationCenterContent",
      rows: contentProps,
      inherits: {
        text: "The place beside the bell is the popover's: a sheet and a drawer have their own. Also takes most props of",
        label: "Responsive Popover",
        href: "/docs/components/responsive-popover/",
      },
    },
    {
      component: "NotificationCenterHeader",
      rows: headerProps,
      inherits: renderNote("div"),
    },
    {
      component: "NotificationCenterTabs",
      rows: tabsProps,
      inherits: {
        text: "Also takes any attribute of a div. For more than these take",
        label: "Tabs",
        href: "/docs/components/tabs/",
      },
    },
    { component: "NotificationCenterBody", rows: bodyProps, inherits: renderNote("div") },
    {
      component: "NotificationCenterFooter",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      state: ["filled", "empty", "loading", "error"],
      tabs: ["without", "with"],
      trigger: ["ghost", "outline"],
    },
    except: [
      {
        when: { state: ["empty", "loading", "error"], trigger: ["outline"] },
        why: "The bell looks the same whatever the list holds.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the bell, opens it, and closes the popover again." },
    {
      keys: "Tab, Shift + Tab",
      action: "Move through the buttons, the tabs and the rows. A sheet and a drawer keep them in.",
    },
    { keys: "Arrow keys, Home, End", action: "On a tab, move to another one." },
    { keys: "Escape", action: "Closes it and returns focus to the bell." },
  ],
  accessibility:
    'The bell reads "Notifications, 3 new", and the badge on it is hidden. It opens a dialog named by its heading, which takes the focus, so that nobody marks all as read by accident. Numbers that come in while it is closed are said once, not one by one. A failed request is announced, and so is how many have been added.',
  motion:
    "The bell swings once when new ones come. The window opens as Responsive Popover and Drawer do. With reduced motion the bell stays still.",
  size: {
    limit: 4_000,
    why: "One window in three forms with its bell, tabs that keep their place, and a list that waits, fails and goes on.",
  },
} as const satisfies Item;

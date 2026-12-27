import type {
  NotificationActionsOwnProps,
  NotificationContentOwnProps,
  NotificationGroupOwnProps,
  NotificationItemOwnProps,
  NotificationListOwnProps,
  NotificationMediaOwnProps,
  NotificationTimeProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<NotificationListOwnProps> = {
  label: {
    type: "string",
    default: '"Notifications"',
    description: "What the list is, for screen readers.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description:
      "Pictures of 40px with the time below the sentence, or pictures of 24px and one line for each.",
  },
  newCount: {
    type: "number",
    default: "0",
    description:
      "How many have come that aren't in the list yet. From 1 on, a button at the top offers them.",
  },
  onShowNew: {
    type: "() => void",
    description:
      "Called when that button is pressed. Put them into the list and set newCount to 0: the focus goes to the first one then.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The first ones are on their way. A list without a row shows four grey ones.",
  },
  empty: {
    type: "ReactNode",
    description:
      "What a list without a row shows, such as an EmptyState, in place of the word in labels.",
  },
  renderLink: {
    type: "(link: { href: string }) => ReactElement",
    description:
      "Draws the links with your router's own: ({ href }) => <Link href={href} />. Write the function outside the component, or each render of yours draws every row again.",
  },
  labels: {
    type: "Partial<NotificationListLabels>",
    description:
      "The words it writes itself, for another language: unread, more, markRead, markUnread, archive, showNew, loading and empty.",
  },
  children: {
    type: "ReactNode",
    description: "NotificationItems, or NotificationGroups with them.",
  },
};

const groupProps: PropDocs<NotificationGroupOwnProps> = {
  heading: {
    type: "ReactNode",
    required: true,
    description: 'What its rows have in common, such as "Today".',
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading, one below that of the list.",
  },
};

const itemProps: PropDocs<NotificationItemOwnProps> = {
  unread: {
    type: "boolean",
    default: "false",
    description: "Whether nobody has opened it yet.",
  },
  href: {
    type: "string",
    description:
      "Where it leads. The sentence is a link then, which is pressed anywhere in the row. An address that runs a script is never a link.",
  },
  onOpen: {
    type: "(event: MouseEvent) => void",
    description: "Called when somebody opens it. Without href the sentence is a button.",
  },
  onUnreadChange: {
    type: '(unread: boolean, details: { reason: "open" | "menu" }) => void',
    description:
      'Called with false when it is opened, also in another tab. It puts "Mark as read" or "Mark as unread" into the row\'s menu.',
  },
  onArchive: {
    type: "() => void | Promise<unknown>",
    description:
      'Puts "Archive" into the row\'s menu. The row folds, and then this is called: take it out of your data. If you return a promise, the row comes back when that rejects.',
  },
  selected: {
    type: "boolean",
    default: "false",
    description: "Whether it is the one that is open, beside the list for example.",
  },
};

const mediaProps: PropDocs<NotificationMediaOwnProps> = {
  badge: {
    type: "ReactNode",
    description:
      "An icon in the corner of the Avatar, for the kind of news. A compact list has no room for it.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    description:
      "The colour of the badge. Without a badge the children are an icon, which stands on a disk of this colour.",
  },
};

const contentProps: PropDocs<NotificationContentOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "The sentence, with the names in <b>. All of it is the link, so put no other link into it.",
  },
  quote: {
    type: "ReactNode",
    description:
      "What somebody wrote, held to three lines. A compact list shows the beginning of it where there is room.",
  },
};

const timeProps: PropDocs<Pick<NotificationTimeProps, "value" | "tooltip" | "now">> = {
  value: {
    type: "string | number | Date",
    required: true,
    description:
      'A moment: an ISO text with its zone, milliseconds or a Date. Or a day, such as "2026-12-24".',
  },
  tooltip: {
    type: "boolean",
    default: "false",
    description:
      "Shows the full date to people with a keyboard too, at one more stop of the Tab key in every row. Without it the date is in the title.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it the server's HTML has the date, and the words follow in the browser.",
  },
};

const actionsProps: PropDocs<NotificationActionsOwnProps> = {
  children: {
    type: "ReactNode",
    description: "What the news asks for: Buttons such as Accept and Decline, which always show.",
  },
  menu: {
    type: "ReactNode | false",
    description:
      "MenuItems of your own, above those that onUnreadChange and onArchive bring. false draws no menu.",
  },
};

export default {
  kind: "component",
  id: "notification-list",
  title: "Notification List",
  description: "Rows of what happened: who, what, when, read or not, and what to do about it.",
  category: "feedback",
  keywords: [
    "notifications",
    "inbox",
    "notification feed",
    "unread",
    "mark as read",
    "archive",
    "activity",
    "alerts",
  ],
  imports: [
    "Avatar",
    "AvatarFallback",
    "NotificationActions",
    "NotificationContent",
    "NotificationItem",
    "NotificationList",
    "NotificationMedia",
    "NotificationTime",
  ],
  usage:
    'export function Inbox({ onRead }: { onRead: () => void }) {\n  return (\n    <NotificationList>\n      <NotificationItem href="/files/plan" unread onUnreadChange={onRead}>\n        <NotificationMedia>\n          <Avatar>\n            <AvatarFallback>AS</AvatarFallback>\n          </Avatar>\n        </NotificationMedia>\n        <NotificationContent>\n          <b>Ana Silva</b> commented on <b>Plan</b>\n        </NotificationContent>\n        <NotificationTime value="2026-12-24T14:05:00Z" />\n        <NotificationActions />\n      </NotificationItem>\n    </NotificationList>\n  );\n}',
  clientUsage: true,
  examples: [
    "notification-list-basic",
    "notification-list-actions",
    "notification-list-grouped",
    "notification-list-archive",
    "notification-list-new",
    "notification-list-loading",
  ],
  exampleTitles: {
    "notification-list-basic": "A morning in a project",
    "notification-list-actions": "An invitation to answer",
    "notification-list-grouped": "One line each, in groups",
    "notification-list-archive": "Rows that go",
    "notification-list-new": "New ones wait at the top",
    "notification-list-loading": "On their way",
  },
  notes: [
    {
      id: "row",
      title: "The row is a link",
      text: "The sentence is one link that is pressed anywhere in the row, so it opens in a new tab like any other. The buttons and the menu lie above it and have stops of their own for the Tab key. A press on Accept answers the invitation and doesn't open it.",
    },
    {
      id: "read",
      title: "Read and unread",
      text: "The list keeps nothing itself. It calls `onUnreadChange` with `false` when somebody opens a row, and with either from the menu, and shows what you pass as `unread`. A pointer over a row changes nothing. The dot keeps its place in a row that was read, so no sentence breaks anew.",
      code: "<NotificationItem\n  href={news.href}\n  unread={news.unread}\n  onUnreadChange={(unread) => save(news.id, { unread })}\n>",
    },
    {
      id: "archive",
      title: "Rows that go",
      text: "With `onArchive` the row folds first, and then you take it out of your data. Return the promise of your request, and the row is back when that fails. The focus goes to the next row, and from the last one to the row before it. It does so too when you take a row away yourself, with a button of your own for example.",
    },
    {
      id: "new-ones",
      title: "New ones",
      text: "A row that comes in at the top pushes away what somebody is reading. Count new ones in `newCount` instead, and put them into the list when `onShowNew` is called. The list doesn't announce them: say their number once in a live region of your page.",
    },
    {
      id: "many",
      title: "A thousand rows",
      text: "The browser skips the drawing of rows that are out of sight. When you mark one as read, React still goes through all of them, unless each is a component of your own in `memo`. Nothing that the list does by itself draws such a row again.",
      code: "const Row = memo(function Row({ news }: { news: News }) {\n  return <NotificationItem href={news.href}>…</NotificationItem>;\n});",
    },
    {
      id: "which",
      title: "Which list to take",
      text: "Notification List is for what concerns the person who reads it, one by one. For the history of a project take Activity Feed, for rows of any other thing Item List, and for a message that comes and goes by itself Toast.",
    },
  ],
  props: [
    { component: "NotificationList", rows: listProps, inherits: renderNote("div") },
    {
      component: "NotificationGroup",
      rows: groupProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a list item. More on render in",
      },
    },
    {
      component: "NotificationItem",
      rows: itemProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a list item. More on render in",
      },
    },
    { component: "NotificationMedia", rows: mediaProps, inherits: renderNote("div") },
    { component: "NotificationContent", rows: contentProps, inherits: renderNote("div") },
    {
      component: "NotificationTime",
      rows: timeProps,
      inherits: {
        text: "Also takes every prop of RelativeTime. More on",
        label: "Relative Time",
        href: "/docs/components/relative-time/",
      },
    },
    { component: "NotificationActions", rows: actionsProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      density: ["comfortable", "compact"],
      state: ["unread", "read", "selected"],
      media: ["avatar", "icon", "none"],
      actions: ["none", "menu", "buttons"],
    },
    except: [
      {
        when: { density: ["compact"], actions: ["buttons"] },
        why: "One line has no room for buttons: they would stand below it, as in a comfortable list.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the link of a row, then to its buttons, its menu and the next row.",
    },
    { keys: "Enter", action: "Opens the row whose link has the focus." },
    {
      keys: "Enter, Space or Arrow Down",
      action: "On the button of a menu, opens it. Escape closes it.",
    },
  ],
  accessibility:
    'A list with a name, and one more for each group, under its heading. The word "Unread" stands before the sentence, hidden from the eyes, so the dot isn\'t the only sign. Pictures and icons are left out, because the sentence says the same. The buttons of a row are a group with the sentence for a name, and the button of its menu reads "More about Ana Silva commented on Plan". The selected row has aria-current. When a row goes, the focus stays in the list.',
  motion:
    "A row folds in 0.2 seconds, and the button for new ones fades in. With reduced motion both happen at once.",
  size: {
    limit: 5_000,
    why: "Seven parts in two densities: links over whole rows, a menu for each, rows that fold, and a focus that stays in the list.",
  },
  variables: [
    {
      name: "--glowyx-notification-list-fill",
      type: "color",
      default: "var(--primary)",
      description: "The mark of what wasn't read, and its tint.",
      part: ["notification-row", "notification-dot"],
    },
  ],
} as const satisfies Item;

import type {
  ConversationListActionsOwnProps,
  ConversationListGroupOwnProps,
  ConversationListItemOwnProps,
  ConversationListOwnProps,
  ConversationListSearchOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<ConversationListOwnProps> = {
  label: { type: "string", default: '"Chats"', description: "The name of the landmark." },
  value: { type: "string | null", description: "The id of the chat that is open." },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The one that is open at first, when the list keeps it itself.",
  },
  onValueChange: {
    type: "(value: string, { reason, event }) => void",
    description:
      'Called when a chat is pressed, but not when that opens it in a new tab. reason is "item-press".',
  },
  density: {
    type: '"compact" | "comfortable"',
    default: '"compact"',
    description: "comfortable has a second line in each row, with the preview and the time.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the first chats are on their way. Rows stand in until there are some.",
  },
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether there are older chats that aren't in your list yet.",
  },
  onLoadMore: {
    type: "() => Promise<unknown> | void",
    description: "Fetches older chats as people come near the end, or press the button there.",
  },
  labels: {
    type: "Partial<ConversationListLabels>",
    description:
      "The words it writes and says itself, for another language. Those with a title or a number in them are functions.",
  },
};

const searchProps: PropDocs<ConversationListSearchOwnProps> = {
  label: {
    type: "string",
    default: '"Search chats"',
    description: "Its name, and its placeholder unless you give another.",
  },
};

const groupProps: PropDocs<ConversationListGroupOwnProps> = {
  label: { type: "ReactNode", description: 'Required. Its heading, such as "Today".' },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading, for the outline of your page.",
  },
};

const itemProps: PropDocs<ConversationListItemOwnProps> = {
  value: { type: "string", description: "Required. Its id in your data." },
  title: {
    type: "string | null",
    default: '"New chat"',
    description: "What the chat is called. A title that comes later fades in.",
  },
  href: {
    type: "string",
    description:
      "Its address. For your router's link pass render instead. With neither, the row is a button.",
  },
  preview: {
    type: "string | null",
    description: "The beginning of the last message. Only the comfortable density shows it.",
  },
  date: {
    type: "string | number | Date | null",
    description:
      'When something last happened in it: a moment with its zone, or a day such as "2026-12-24". Only the comfortable density shows it.',
  },
  unread: {
    type: "boolean",
    default: "false",
    description: "Shows a dot, for an answer that nobody has read.",
  },
  pinned: {
    type: "boolean",
    default: "false",
    description: "Shows a pin, for a list that has no group for pinned chats.",
  },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    default: '"done"',
    description: "What it is doing. done and stopped have no icon.",
  },
  renaming: { type: "boolean", description: "Whether its title is a field, when you hold that." },
  onRenamingChange: {
    type: "(renaming: boolean, { reason, event }) => void",
    description:
      'Called when renaming starts and ends. reason is "rename-press", "enter-key", "escape-key" or "focus-out".',
  },
  onRename: {
    type: "(title: string) => unknown",
    description:
      "Called with the new title, never with an empty one or the same. Return a promise, and the row goes back to the old title when it rejects.",
  },
  children: { type: "ReactNode", description: "A ConversationListActions." },
};

const actionsProps: PropDocs<ConversationListActionsOwnProps> = {
  label: {
    type: "string",
    default: '"Options for " and the title',
    description: "The name of the button.",
  },
  open: { type: "boolean", description: "Whether the menu is open, when you hold that." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it is open at first." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the menu opens or closes.",
  },
};

export default {
  kind: "component",
  id: "conversation-list",
  title: "Conversation List",
  description: "The list of past chats: by day, with search, rename, pin and delete.",
  category: "ai",
  keywords: ["chat history", "threads", "sidebar", "past chats", "sessions", "rename", "pin"],
  imports: [
    "ConversationList",
    "ConversationListGroup",
    "ConversationListItem",
    "useConversationGroups",
  ],
  usage:
    'const chats = [\n  {\n    id: "porto",\n    title: "Three days in Porto",\n    updated: "2026-12-24T09:12:00Z",\n    href: "/chat/porto",\n  },\n];\n\nexport function Chats() {\n  const groups = useConversationGroups(chats, { getDate: (chat) => chat.updated });\n  return (\n    <ConversationList value="porto">\n      {groups.map((group) => (\n        <ConversationListGroup key={group.key} label={group.label}>\n          {group.items.map((chat) => (\n            <ConversationListItem\n              key={chat.id}\n              value={chat.id}\n              title={chat.title}\n              href={chat.href}\n            />\n          ))}\n        </ConversationListGroup>\n      ))}\n    </ConversationList>\n  );\n}',
  clientUsage: true,
  examples: [
    "conversation-list-basic",
    "conversation-list-rename-and-delete",
    "conversation-list-working",
    "conversation-list-search",
    "conversation-list-with-router-links",
    "conversation-list-older",
  ],
  exampleTitles: {
    "conversation-list-basic": "Chats by day",
    "conversation-list-rename-and-delete": "Rename, pin and delete",
    "conversation-list-working": "Chats that are still working",
    "conversation-list-search": "Search",
    "conversation-list-with-router-links": "Your router's links",
    "conversation-list-older": "Older chats as you scroll",
  },
  notes: [
    {
      id: "groups",
      title: "Today and yesterday",
      text: "`useConversationGroups` puts your chats under Pinned, Today, Yesterday, Previous 7 days, Previous 30 days and then months. The groups move at the reader's midnight. A server knows neither the reader's zone nor the time on their clock, so its page has only months, unless you pass `now` and a `timeZone` or set them on a DateSettingsProvider. `groupByDate` is the same without a clock, for any code of yours: on a server give it a `timeZone`, or the server's midnight counts.",
      code: 'const groups = useConversationGroups(chats, {\n  getDate: (chat) => chat.updated,\n  isPinned: (chat) => chat.pinned,\n  labels: { today: "Heute", yesterday: "Gestern" },\n});',
    },
    {
      id: "renaming",
      title: "Renaming",
      text: "Put a ConversationListRename in the menu and take the title from `onRename`. Enter and leaving the field save, Escape doesn't. While a promise from `onRename` is open the row shows the new title already. When it rejects, the old one comes back, and the rejection still reaches your error reporting.",
      code: "<ConversationListItem\n  value={chat.id}\n  title={chat.title}\n  onRename={(title) => saveTitle(chat.id, title)}\n>\n  <ConversationListActions>\n    <ConversationListRename />\n  </ConversationListActions>\n</ConversationListItem>",
    },
    {
      id: "deleting",
      title: "Deleting",
      text: "Take the chat out of your data, and its row goes. The focus moves to the next row, also when a dialog asked first. If the chat that was open is gone, open another one or a new one yourself.",
    },
    {
      id: "many",
      title: "Hundreds of chats",
      text: "Draw the newest fifty or so, and give the list `hasMore` and `onLoadMore` for the rest. For a search over all of them, ask your server with the text from ConversationListSearch.",
    },
  ],
  props: [
    { component: "ConversationList", rows: listProps, inherits: partsNote },
    { component: "ConversationListGroup", rows: groupProps },
    { component: "ConversationListItem", rows: itemProps },
    {
      component: "ConversationListActions",
      rows: actionsProps,
      inherits: {
        text: "Also takes the props of MenuContent, and MenuItems as children. More in",
        label: "Menu",
        href: "/docs/components/menu/",
      },
    },
    {
      component: "ConversationListSearch",
      rows: searchProps,
      inherits: {
        text: "Also takes the other props of",
        label: "Search Field",
        href: "/docs/components/search-field/",
      },
    },
  ],
  variants: {
    axes: {
      density: ["compact", "comfortable"],
      status: ["done", "running", "waiting", "error"],
      state: ["default", "current", "unread", "renaming", "loading"],
    },
    except: [
      {
        when: { status: ["running", "waiting", "error"], state: ["renaming", "loading"] },
        why: "The field has the whole row, and rows that load have no status.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next chat, then to its menu, which shows then." },
    { keys: "Enter", action: "Opens the chat. In the field for the title: saves it." },
    { keys: "Escape", action: "In the field for the title: puts the old one back." },
  ],
  accessibility:
    "A navigation landmark with a name, and in it a list for each group under its heading. The open chat is the current page. The dot, the pin and the icons have words, and the menu's button is named after its chat. The rows are links, so Tab goes through them and the arrow keys go on scrolling. An Enter that confirms a word in Japanese, Chinese or Korean doesn't save a title. Renaming and deleting are read out once, and so is how many chats a search finds.",
  motion:
    "The menu's button fades in over 150 ms, and a title that comes later over 500 ms. A ring turns on a chat that is working. With reduced motion both show at once, and the ring stands still.",
  size: {
    limit: 5200,
    why: "Renaming in place, the menu, the focus after deleting and the groups belong to one list.",
  },
} as const satisfies Item;

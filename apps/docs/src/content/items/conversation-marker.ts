import type { ConversationMarkerActionProps, ConversationMarkerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ConversationMarkerOwnProps> = {
  variant: {
    type: '"line" | "pill" | "note"',
    default: '"line"',
    description:
      "A line on both sides of the words, words on a round surface, or only words at the start.",
  },
  kind: {
    type: '"day" | "unread" | "event" | "checkpoint" | "summary"',
    default: '"event"',
    description:
      "What it marks: a new day, where the reader left off, something that happened, a point to go back to, or messages that were folded away. It sets the colour and the icon.",
  },
  date: {
    type: "string | number | Date | null",
    description:
      'A day such as "2026-12-24", or a moment in it. Without children it is written as Today, Yesterday, a weekday or the date, and changes at midnight.',
  },
  locale: {
    type: "string | string[]",
    description:
      "The language of the date. Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description: "Whose today it is. Default: that of DateSettingsProvider, else the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, so that its HTML says Today already. Without it that has the whole date.",
  },
  icon: {
    type: "ReactNode",
    description:
      "In front of the words. Default: a flag for a checkpoint, a fold for a summary. Pass null for none.",
  },
  sticky: {
    type: "boolean",
    default: "false",
    description: "Stays at the top of what scrolls while the messages of its part pass.",
  },
};

const action = {
  "aria-label": {
    type: "string",
    description: 'What it is about, for people who only hear the button: "Restore to 14:32".',
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"ghost"',
    description: "The look, as on Button.",
  },
} satisfies Partial<PropDocs<ConversationMarkerActionProps>>;

export default {
  kind: "component",
  id: "conversation-marker",
  title: "Conversation Marker",
  description:
    "A line between messages: a new day, unread, a change of model, or a point to return to.",
  category: "ai",
  keywords: [
    "chat divider",
    "date separator",
    "new messages",
    "unread",
    "checkpoint",
    "restore",
    "handoff",
    "system message",
  ],
  imports: ["ConversationMarker"],
  usage:
    'export function NewDay() {\n  return <ConversationMarker kind="day" date="2026-12-24" />;\n}',
  examples: [
    "conversation-marker-unread",
    "conversation-marker-days",
    "conversation-marker-checkpoint",
    "conversation-marker-summary",
    "conversation-marker-handoff",
  ],
  exampleTitles: {
    "conversation-marker-unread": "Where you left off",
    "conversation-marker-days": "Days that stay at the top",
    "conversation-marker-checkpoint": "A point to go back to",
    "conversation-marker-summary": "What was folded away",
    "conversation-marker-handoff": "Another agent takes over",
  },
  notes: [
    {
      id: "days",
      title: "Days",
      text: "Pass the time of the first message of a day, and the marker finds the words in the reader's language and time zone. `groupByDay` sorts your messages into days. A server doesn't know the reader's today, so its HTML has the whole date until the page is hydrated, unless you pass `now`.",
    },
    {
      id: "sticky",
      title: "Sticky days",
      text: 'Put each day and its messages in an element of its own, so that the next marker pushes the last one away. A line that sticks has the page\'s background. On another surface, give it that one: `className="bg-card"`.',
    },
    {
      id: "unread",
      title: "Unread stays where it was",
      text: "Decide where it stands when the conversation is opened, and leave it there while new messages come. One that runs ahead of them tells nobody where they left off.",
    },
    {
      id: "restore",
      title: "Before you restore",
      text: "`ConversationMarkerAction` only calls your `onClick`. If going back loses something, ask first, with an Alert Dialog. Its button is quiet until the marker is pointed at, and always strong on a touch screen and with the keyboard.",
    },
  ],
  props: [
    { component: "ConversationMarker", rows: props, inherits: renderNote("div") },
    {
      component: "ConversationMarkerAction",
      rows: action,
      inherits: everyPropOf("button", "Button"),
    },
  ],
  variants: {
    axes: {
      variant: ["line", "pill", "note"],
      kind: ["day", "unread", "event", "checkpoint", "summary"],
    },
  },
  accessibility:
    "The words are read as text in their place among the messages; the lines and the icon are hidden. The marker isn't a separator, because screen readers pass over what is inside one. To let people jump from day to day, make it a heading: render={<h3 />}. Say in an action's aria-label what it is about: \"Restore to 14:32\". The marker announces nothing by itself.",
  variables: [
    {
      name: "--glowyx-conversation-marker-radius",
      type: "radius",
      default: "min(calc(var(--radius) * 4), 0.875rem)",
      description: "The corner of a frame round a day or a note.",
      part: "conversation-marker-content",
    },
  ],
} as const satisfies Item;

import type {
  MessageAvatarProps,
  MessageContentOwnProps,
  MessageOwnProps,
  MessageTimeOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const messageProps: PropDocs<MessageOwnProps> = {
  from: {
    type: '"user" | "assistant" | "system"',
    description:
      "Required. Who said it: the reader, the assistant or other people, or the app itself. It sets the side, the look and the default name.",
  },
  messageId: {
    type: "string",
    description:
      "Its id in your data, written to data-message-id. A conversation finds it by that.",
  },
  author: {
    type: "string",
    default: '"You", "Assistant" or "System"',
    description: "The author's name, for screen readers and for a MessageAuthor without children.",
  },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    default: '"done"',
    description:
      "How far it is. waiting, error and stopped are shown below it with an icon and a word. The others are told to screen readers only.",
  },
  statusLabels: {
    type: "{ [status]: string }",
    description: "Your own words for the states. Those you leave out stay in English.",
  },
  align: {
    type: '"auto" | "start"',
    default: '"auto"',
    description:
      "auto puts the user's messages at the end side and all others at the start. start puts all in one column.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text and the avatar: sm 14px and 24px, md 15px and 32px.",
  },
  grouped: {
    type: "boolean",
    default: "false",
    description:
      "For a message that follows one by the same author: closer to it, without avatar and header, but in line with it.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the hidden heading that screen readers jump by.",
  },
  headingLabel: {
    type: "(author: string) => string",
    default: '"Assistant said"',
    description: "The words of that heading, from the author's name.",
  },
};

const contentProps: PropDocs<MessageContentOwnProps> = {
  variant: {
    type: '"bubble" | "soft" | "plain"',
    default: '"bubble" for the user, else "plain"',
    description:
      "bubble is as wide as its text, up to 80% of the column. soft is a panel over the whole column. plain reads like a page.",
  },
};

const timeProps: PropDocs<MessageTimeOwnProps> = {
  value: {
    type: "string | number | Date | null",
    description:
      "Required. When it was said: an ISO text with its zone, milliseconds or a Date. null draws nothing, as for a message on its way.",
  },
  format: {
    type: "DateParts",
    description:
      'The parts to write, such as { weekday: "short", hour: "numeric", minute: "2-digit" }. Without it, the time of day.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description: "Default: that of DateSettingsProvider, else the visitor's.",
  },
};

const avatarProps = {
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description: "A circle for people, a square with round corners for apps and assistants.",
  },
} satisfies Partial<PropDocs<MessageAvatarProps>>;

export default {
  kind: "component",
  id: "message",
  title: "Message",
  description: "One turn of a chat: who said it, what they said, and what can be done with it.",
  category: "ai",
  keywords: [
    "chat message",
    "chat bubble",
    "bubble",
    "answer",
    "assistant",
    "conversation",
    "turn",
  ],
  imports: ["Message", "MessageContent"],
  usage:
    'export function Turn() {\n  return (\n    <Message from="user">\n      <MessageContent>Which train gets me to Porto by noon?</MessageContent>\n    </Message>\n  );\n}',
  examples: [
    "message-basic",
    "message-actions-row",
    "message-group",
    "message-grouped",
    "message-rich",
    "message-error",
  ],
  exampleTitles: {
    "message-basic": "A question and an answer",
    "message-actions-row": "With a header and actions",
    "message-group": "Several people in one column",
    "message-grouped": "Three messages in a row",
    "message-rich": "A picture and a table",
    "message-error": "An answer that broke off",
  },
  notes: [
    {
      id: "distance",
      title: "The distance between messages",
      text: "A Message brings its own: 24px, and 8px when it is `grouped`. Put the messages below each other without a `gap`. If each stands in an element of its own, such as a list item, the distance is yours to set.",
    },
    {
      id: "streaming",
      title: "While an answer is written",
      text: "Set `status` to `running` from the moment the question is sent. The message holds the height of one line, so nothing jumps when the first word comes. Afterwards set `done`, `stopped` or `error`: what had arrived stays.",
      code: '<Message from="assistant" status={isStreaming ? "running" : "done"}>\n  <MessageContent>{text}</MessageContent>\n</Message>',
    },
    {
      id: "text",
      title: "Text and other content",
      text: 'Text keeps its line breaks, and each line begins at the side its language begins at. Elements do neither: turn Markdown into elements, with a component of yours, and pass those, with `dir="auto"` where the language can be any. A code block or a table that is wider than the column has to scroll by itself, as `Table` does.',
    },
    {
      id: "actions",
      title: "The actions below it",
      text: "MessageFooter shows under the pointer, when the focus is in it, on touch screens, and always at the last message. The room for it is always there. Give it the class `opacity-100` to show it at all times. With ghost icon buttons, `-ms-2` puts the first icon in line with the text.",
    },
    {
      id: "live",
      title: "New messages for screen readers",
      text: "A Message doesn't announce itself. The list around it should: say once that an answer has come, and not each word of it.",
    },
  ],
  props: [
    { component: "Message", rows: messageProps, inherits: partsNote },
    { component: "MessageContent", rows: contentProps },
    { component: "MessageAvatar", rows: avatarProps },
    { component: "MessageTime", rows: timeProps },
    {
      component: "MessageHeader, MessageAuthor, MessageFooter",
      rows: { render: renderRow, className: classNameRow },
    },
  ],
  variants: {
    axes: {
      from: ["user", "assistant", "system"],
      variant: ["bubble", "soft", "plain"],
      size: ["sm", "md"],
      status: ["running", "done", "error"],
    },
  },
  accessibility:
    'An article named by its author, with a visually hidden heading such as "You said", so that people can jump from turn to turn. A state is always a word and never only a colour: it is read right after the heading and seen below the message. While it runs the article has `aria-busy`. The actions are always in the tab order, also while they can\'t be seen, and they show when the focus comes. The avatar is hidden from screen readers unless it has `render`.',
  motion: "The actions fade in over 150 ms, and at once with reduced motion. Nothing else moves.",
  variables: [
    {
      name: "--glowyx-message-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a bubble.",
      part: "message-content",
    },
    {
      name: "--glowyx-message-width",
      default: "80%",
      description:
        "How wide a bubble gets at most, or a message without one that stands at the end.",
      part: "message-content",
    },
  ],
} as const satisfies Item;

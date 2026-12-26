import type {
  ConversationContentOwnProps,
  ConversationHistoryOwnProps,
  ConversationJumpOwnProps,
  ConversationOwnProps,
  UseConversationReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ConversationOwnProps> = {
  status: {
    type: '"idle" | "submitted" | "streaming" | "error"',
    default: '"idle"',
    description: "What the assistant is doing. Its changes are what screen readers are told.",
  },
  label: {
    type: "string",
    default: '"Conversation"',
    description: "The name of the area that scrolls, for screen readers.",
  },
  follow: {
    type: '"end" | "turn" | false',
    default: '"end"',
    description:
      "end stays at the end while an answer grows, until the reader scrolls away. turn moves each new question to the top, and its answer grows below it. false never moves the view, and opens at the start.",
  },
  announce: {
    type: '"status" | "answer" | false',
    default: '"status"',
    description:
      "What a screen reader is told by itself: that an answer has started and is complete, or, with answer, all of the answer once it is there. false for nothing.",
  },
  labels: {
    type: "Partial<ConversationLabels>",
    description:
      "The words it says, for another language: started, finished, stopped, failed, code and table.",
  },
  viewportRef: {
    type: "Ref<HTMLElement>",
    description: "A ref to the element that scrolls.",
  },
};

const content: PropDocs<ConversationContentOwnProps> = {
  width: {
    type: '"narrow" | "wide" | "full"',
    default: '"narrow"',
    description: "How wide the column gets: 48rem, 64rem, or as wide as there is room.",
  },
};

const history: PropDocs<ConversationHistoryOwnProps> = {
  hasMore: { type: "boolean", required: true, description: "Whether there are older messages." },
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    required: true,
    description:
      "Fetches older messages and puts them before the others. The promise settles when that is done, and a rejection shows the error.",
  },
  auto: {
    type: "boolean | number",
    default: "true",
    description:
      "Loads by itself as people come near the top: always, or so many times. With false only the button does.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "For a request that something else has under way.",
  },
  error: {
    type: "unknown",
    description: "An error that is kept elsewhere. Anything truthy shows it.",
  },
  resetKey: {
    type: "string | number",
    description: "A new value, such as the id of the chat, aborts the request under way.",
  },
  labels: {
    type: "Partial<LoadMoreLabels>",
    description: "Its words, for another language: load, loading, retry, error, end and added.",
  },
};

const jump: PropDocs<ConversationJumpOwnProps> = {
  count: {
    type: "number",
    default: "0",
    description: "How many messages have come since the reader left the end.",
  },
  labels: {
    type: "Partial<ConversationJumpLabels>",
    description:
      "Its words: jump is its name, and fresh makes the text for a count, such as 3 new messages.",
  },
};

const returned: PropDocs<UseConversationReturn> = {
  atEnd: {
    type: "boolean",
    description: "Whether the end is in view, or nearly. True on a server.",
  },
  scrollToEnd: {
    type: "(options?: { behavior?: ScrollBehavior }) => void",
    description: "Goes to the end, and follows what comes unless follow is false.",
  },
  scrollToMessage: {
    type: "(id: string, options?: ConversationScrollOptions) => Promise<boolean>",
    description:
      "Goes to the Message with this messageId and stays there. The options are behavior, block and focus. It gives false when there is no such message, and when somebody scrolled in between.",
  },
};

export default {
  kind: "component",
  id: "conversation",
  title: "Conversation",
  description: "Holds the messages of a chat, and follows the answer as it grows.",
  category: "ai",
  keywords: [
    "chat",
    "chat window",
    "message list",
    "thread",
    "transcript",
    "auto scroll",
    "scroll to bottom",
    "chat log",
  ],
  imports: ["Conversation", "ConversationContent", "ConversationJump", "Message", "MessageContent"],
  usage:
    'const messages = [\n  { id: "1", from: "user", text: "Which train gets me to Porto by noon?" },\n  { id: "2", from: "assistant", text: "The 9:40 from Lisbon. It arrives at 11:52." },\n] as const;\n\nexport function Chat() {\n  return (\n    <Conversation className="h-96">\n      <ConversationContent>\n        {messages.map(({ id, from, text }) => (\n          <Message key={id} messageId={id} from={from}>\n            <MessageContent>{text}</MessageContent>\n          </Message>\n        ))}\n      </ConversationContent>\n      <ConversationJump />\n    </Conversation>\n  );\n}',
  examples: [
    "conversation-basic",
    "conversation-streaming",
    "conversation-turn-at-top",
    "conversation-load-older",
    "conversation-new-messages",
  ],
  exampleTitles: {
    "conversation-basic": "A finished chat",
    "conversation-streaming": "An answer that arrives while you scroll",
    "conversation-turn-at-top": "Each question moves to the top",
    "conversation-load-older": "Older messages, without a jump",
    "conversation-new-messages": "A group chat that counts what is new",
  },
  notes: [
    {
      id: "height",
      title: "Its height",
      text: "It takes the height you give it and scrolls inside. On a page that is a chat, let it fill what the prompt leaves free.",
      code: '<div className="flex h-dvh flex-col">\n  <Conversation className="flex-1">\n    <ConversationContent>{/* the messages */}</ConversationContent>\n    <ConversationJump />\n  </Conversation>\n  {/* the prompt */}\n</div>',
    },
    {
      id: "turns",
      title: "Each question at the top",
      text: 'With `follow="turn"` the view moves when a Message `from="user"` comes at the end. The question then stands at the top, and one reads the answer from its beginning while it grows. The room below it shrinks as the answer fills it, and goes when the reader scrolls up. Of a question that is taller than two fifths of the view only the end stays in it, so that its answer has room.',
    },
    {
      id: "older",
      title: "Older messages",
      text: "Put ConversationHistory first in the ConversationContent, and your older messages between it and the others, each with a `key` of its own. What one reads stays where it is while they come in above it, also in Safari. It asks for more as the reader comes near the top, one request at a time, and there is always a button. When two answers have brought nothing new, it leaves the rest to that button.",
    },
    {
      id: "go-to-a-message",
      title: "Going to a message",
      text: "Any component inside can call `useConversation()`. The view stays at the message it was sent to while an answer grows below, and follows the end again once the reader is back there.",
      code: 'function FirstAnswer() {\n  const { scrollToMessage } = useConversation();\n  return (\n    <Button variant="outline" onClick={() => scrollToMessage("m2", { focus: true })}>\n      Go to the first answer\n    </Button>\n  );\n}',
    },
    {
      id: "greeting",
      title: "Before the first question",
      text: "Without a Message in it, what the ConversationContent holds stands in the middle: a greeting, or a few questions to begin with.",
    },
    {
      id: "long-chats",
      title: "Long chats",
      text: "Every message is in the page, so the browser's own search finds all of them. Those far from the end are only laid out as they come near the view, except in Safari. That does for about a thousand messages. Load the older ones in pages.",
    },
    {
      id: "from-a-server",
      title: "From a server",
      text: "The page that a server sends is laid out from its end, so the chat opens at the last message before any script has run. Whoever has scrolled up by then stays there.",
    },
  ],
  props: [
    { component: "Conversation", rows: root, inherits: partsNote },
    { component: "ConversationContent", rows: content },
    { component: "ConversationHistory", rows: history },
    { component: "ConversationJump", rows: jump },
    { component: "useConversation()", rows: returned },
  ],
  variants: {
    axes: {
      follow: ["end", "turn", false],
      width: ["narrow", "wide", "full"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the messages as a whole, then to what is in them." },
    { keys: "Arrow keys, Page Up, Page Down, Home or End", action: "Scroll the messages." },
    {
      keys: "Enter or Space on the button back",
      action: "Goes to the end. The focus moves to the messages, as the button is gone.",
    },
  ],
  accessibility:
    'The area is a log with a name, and takes the focus so that the arrow keys can scroll it. It isn\'t live: some screen readers would read an answer in crumbs, and others all of it over what people type. Instead they hear "Answer started" and "Answer complete" once each, or that it was stopped or failed. With `announce="answer"` they hear the text once it is there, and of code and tables only the size. The focus never moves by itself. The button back can\'t be reached while the end is in view, and its name says how many messages are new.',
  motion:
    "A question glides to the top, and the button back glides to the end. With reduced motion the view is there at once. While an answer grows, the end is followed without any motion of its own.",
  variables: [
    {
      name: "--glowyx-conversation-width",
      default: "48rem",
      description: "How wide the narrow column gets. The wide one gets a third wider.",
    },
  ],
  size: { limit: 3600, why: "Following, turns, older messages and speech are one area." },
} as const satisfies Item;

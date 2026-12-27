import type { ChatNoticeCountdownOwnProps, ChatNoticeLabels, ChatNoticeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ChatNoticeOwnProps> = {
  kind: {
    type: '"error" | "stopped" | "offline" | "limit" | "declined" | "cut-off" | "info"',
    default: '"info"',
    description:
      "What has happened. It sets the icon, the title and how a screen reader is told. offline comes and goes with the connection by itself, unless you pass open.",
  },
  variant: {
    type: '"inline" | "card" | "bar"',
    default: '"inline"',
    description:
      "One line under the answer, a card, or a bar that is joined to the prompt right below it.",
  },
  icon: { type: "ReactNode", description: "An icon in place of the kind's. null shows none." },
  details: {
    type: "string",
    description:
      "What the server said, word for word. It is folded away, shown as text and can be copied.",
  },
  attempt: {
    type: "number",
    default: "1",
    description: "How many times it was tried by now. From 2 on the title says so.",
  },
  live: {
    type: "boolean",
    default: "true",
    description:
      "Whether a screen reader is told when the notice comes. false for those of an older conversation.",
  },
  connection: {
    type: '{ status: "online" | "offline" | "checking" }',
    description:
      "For offline: the answer of a useConnection of your own, or what you know from a WebSocket. Without it the browser is asked.",
  },
  open: {
    type: "boolean",
    description: "Whether it shows, when you hold that state yourself. Use it with onOpenChange.",
  },
  defaultOpen: { type: "boolean", default: "true", description: "Whether it shows at first." },
  onOpenChange: {
    type: "(open: boolean, details: ChatNoticeOpenChangeDetails) => void",
    description: "Called when the close button is pressed. details.cancel() keeps it open.",
  },
  showCloseButton: {
    type: "boolean",
    default: "false",
    description: "Shows a button at its end that closes it.",
  },
  labels: {
    type: "Partial<ChatNoticeLabels>",
    description: "The words, for another language: see Labels.",
  },
};

const countdown: PropDocs<ChatNoticeCountdownOwnProps> = {
  until: {
    type: "number | Date",
    required: true,
    description: "When it can be tried again: a time stamp in milliseconds, or a Date.",
  },
  onEnd: {
    type: "() => void",
    description: "Runs once when the time is over, and at once for a time in the past.",
  },
};

const labels: PropDocs<ChatNoticeLabels> = {
  title: {
    type: "(kind: ChatNoticeKind) => string",
    default: '"The answer couldn\'t be finished"',
    description: "The title of a kind, where ChatNoticeTitle has no text of its own.",
  },
  back: {
    type: "string",
    default: '"Back online"',
    description: "The title of offline for the three seconds after it.",
  },
  attempt: {
    type: "(count: number) => string",
    default: '"5th try"',
    description: "Beside the title from the second time on.",
  },
  retryIn: {
    type: "(seconds: number) => string",
    default: '"Try again in 24 sec"',
    description:
      "What a ChatNoticeCountdown shows. The seconds are whole minutes from one minute on, and whole hours from one day on.",
  },
  ready: {
    type: "string",
    default: '"You can try again now"',
    description: "What is read when the time is over, and shown in its place.",
  },
  details: {
    type: "string",
    default: '"Details"',
    description: "What unfolds details, and the name of its box.",
  },
  copy: {
    type: "string",
    default: '"Copy the details"',
    description: "The name of the copy button in that box.",
  },
  copied: { type: "string", default: '"Copied"', description: "What it says after a press." },
  notCopied: {
    type: "string",
    default: '"Not copied"',
    description: "What it says when the browser refused.",
  },
  close: { type: "string", default: '"Dismiss"', description: "The name of the close button." },
};

export default {
  kind: "component",
  id: "chat-notice",
  title: "Chat Notice",
  description:
    "Says in the chat that an answer failed, stopped or hit a limit, and what to do next.",
  category: "ai",
  keywords: [
    "error",
    "rate limit",
    "try again",
    "retry",
    "offline",
    "refusal",
    "continue",
    "quota",
  ],
  imports: [
    "Button",
    "ChatNotice",
    "ChatNoticeActions",
    "ChatNoticeDescription",
    "ChatNoticeTitle",
    "Message",
    "MessageContent",
  ],
  clientUsage: true,
  usage:
    'export function BrokenAnswer({ text, answerAgain }: { text: string; answerAgain: () => void }) {\n  return (\n    <Message from="assistant">\n      <MessageContent>{text}</MessageContent>\n      <ChatNotice kind="error">\n        <ChatNoticeTitle />\n        <ChatNoticeDescription>What had arrived is kept.</ChatNoticeDescription>\n        <ChatNoticeActions>\n          <Button variant="ghost" size="sm" onClick={answerAgain}>\n            Try again\n          </Button>\n        </ChatNoticeActions>\n      </ChatNotice>\n    </Message>\n  );\n}',
  examples: [
    "chat-notice-error",
    "chat-notice-limit",
    "chat-notice-offline",
    "chat-notice-stopped",
    "chat-notice-details",
  ],
  exampleTitles: {
    "chat-notice-error": "An answer that broke off",
    "chat-notice-limit": "A limit, and when it ends",
    "chat-notice-offline": "Connection lost and back",
    "chat-notice-stopped": "Continue where it stopped",
    "chat-notice-details": "The technical text, folded",
  },
  notes: [
    {
      id: "kinds",
      title: "Which kind",
      text: "`error` is for an answer that failed, `stopped` for one that somebody stopped, and `cut-off` for one that reached its greatest length. `limit` says that the messages are used up, `declined` that a question gets no answer, and `offline` that the connection is gone. `info` is for all the rest, and wants a title of your own.",
    },
    {
      id: "what-arrived",
      title: "Keep what had arrived",
      text: "Leave half an answer where it is and put the notice below it. Take the notice away when the first words of the new answer come, and not at the press: until then its button is busy. If it fails again, raise `attempt` and keep the one notice.",
    },
    {
      id: "in-a-message",
      title: "In a Message",
      text: 'A Message with the status `"error"` or `"stopped"` writes Failed or Stopped below itself. With a notice in it that says why, only screen readers get that word, before the answer. A Conversation then says nothing about the answer, since the notice is read out itself.',
    },
    {
      id: "a-button-that-waits",
      title: "A button that waits",
      text: "Give the countdown a Button to `render`. It can't be pressed until the time is over, keeps the focus meanwhile, and then says what stands in it. It counts to a moment and not down in steps, so it is right after a laptop has slept.",
      code: '<ChatNoticeActions>\n  <ChatNoticeCountdown until={until} render={<Button size="sm" onClick={answerAgain} />}>\n    Try again\n  </ChatNoticeCountdown>\n</ChatNoticeActions>',
    },
    {
      id: "connection",
      title: "Without a connection",
      text: 'Put one with `kind="offline"` over the prompt and leave it there. It shows after two seconds without a connection, so a short gap in a tunnel passes in silence, and says that it is back for three. The browser is only sure when it says that there is no network. If your requests know more, pass the answer of `useConnection` on.',
      code: 'const connection = useConnection({ ping: "/api/health" });\n\n<ChatNotice kind="offline" variant="bar" connection={connection} />;',
    },
    {
      id: "what-to-write",
      title: "What to write",
      text: "The title says in a few words what has happened, the description what is possible now. What the server sent goes into `details` and never into the title: it is written for you, and may name what readers shouldn't see. For `declined` say what works instead, and not what was wrong with the question.",
    },
    {
      id: "older-conversations",
      title: "In an older conversation",
      text: "Pass `live={false}` to the notices of a conversation that is opened again, or a screen reader reads them all out. One that was in your server's HTML is never read out.",
    },
  ],
  panel: {
    controls: {
      ChatNotice: {
        // The one for a lost connection comes only when there is none.
        kind: { options: ["error", "stopped", "limit", "declined", "cut-off", "info"] },
        live: false,
        defaultOpen: false,
      },
    },
  },
  picture: { example: "chat-notice-details", press: "Details", after: 400, end: true },
  props: [
    { component: "ChatNotice", rows: root, inherits: partsNote },
    { component: "ChatNoticeCountdown", rows: countdown },
    { component: "ChatNotice labels", rows: labels },
  ],
  variants: {
    axes: {
      kind: ["error", "stopped", "offline", "limit", "declined", "cut-off", "info"],
      variant: ["inline", "card", "bar"],
    },
  },
  size: {
    limit: 3800,
    why: "Seven kinds with their words, the countdown, the connection, and handing on the focus.",
  },
  exceptions: [
    {
      check: "reduced-motion",
      example: "chat-notice-details",
      why: "Its twelve seconds end while the check looks on: the button that waited is ready, no longer pale and with its own words. It keeps its size, and nothing beside it moves.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the buttons, which come right after the text." },
    { keys: "Enter or Space", action: "Presses the button, or unfolds and folds the details." },
  ],
  accessibility:
    'An error, a limit and a lost connection are said at once, with role="alert", and the others when a sentence is over, with role="status". What is said is the title and the text, once. Of a countdown the start and the end are said, never the seconds. The focus stays where it is, and when the notice goes with the focus in it, that moves on to what follows. Each kind has an icon and words, not only a colour.',
  motion:
    "The details unfold over 150 ms, and the arrow turns with them. With reduced motion both change at once.",
} as const satisfies Item;

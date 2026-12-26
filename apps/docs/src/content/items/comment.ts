import type {
  CommentFormOwnProps,
  CommentHeaderOwnProps,
  CommentLabels,
  CommentOwnProps,
  CommentRepliesOwnProps,
  CommentThreadOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const words = [
  "reply",
  "replyTo(name)",
  "replyingTo(name)",
  "replies(count)",
  "edited",
  "resolved",
  "removed",
  "sending",
  "notSent",
  "retry",
  "delete",
  "write",
  "submit",
  "cancel",
  "empty",
  "tooLong(over)",
  "left(left)",
  "limit(max)",
  "sent",
  "failed",
] satisfies readonly (keyof CommentLabels | `${keyof CommentLabels}(${string})`)[];

const labels: PropRow = {
  type: "Partial<CommentLabels>",
  description: `Your own words: ${words.join(", ")}. Those you leave out stay in English, or as the thread around it has them.`,
};
const size: PropRow = {
  type: '"sm" | "md" | "lg"',
  default: '"md"',
  description:
    "Text of 13, 14 or 16px, and pictures of 24, 32 or 40px. In a reply the picture is a size smaller.",
};
const user: PropRow = {
  type: "CommentAuthor",
  description:
    "Who is reading. What they send is shown at once, under their name. Without it, their words stay in the box until they have arrived.",
};

const headerProps: PropDocs<CommentHeaderOwnProps> = {
  author: {
    type: "{ name, src?, href? }",
    description: "Who wrote it, with a picture and a page.",
  },
  time: {
    type: "string | number | Date | null",
    description:
      "When it was written: an ISO text with its zone, milliseconds or a Date. It is shown as Relative Time.",
  },
  timeHref: { type: "string", description: "Where a press on the time leads." },
  edited: { type: "boolean", default: "false", description: "Says that it was changed." },
  badge: { type: "ReactNode", description: "Stands behind the name, such as a Badge." },
  replyTo: {
    type: "string",
    description: "The name of the one it answers, where the thread goes no deeper.",
  },
  state: {
    type: '"default" | "pending" | "failed" | "removed" | "resolved"',
    default: '"default"',
    description:
      "How far it is. pending and failed stand in place of the time. removed takes the name and the words away and keeps the replies.",
  },
};
const { timeHref: _, ...headerRows } = headerProps;

const commentProps: PropDocs<CommentOwnProps> = {
  ...headerRows,
  author: {
    type: "{ name, src?, href? }",
    description:
      "Required. Who wrote it, with a picture and a page. Without a picture their initials are drawn.",
  },
  children: {
    type: "ReactNode",
    description: "What it says. Text keeps its line breaks and stays text: no HTML is made of it.",
  },
  id: {
    type: "string",
    description:
      "Its address on the page. The time links to it, and who comes by such a link finds the comment open, in view and tinted for two seconds.",
  },
  actions: {
    type: "ReactNode",
    description:
      "What can be done with it, after Reply: ghost buttons of size sm, a Menu. Name each with whose comment it is about.",
  },
  replies: { type: "ReactNode", description: "A CommentReplies with the answers to it." },
  onReply: {
    type: "(text: string) => void | Promise<void>",
    description: "Shows Reply, which opens a box under the comment.",
  },
  user: { ...user, default: "the thread's" },
  onRetry: { type: "() => void", description: "Shows Retry when the state is failed." },
  onDelete: { type: "() => void", description: "Shows Delete when the state is failed." },
  size: { ...size, default: '"md", or the thread\'s' },
  surface: {
    type: '"plain" | "bubble" | "card"',
    default: '"plain", or the thread\'s',
    description: "What it lies on. A bubble is as wide as its words.",
  },
  labels,
};

const threadProps: PropDocs<CommentThreadOwnProps<never>> = {
  label: { type: "string", description: "Required. What the thread is called, such as Comments." },
  comments: {
    type: "{ id, author, time, body, replies?, edited?, badge?, state? }[]",
    description:
      "The comments as data, with their replies inside. The address of each on the page is comment- and its id.",
  },
  renderComment: {
    type: "(comment, props: CommentProps) => ReactNode",
    description:
      "Draws one of comments. props has all that a Comment needs, its replies too: spread them and add what is yours.",
  },
  onReply: {
    type: "(text: string, comment) => void | Promise<void>",
    description: "Shows Reply at each of comments. It gets the words and the comment they answer.",
  },
  user,
  maxDepth: {
    type: "number",
    default: "3",
    description:
      "How deep replies go. Deeper ones stay at the last level and say whom they answer.",
  },
  order: {
    type: '"oldest" | "newest"',
    default: '"oldest"',
    description:
      "Which of comments comes first. newest sorts them by their time, those without one first. With oldest, and in replies, they stand as you give them.",
  },
  lines: {
    type: '"threads" | "none"',
    default: '"threads"',
    description: "Draws a line from each comment down along its replies. A press on it folds them.",
  },
  size,
  surface: {
    type: '"plain" | "bubble" | "card"',
    default: '"plain"',
    description: "What each comment lies on.",
  },
  labels,
  children: { type: "ReactNode", description: "Comments of your own, in place of comments." },
};

const repliesProps: PropDocs<CommentRepliesOwnProps> = {
  count: {
    type: "number",
    default: "the number of children",
    description: "How many there are, for the button.",
  },
  open: { type: "boolean", description: "Whether they show. Use with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description: "Whether they show at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when they are folded or opened, by a link into them too.",
  },
  children: { type: "ReactNode", description: "The comments." },
};

const formProps: PropDocs<CommentFormOwnProps> = {
  onSubmit: {
    type: "(text: string) => void | Promise<void>",
    description:
      "Required. Sends the words, without spaces around them. A promise that fails brings Retry and Delete, or leaves the words in the box.",
  },
  author: {
    type: "CommentAuthor",
    description:
      "Who writes. The box is then empty at once, and what was sent stands beside it until it has arrived. Leave it out for changing a comment.",
  },
  value: { type: "string", description: "The words. Use with onValueChange." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The words at the start: those of the comment that is changed.",
  },
  onValueChange: { type: "(value: string) => void", description: "Called at each change." },
  onCancel: {
    type: "() => void",
    description:
      "Shows Cancel. The box then takes the focus when it appears, and gives it back when it goes.",
  },
  label: {
    type: "string",
    default: '"Write a comment"',
    description: "The name of the box for screen readers.",
  },
  placeholder: {
    type: "string",
    default: "label",
    description: "What stands in the box while it is empty.",
  },
  submitLabel: { type: "string", default: '"Comment"', description: "The words of the button." },
  maxLength: {
    type: "number",
    description:
      "The most characters. A ring shows how full it is from 80% on. More can be written, but not sent, so that nothing is cut off.",
  },
  order: {
    type: '"oldest" | "newest"',
    default: '"oldest", or the thread\'s',
    description:
      "The order of the comments beside it. What was sent stands above the box with oldest, below it with newest.",
  },
  size,
  labels,
};

export default {
  kind: "component",
  id: "comment",
  title: "Comment",
  description: "One comment or a thread of them, with replies, editing and a box to answer.",
  category: "data-display",
  keywords: [
    "comment thread",
    "replies",
    "discussion",
    "nested comments",
    "reply box",
    "feedback",
    "review notes",
  ],
  imports: ["Comment"],
  usage:
    '<Comment author={{ name: "Ana Silva" }} time="2026-12-20T09:30:00Z">\n  The key is under the blue pot.\n</Comment>',
  examples: [
    "comment-one",
    "comment-thread",
    "comment-write",
    "comment-edit",
    "comment-margin-note",
  ],
  exampleTitles: {
    "comment-one": "One comment",
    "comment-thread": "A thread to answer in",
    "comment-write": "Writing, also when the connection fails",
    "comment-edit": "Changing your own words",
    "comment-margin-note": "A resolved note beside a text",
  },
  notes: [
    {
      id: "sending",
      title: "Sending",
      text: "Return a promise from `onReply` or `onSubmit` and add the comment to your data before it settles. Until then the words are shown as on their way. If it fails, they stay with Retry and Delete. So throw when your server says no: `fetch` by itself doesn't.",
      code: 'async function send(text: string) {\n  const answer = await fetch("/api/comments", { method: "POST", body: text });\n  if (!answer.ok) throw new Error("Not saved");\n  const comment = await answer.json();\n  setComments((now) => [...now, comment]);\n}',
    },
    {
      id: "drafts",
      title: "Words that aren't sent yet",
      text: "What stands in the box of a reply is still there when it is closed and opened again. To keep it through a reload as well, hold a CommentForm's `value` yourself and store it, for example with `useDraft`.",
    },
    {
      id: "own",
      title: "Buttons of your own",
      text: "In a thread from data, take `renderComment`. Spread `props` into a Comment and add `actions`, a `badge` for the author of the page, or anything else.",
      code: '<CommentThread\n  label="Comments"\n  comments={comments}\n  renderComment={(comment, props) => (\n    <Comment {...props} actions={<ReportButton comment={comment} />} />\n  )}\n/>',
    },
    {
      id: "links",
      title: "Links to a comment",
      text: "Give a comment an `id`, as a thread from data does, and `#comment-12` in the address leads to it: folds around it open, and it comes into view below what sticks to the top. The page's own `scroll-padding` and `--glowyx-inset-top` are heeded.",
    },
    {
      id: "rich-text",
      title: "Links, mentions and Markdown",
      text: "Text is shown as it was written. For more, turn it into elements yourself and pass those as children. Never pass HTML from other people without cleaning it.",
    },
  ],
  props: [
    { component: "Comment", rows: commentProps, inherits: partsNote },
    { component: "CommentThread", rows: threadProps },
    { component: "CommentReplies", rows: repliesProps },
    { component: "CommentForm", rows: formProps },
    { component: "CommentHeader", rows: headerProps },
    {
      component: "CommentBody, CommentActions",
      rows: { render: renderRow, className: classNameRow },
    },
  ],
  variants: {
    axes: {
      surface: ["plain", "bubble", "card"],
      size: ["sm", "md", "lg"],
      state: ["default", "pending", "failed", "removed", "resolved"],
      lines: ["threads", "none"],
    },
    except: [
      {
        when: { size: ["sm", "lg"], state: ["pending", "failed", "removed"] },
        why: "These states look the same in every size.",
      },
      {
        when: { lines: ["none"], state: ["pending", "failed", "removed", "resolved"] },
        why: "The line is the same in every state.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Through the links, the buttons and the box." },
    { keys: "Ctrl + Enter or Command + Enter", action: "In the box, sends the words." },
    { keys: "Enter", action: "In the box, makes a new line. On a button, presses it." },
    {
      keys: "Escape",
      action:
        "In the box of a reply, closes it and keeps the words. When a comment is changed, closes the box only while nothing is changed.",
    },
  ],
  accessibility:
    "Each comment is an article named by its author and time, in nested lists, so a screen reader jumps from one to the next and says how deep it is. Reply is called “Reply to Ana Silva” and says whether its box is open. The box takes the focus, and gives it back to the button when it goes. Comment sent, and that it wasn't, are said once, politely. Every state is a word and not only a colour. The line that folds replies is for the pointer alone: the button with their number does the same. Folded replies are found by the browser's search where it can.",
  motion:
    "Replies fold over 150 ms, and the tint of a comment that a link led to fades after two seconds. With reduced motion both are instant, and the spinner stands still.",
  size: {
    limit: 6_300,
    why: "It is a thread in five parts: a comment, its actions, its replies, and the box that writes, changes and answers.",
  },
  variables: [
    {
      name: "--glowyx-comment-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a comment that stands in a `bubble` or a `card`.",
      part: "comment-content",
    },
    {
      name: "--glowyx-comment-gap",
      default: "1.5rem",
      description: "The space between two comments that aren't replies.",
      part: "comment-thread-list",
    },
  ],
} as const satisfies Item;

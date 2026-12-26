import type {
  FeedbackAnswer,
  FeedbackFollowUp,
  FeedbackPromptLabels,
  FeedbackPromptOwnProps,
  FeedbackScaleLabels,
  FeedbackScaleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const promptProps: PropDocs<FeedbackPromptOwnProps> = {
  scale: {
    type: '"thumbs" | "faces" | "score"',
    default: '"thumbs"',
    description:
      'Two thumbs, five faces, or the numbers from 0 to 10. The answer is "up" or "down", 1 to 5, or 0 to 10.',
  },
  question: {
    type: "ReactNode",
    default: '"Was this helpful?"',
    description:
      'What is asked. With faces the default is "How was it?", and with a score "How likely are you to recommend us?".',
  },
  onSubmit: {
    type: "(answer: FeedbackAnswer) => void | Promise<void>",
    description:
      "Stores an answer: at once with the first press, and again with the same id when it is changed or a comment is sent. When its promise is rejected, everything stays and people can try again.",
  },
  followUp: {
    type: "(value) => FeedbackFollowUp | null",
    description:
      "What to ask next, after this answer. null asks nothing. Without it, nothing more is asked.",
  },
  thanks: {
    type: "ReactNode",
    default: '"Thanks for your feedback."',
    description: "Said at the end, with a tick before it.",
  },
  layout: {
    type: '"inline" | "card" | "floating"',
    default: '"inline"',
    description:
      "The question and its buttons in one line of the text, on a card, or on a small card in a corner of the window that comes later.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Text of 13 or 14px and buttons of 32 or 40. A floating one is always small.",
  },
  value: {
    type: '"up" | "down" | number | null',
    description: "The answer, when you control it: null while there is none.",
  },
  defaultValue: {
    type: '"up" | "down" | number | null',
    default: "null",
    description:
      "The answer at the start, for somebody who has given one before. Never choose one for people.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with each new answer, also while the arrow keys are on their way to one. details.cancel() keeps the answer as it was, and nothing is sent.",
  },
  rememberAs: {
    type: "string",
    description:
      "The key under which this browser remembers that somebody answered, or closed a floating one. It isn't drawn then.",
  },
  days: { type: "number", default: "90", description: "After so many days it asks again." },
  delay: {
    type: "number",
    default: "20",
    description:
      "How many seconds a floating one waits. It then waits until nobody is writing and no dialog is open.",
  },
  position: {
    type: '"bottom-end" | "bottom-start" | "bottom-center" | "top-end" | "top-start"',
    default: '"bottom-end"',
    description: "Where a floating one stands.",
  },
  open: {
    type: "boolean",
    description: "Whether a floating one is open, when you decide that. It then waits for nothing.",
  },
  defaultOpen: {
    type: "boolean",
    description: "true shows a floating one from the start, false never by itself.",
  },
  onOpenChange: {
    type: "(open: boolean, details: FeedbackPromptOpenDetails) => void",
    description:
      'Called when a floating one comes and goes. details.reason is "moment", "close-press", "escape-key", or "answered" when it goes by itself after the thanks.',
  },
  strategy: {
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description:
      "A floating one stands in the window, or in the corner of a positioned box around it.",
  },
  labels: {
    type: "Partial<FeedbackPromptLabels>",
    description: "The words, for a page in another language. See the tables below.",
  },
  children: {
    type: "ReactNode",
    default: "the four parts",
    description:
      "The parts, to put something among them: FeedbackQuestion, FeedbackScale, FeedbackThanks and FeedbackComment.",
  },
};

const scaleProps: PropDocs<FeedbackScaleOwnProps> = {
  scale: {
    type: '"thumbs" | "faces" | "score"',
    default: '"thumbs"',
    description: "What to choose from. In a FeedbackPrompt this and the rest come from there.",
  },
  value: {
    type: '"up" | "down" | number | null',
    description: "The answer, when you control it: null while there is none.",
  },
  defaultValue: {
    type: '"up" | "down" | number | null',
    default: "null",
    description: "The answer at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Runs with the new answer. details.cancel() keeps the last one.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Buttons of 32 or 40px. A finger has 40 either way.",
  },
  labels: {
    type: "Partial<FeedbackScaleLabels>",
    description: "The words of the steps. See the table below.",
  },
};

const answer: PropDocs<FeedbackAnswer> = {
  id: {
    type: "string",
    description:
      "The same for every answer to one prompt, until it leaves the page. Store by it, so that a later one takes the place of the first.",
  },
  value: { type: '"up" | "down" | number', description: "What was chosen." },
  comment: {
    type: "string",
    description: "What was written. Empty with the first press.",
  },
  tags: { type: "string[]", description: "The values of the chosen tags." },
};

const followUp: PropDocs<FeedbackFollowUp> = {
  question: { type: "string", description: 'Such as "What was missing?". Required.' },
  tags: {
    type: "readonly (string | { value: string; label: string })[]",
    description: "Short answers to choose from, before the text box.",
  },
  placeholder: {
    type: "string",
    default: '"Tell us more, if you like"',
    description: "Stands in the empty text box.",
  },
};

const scaleLabels: PropDocs<FeedbackScaleLabels> = {
  up: { type: "string", default: '"Yes"', description: "The thumb that points up." },
  down: { type: "string", default: '"No"', description: "The thumb that points down." },
  faces: {
    type: "readonly string[]",
    default: '["Very bad", "Bad", "Okay", "Good", "Very good"]',
    description: "The five faces, the saddest first.",
  },
  start: { type: "string", default: '"Not likely"', description: "Below the 0 of a score." },
  end: { type: "string", default: '"Very likely"', description: "Below the 10." },
};

const labels: PropDocs<Omit<FeedbackPromptLabels, keyof FeedbackScaleLabels>> = {
  send: { type: "string", default: '"Send"', description: "The button below the comment." },
  placeholder: {
    type: "string",
    default: '"Tell us more, if you like"',
    description: "Stands in the empty text box.",
  },
  failed: {
    type: "string",
    default: '"That didn\'t get through."',
    description: "Said after an answer that didn't arrive.",
  },
  retry: { type: "string", default: '"Try again"', description: "The button after that." },
  close: { type: "string", default: '"Close"', description: "The cross of a floating one." },
};

export default {
  kind: "component",
  id: "feedback-prompt",
  title: "Feedback Prompt",
  description: "Asks how something was: thumbs, faces or 0 to 10, and why, if one wants to say.",
  category: "feedback",
  keywords: [
    "was this helpful",
    "nps",
    "csat",
    "survey",
    "thumbs up",
    "smiley",
    "satisfaction",
    "net promoter score",
  ],
  imports: ["FeedbackPrompt"],
  usage:
    'export function PageFeedback({ page }: { page: string }) {\n  return (\n    <FeedbackPrompt\n      key={page}\n      rememberAs={"feedback-" + page}\n      followUp={(value) => (value === "down" ? { question: "What was missing?" } : null)}\n      onSubmit={async (answer) => {\n        const response = await fetch("/api/feedback", {\n          method: "POST",\n          body: JSON.stringify({ page, ...answer }),\n        });\n        if (!response.ok) throw new Error("Not stored");\n      }}\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "feedback-prompt-thumbs",
    "feedback-prompt-faces",
    "feedback-prompt-score",
    "feedback-prompt-floating",
    "feedback-prompt-in-a-form",
  ],
  exampleTitles: {
    "feedback-prompt-thumbs": "At the end of a page",
    "feedback-prompt-faces": "Faces after a support chat",
    "feedback-prompt-score": "How likely to recommend",
    "feedback-prompt-floating": "A card that comes later",
    "feedback-prompt-in-a-form": "The scale in a form",
  },
  notes: [
    {
      id: "sending",
      title: "The first press counts",
      text: "`onSubmit` runs with the first press, before anybody has written a word. If they change their mind or add a comment, it runs again with the same `id`: store by that `id`, and one vote is never counted twice. An answer made while the last one is on its way waits for it, and of several only the last is sent. With the arrow keys, which pass over other answers, it waits until they have rested for a second or the focus has moved on.",
      code: "async function store({ id, value, comment, tags }: FeedbackAnswer) {\n  await db.feedback.upsert({ id, value, comment, tags });\n}",
    },
    {
      id: "failure",
      title: "When it doesn't arrive",
      text: "Return a promise from `onSubmit`, and let it be rejected when the answer wasn't stored. `fetch` does that only without a connection, so look at `response.ok`. What was chosen and typed then stays, with a button to try again.",
    },
    {
      id: "once",
      title: "Asked once",
      text: "With `rememberAs` this browser doesn't ask again for 90 days once an answer has arrived, or a floating one was closed. Give each page its own key if you ask about pages, and a `key` too when your router keeps the prompt between them. On a server it holds its place unseen, so nothing moves while the browser looks whether somebody has answered.",
    },
    {
      id: "scales",
      title: "Which scale",
      text: "Thumbs suit one page or one answer of a help centre. Faces suit something people went through, such as a chat or a delivery. The score from 0 to 10 is for the question whether they would recommend you. For a product's stars take Rating. Nothing is chosen at the start and the steps have no colours of their own, since both lead the answer.",
    },
    {
      id: "parts",
      title: "Something among the parts",
      text: "As children, the parts can have something between them. All but `FeedbackThanks` go once a comment has been sent.",
      code: '<FeedbackPrompt layout="card">\n  <FeedbackQuestion render={<h2 />}>Was this helpful?</FeedbackQuestion>\n  <FeedbackScale />\n  <FeedbackThanks />\n  <FeedbackComment />\n  <a href="/contact">Ask us instead</a>\n</FeedbackPrompt>',
    },
  ],
  props: [
    { component: "FeedbackPrompt", rows: promptProps, inherits: partsNote },
    { component: "FeedbackAnswer", rows: answer },
    { component: "FeedbackFollowUp", rows: followUp },
    {
      component: "FeedbackScale",
      rows: scaleProps,
      inherits: everyPropOf("radio-group", "Base UI's Radio Group"),
    },
    { component: "FeedbackScale labels", rows: scaleLabels },
    { component: "FeedbackPrompt labels", rows: labels },
  ],
  variants: {
    axes: {
      scale: ["thumbs", "faces", "score"],
      layout: ["inline", "card", "floating"],
      size: ["sm", "md"],
      state: ["asking", "answered", "follow-up", "sent", "error"],
    },
    except: [
      { when: { layout: ["floating"], size: ["md"] }, why: "A floating one is always small." },
      {
        when: { scale: ["score"], layout: ["inline"], size: ["sm"] },
        why: "A score takes a line of its own, where there is no need to save room.",
      },
      {
        when: { scale: ["faces", "score"], state: ["sent"] },
        why: "The thanks are the same after every scale.",
      },
    ],
  },
  size: {
    limit: 5600,
    why: "Three scales, a second question and its thanks in one, with answers that are sent at once, in order and once each, and a card that comes by itself.",
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the scale, and then to the tags, the text box and the button.",
    },
    { keys: "Arrow keys", action: "Move through the scale. The answer is sent once they rest." },
    { keys: "Space", action: "Chooses the step that has the focus, and sends it at once." },
    {
      keys: "0 to 9",
      action: "Choose that number of a score. A 1 waits a moment for the 0 of 10.",
    },
    { keys: "Ctrl + Enter, ⌘ + Enter", action: "Sends the comment from the text box." },
    { keys: "Escape", action: "Closes a floating one while the focus is in it." },
  ],
  accessibility:
    'The scale is a radio group named by the question, and each step has a word: "Yes" and "No", "Very bad" to "Very good", "0 Not likely" to "10 Very likely". The second question is said politely when it comes and takes no focus. The thanks are said too, or get the focus when the button that had it is gone. A failure is said at once. A finger has 40px for each thumb and face where there is room, and for a score on a phone the numbers stand in two rows. A floating one is a region and not a dialog, and is described on the page of Floating Card.',
  motion:
    "The chosen thumb or face grows a little and settles in 300 ms, and what comes fades in. With reduced motion both are there at once.",
  variables: [
    {
      name: "--glowyx-feedback-prompt-pad",
      default: "1.25rem",
      description: "The space inside the card.",
    },
  ],
} as const satisfies Item;

import type { ThinkingIndicatorOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const indicator: PropDocs<ThinkingIndicatorOwnProps> = {
  label: {
    type: "string",
    default: '"Thinking"',
    description:
      "What is being done right now. Change it as the work goes on. What doesn't fit in the line is cut, and is whole in its title.",
  },
  detail: {
    type: "ReactNode",
    description: "A second, smaller line, such as the file that is being read.",
  },
  variant: {
    type: '"shimmer" | "dots" | "pulse" | "spinner"',
    default: '"shimmer"',
    description:
      "What moves: a light that runs through the words, three dots that swell in turn, an orb that glows, or a turning ring. Where no words are shown, shimmer are the dots.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Text of 12 or 14px. The line is as high as one of a Message of the same size.",
  },
  icon: {
    type: "ReactNode",
    description:
      "What stands before the words, in place of the dots, the orb or the ring. null leaves it out.",
  },
  showLabel: {
    type: "boolean",
    default: "true",
    description:
      "Whether the words are shown. Without them, as in a chat between people, they are only read aloud.",
  },
  startedAt: {
    type: "Date | number | string | null",
    description:
      "When it began: a Date, milliseconds or an ISO text with its zone. With it, the time that has passed stands behind the words.",
  },
  showElapsedAfter: {
    type: "number",
    default: "5000",
    description: "How long it takes until the time is worth showing, in milliseconds.",
  },
  delay: {
    type: "number",
    default: "300",
    description:
      "How long it waits before it shows, in milliseconds, so that a quick answer doesn't make it flash.",
  },
  onStop: {
    type: "() => unknown",
    description:
      "Adds a button to stop. If it returns a promise, the button works until that has settled.",
  },
  stopLabel: { type: "string", default: '"Stop"', description: "What that button says." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the time.",
  },
};

export default {
  kind: "component",
  id: "thinking-indicator",
  title: "Thinking Indicator",
  description:
    "Says what the assistant is doing right now, and for how long, until the answer comes.",
  category: "ai",
  keywords: [
    "typing indicator",
    "is typing",
    "loading",
    "working",
    "waiting",
    "progress",
    "elapsed time",
    "stop",
  ],
  imports: ["ThinkingIndicator"],
  usage:
    'export function Working() {\n  return <ThinkingIndicator label="Searching the handbook" />;\n}',
  examples: [
    "thinking-indicator-basic",
    "thinking-indicator-steps",
    "thinking-indicator-with-stop",
    "thinking-indicator-dots",
  ],
  exampleTitles: {
    "thinking-indicator-basic": "One line until the answer comes",
    "thinking-indicator-steps": "Words and icons that follow the work",
    "thinking-indicator-with-stop": "The time, and a way out",
    "thinking-indicator-dots": "Somebody is typing",
  },
  panel: {
    example: "thinking-indicator-with-stop",
    controls: { ThinkingIndicator: { icon: false, delay: false, showElapsedAfter: false } },
  },
  picture: { example: "thinking-indicator-with-stop", after: 400 },
  notes: [
    {
      id: "place",
      title: "Where it stands",
      text: "Put it into the Message in place of its text, and take it away when the first words are there. Its line is as high as one line of that text and has its room from the start, also while it waits to show itself, so nothing below it moves.",
      code: '<Message from="assistant" status={status}>\n  {text ? <MessageContent>{text}</MessageContent> : <ThinkingIndicator label={step} />}\n</Message>',
    },
    {
      id: "labels",
      title: "Words that follow the work",
      text: 'Say what really happens, in a few words: "Reading 3 pages". It has no bar and no words of its own that would claim a progress it can\'t know. Labels may come as fast as they like: one is shown for at least 600 ms, those in between are left out, and the last one always stays.',
    },
    {
      id: "people",
      title: "In a chat between people",
      text: 'With `showLabel={false}` only the dots are there. Pass the `label` all the same: "Mara is typing" is what a screen reader says.',
    },
  ],
  props: [{ component: "ThinkingIndicator", rows: { ...indicator, className: classNameRow } }],
  variants: {
    axes: {
      variant: ["shimmer", "dots", "pulse", "spinner"],
      size: ["sm", "md"],
      detail: [false, true],
      onStop: [false, true],
    },
  },
  keyboard: [{ keys: "Enter, Space", action: "On Stop: stops the work." }],
  accessibility:
    "The words are a status, so a screen reader hears a new label, at most one in five seconds. The seconds that pass aren't announced, but can be read, in words. What moves is hidden from it. When the line goes while the focus is on Stop, the focus moves on to what follows it.",
  motion:
    "A new label fades in where the old one fades out, in 200 ms. With reduced motion it takes its place at once, the words have one muted colour, and the dots and the orb stand still.",
} as const satisfies Item;

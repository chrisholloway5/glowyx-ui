import type {
  ReasoningContentOwnProps,
  ReasoningLabels,
  ReasoningOwnProps,
  ReasoningTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ReasoningOwnProps> = {
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    default: '"done"',
    description:
      "How far the thinking is. The first three say that it goes on. After an error it says the same as when it was stopped.",
  },
  startedAt: {
    type: "Date | number | string | null",
    description:
      "When it began: a Date, milliseconds or an ISO text with its zone. The seconds then count along.",
  },
  endedAt: {
    type: "Date | number | string | null",
    description: "When it ended.",
  },
  duration: {
    type: "number | null",
    description:
      "How long it took, in milliseconds, for one from history. It is taken before the two moments.",
  },
  variant: {
    type: '"line" | "card"',
    default: '"line"',
    description: "A line without a frame, or a card.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text: 13px or 14px.",
  },
  autoOpen: {
    type: '"while-running" | "never"',
    default: '"never"',
    description:
      "Whether it opens as the thinking begins and folds a second after it has ended, unless somebody has used it.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open, when you hold that state yourself. Use it with onOpenChange.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: 'Whether it is open at first. With autoOpen="while-running" it is while it runs.',
  },
  onOpenChange: {
    type: "(open: boolean, details: Collapsible.Root.ChangeEventDetails) => void",
    description:
      'Called when it opens or closes. details.reason is "none" when it did so by itself, and details.cancel() keeps it as it was.',
  },
  labels: {
    type: "Partial<ReasoningLabels>",
    description: "The words, for another language: see Labels.",
  },
};

const trigger: PropDocs<ReasoningTriggerOwnProps> = {
  icon: {
    type: "ReactNode",
    default: "a spark",
    description: "The icon before the words. null shows none.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the time.",
  },
  children: {
    type: "ReactNode",
    description:
      "Your own words, such as a title that the model gave its thoughts. The time then stands behind them.",
  },
};

const content: PropDocs<ReasoningContentOwnProps> = {
  maxHeight: {
    type: "number | string",
    default: '"16rem"',
    description:
      "How high it gets while the thinking goes on: a small window that follows the last words. A number counts in px.",
  },
};

const labels: PropDocs<ReasoningLabels> = {
  thinking: { type: "string", default: '"Thinking"', description: "While it goes on." },
  done: {
    type: "(time: string | null) => string",
    default: '"Thought for 12s", "Thought about it"',
    description:
      "Afterwards. The time is null where nobody knows it, or where it was less than a second.",
  },
  stopped: {
    type: "string",
    default: '"Stopped thinking"',
    description: "When it was stopped or has failed.",
  },
};

export default {
  kind: "component",
  id: "reasoning",
  title: "Reasoning",
  description: "The assistant's thinking, folded away under one line that says how long it took.",
  category: "ai",
  keywords: [
    "thinking",
    "chain of thought",
    "thought process",
    "extended thinking",
    "reasoning model",
    "disclosure",
  ],
  imports: ["Reasoning", "ReasoningContent", "ReasoningTrigger"],
  usage:
    "export function Thoughts() {\n  return (\n    <Reasoning duration={12_000}>\n      <ReasoningTrigger />\n      <ReasoningContent>The 9:30 boat gives them five hours on the island.</ReasoningContent>\n    </Reasoning>\n  );\n}",
  examples: [
    "reasoning-basic",
    "reasoning-while-running",
    "reasoning-from-history",
    "reasoning-without-text",
    "reasoning-own-words",
  ],
  exampleTitles: {
    "reasoning-basic": "Folded, with its time",
    "reasoning-while-running": "Opens as it thinks, and folds after it",
    "reasoning-from-history": "Several from history, and one that was stopped",
    "reasoning-without-text": "Only how long it took",
    "reasoning-own-words": "A card with words of your own",
  },
  notes: [
    {
      id: "by-itself",
      title: "When it opens and folds by itself",
      text: 'With `autoOpen="while-running"` people see the thoughts as they come, and a second after the last one they are folded away. Whoever opens or closes it, scrolls up in it, presses into it or brings the focus there decides for good: it then stays as it is, whatever the `status` does. Where it stands above the view as it folds, the view moves along, so that the text one reads stays where it is.',
      code: '<Reasoning\n  autoOpen="while-running"\n  status={part.status}\n  startedAt={part.startedAt}\n  endedAt={part.endedAt}\n>\n  <ReasoningTrigger />\n  <ReasoningContent>{part.text}</ReasoningContent>\n</Reasoning>',
    },
    {
      id: "window",
      title: "While the thoughts come",
      text: "They stand in a window of 16rem that follows the last words and fades out at its top. When the thinking ends, an open window stays as high as it is, or everything below it would jump. Whoever opens it later finds the whole text without a window.",
    },
    {
      id: "without-text",
      title: "A model that keeps its thoughts to itself",
      text: "Leave the ReasoningContent out, or empty. The line then says how long it took, without an arrow, and is no button. As soon as the first words come it is one.",
    },
  ],
  props: [
    {
      component: "Reasoning",
      rows: root,
      inherits: {
        text: "Also takes every prop of",
        label: "Base UI's Collapsible.Root",
        href: baseUi("collapsible"),
      },
    },
    { component: "ReasoningTrigger", rows: trigger },
    {
      component: "ReasoningContent",
      rows: content,
      inherits: {
        text: "Also takes every prop of",
        label: "Base UI's Collapsible.Panel",
        href: baseUi("collapsible"),
      },
    },
    { component: "Labels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["line", "card"],
      size: ["sm", "md"],
      status: ["running", "done", "stopped"],
      open: [false, true],
    },
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the line: opens or folds the thoughts." },
    {
      keys: "Tab",
      action: "Goes to the line, and into the window when there is more in it than shows.",
    },
  ],
  accessibility:
    "The line is a button that says whether it is open. The seconds change without being read, and once it has ended its name holds the time in words. The thoughts are a group with that name, so that nobody takes them for the answer, and they aren't read aloud as they come.",
  motion:
    "The words shimmer while it thinks. The thoughts unfold in 150 ms, and where nobody sees them they fold at once. With reduced motion all of it stands still.",
  variables: [
    {
      name: "--glowyx-reasoning-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a `card`.",
    },
  ],
} as const satisfies Item;

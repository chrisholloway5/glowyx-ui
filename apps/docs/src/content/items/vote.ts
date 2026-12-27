import type { VoteLabels, VoteOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const vote: PropDocs<VoteOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: "What a vote is for. In a list it differs for each: Vote for: shared calendar.",
  },
  value: {
    type: "1 | -1 | 0",
    description: "The visitor's vote as your server has it: 1 is up, -1 down, 0 none.",
  },
  defaultValue: {
    type: "1 | -1 | 0",
    default: "0",
    description: "The visitor's vote at the start, when you don't hold it yourself.",
  },
  count: {
    type: "number | null",
    description:
      "The sum as your server has it, the vote in value included. A new vote moves it at once. Without a count no number shows.",
  },
  defaultCount: {
    type: "number",
    description:
      "The sum at the start, which then goes along with the votes. With defaultValue it has that vote in it.",
  },
  onValueChange: {
    type: "(value: 1 | -1 | 0) => unknown",
    description:
      "Saves the vote. Return a promise, and a rejected one takes the vote back with a message.",
  },
  down: {
    type: "boolean",
    default: "false",
    description: "Whether people can also vote against it.",
  },
  layout: {
    type: '"stacked" | "row"',
    default: '"stacked"',
    description: "The number below the arrow, or beside it.",
  },
  variant: {
    type: '"outline" | "ghost" | "soft"',
    default: '"outline"',
    description: "A line around it, nothing, or a grey fill.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high in a row, and in the same steps when stacked.",
  },
  icon: { type: '"arrow" | "thumb"', default: '"arrow"', description: "What is drawn." },
  hideCount: {
    type: '"until-voted" | "always"',
    description:
      "Shows no sum until the visitor has voted, so that the votes of others don't sway them, or never.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    default: '{ notation: "compact" }',
    description: "How the sum is written. 1,234 is 1.2K.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the sum. Default: the visitor's.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the sum and the visitor's own vote without buttons.",
  },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  reason: {
    type: "ReactNode",
    description:
      "Why the visitor can't vote, such as Sign in to vote. A press then shows this and doesn't vote.",
  },
  labels: {
    type: "Partial<VoteLabels>",
    description: "The words, for another language. They are in a table of their own.",
  },
};

const labels: PropDocs<VoteLabels> = {
  up: { type: "string", default: '"Vote up"', description: "Names the button up, with down." },
  down: { type: "string", default: '"Vote down"', description: "Names the button down." },
  votes: {
    type: "(count: number, written: string) => string",
    default: '"42 votes"',
    description: "The sum in words, for screen readers.",
  },
  hidden: {
    type: "string",
    default: '"the votes show once you have voted"',
    description: 'Read in place of the sum, with hideCount="until-voted".',
  },
  votedUp: {
    type: "string",
    default: '"you voted up"',
    description: "Read after the sum where there are no buttons.",
  },
  votedDown: { type: "string", default: '"you voted down"', description: "The same for down." },
  failed: {
    type: "string | ((error: unknown) => string)",
    default: '"Your vote was not saved. Try again."',
    description: "Shown and read when a promise was rejected. A function gets what was thrown.",
  },
};

export default {
  kind: "component",
  id: "vote",
  title: "Vote",
  description: "Votes up, or up and down, with their sum, for ideas, answers and comments.",
  category: "data-display",
  keywords: ["upvote", "downvote", "roadmap", "feature request", "score", "thumbs up", "helpful"],
  imports: ["Vote"],
  usage: `<Vote label="Vote for: shared calendar" defaultCount={42} />`,
  examples: ["vote-idea", "vote-answer", "vote-comment", "vote-sign-in", "vote-refused"],
  exampleTitles: {
    "vote-idea": "Ideas on a roadmap",
    "vote-answer": "Up and down on an answer",
    "vote-comment": "Thumbs below a comment",
    "vote-sign-in": "A button that says why it can't",
    "vote-refused": "When the server says no",
  },
  props: [
    { component: "Vote", rows: vote, inherits: renderNote("div") },
    { component: "VoteLabels", rows: labels },
  ],
  variants: {
    axes: {
      layout: ["stacked", "row"],
      variant: ["outline", "ghost", "soft"],
      size: ["sm", "md", "lg"],
      direction: ["up", "up-and-down"],
      state: ["none", "up", "down", "read-only", "disabled"],
    },
    except: [{ when: { direction: ["up"], state: ["down"] }, why: "Down needs both directions." }],
  },
  notes: [
    {
      id: "count",
      title: "count or defaultCount",
      text: "With `defaultCount` and `defaultValue` it counts by itself: give it the sum and the vote that you loaded. Take `count` and `value` where the numbers change while people watch, both from your server. Until your server has the new vote, it shows with both all the same, and it is never counted twice.",
      code: "// It counts\n<Vote defaultCount={idea.votes} defaultValue={idea.mine} onValueChange={save} />\n\n// Your server does\n<Vote count={idea.votes} value={idea.mine} onValueChange={save} />",
    },
    {
      id: "saving",
      title: "Saving",
      text: "Return a promise from `onValueChange`: when it is rejected, the vote and the sum go back and a message says so. `fetch` doesn't reject for an error of the server, so check `ok` and throw. While a request runs, only the last of further presses is kept, and from up to down is one request with -1. If you hold `value` and return no promise, set it at once, or the vote goes back.",
    },
    {
      id: "order",
      title: "Sort on the next load",
      text: "In a list that is sorted by votes, keep the order while somebody votes in it, and sort when the page loads next. Otherwise the ideas change places under the finger, and the next press counts for another one.",
    },
    {
      id: "reason",
      title: "Say why not",
      text: "Nobody learns from a dimmed button what they could do about it. With `reason` it can be pressed and shows your text in a popover, in which a link to sign in has its place too. It doesn't vote then, also without `disabled`.",
    },
    {
      id: "other-pieces",
      title: "Other pieces that count",
      text: "For a heart or a star take Like Button, for a set of small pictures Reactions, and for a question with several answers Poll.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "To the button, or to each of the two." },
    {
      keys: "Enter or Space",
      action: "Votes, or takes the vote back. With a reason it shows that.",
    },
    { keys: "Escape", action: "Closes the reason or the message." },
  ],
  accessibility:
    "One toggle button, named by the label and the sum, or with down a group with the label's name and two of them. A long sum is told in full. The new sum isn't announced, since the person made it, but a vote that wasn't saved is. What is chosen is a filled arrow as well as a colour. Every button is 24px or more in all sizes.",
  motion:
    "The arrow fills in 150 ms, and a thumb leans back and comes forward. With reduced motion both change at once. The number changes without a movement and keeps its width.",
  size: {
    limit: 3400,
    why: "The vote that shows before it is saved, the short sum with its whole, and the reason and the failure in popovers are one button.",
  },
  variables: [
    {
      name: "--glowyx-vote-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
    },
    {
      name: "--glowyx-vote-fill",
      type: "color",
      default: "var(--primary)",
      description: "The edge and the tint after a vote for it.",
    },
  ],
} as const satisfies Item;

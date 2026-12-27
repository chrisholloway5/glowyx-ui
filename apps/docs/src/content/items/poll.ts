import type {
  PollChoice,
  PollLabels,
  PollOptionOwnProps,
  PollOwnProps,
  PollResult,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PollOwnProps> = {
  options: {
    type: "PollChoice[]",
    description:
      "The answers, in the order they should stand in. Votes never change it. See the table below. Required.",
  },
  question: {
    type: "ReactNode",
    description: "The question. Leave it out when a PollQuestion among the children has it.",
  },
  value: {
    type: "string[]",
    description: "The ids of what the reader has voted for. An empty list is no vote yet.",
  },
  defaultValue: {
    type: "string[]",
    default: "[]",
    description: "The same at the start, when the poll keeps it itself.",
  },
  onValueChange: {
    type: "(value: string[]) => void",
    description: "Called with a vote once it has got through.",
  },
  onVote: {
    type: "(ids: string[]) => void | Promise<void>",
    description:
      "Sends a vote. While its promise runs the button is busy. When it is rejected the choice stays, and the reader can try again.",
  },
  multiple: {
    type: "boolean | number",
    default: "false",
    description: "Lets people choose several answers, or at most so many.",
  },
  total: {
    type: "number",
    description:
      "How many people took part. With several answers to choose from, the shares are shares of them. Without it they are shares of the votes.",
  },
  results: {
    type: '"after-voting" | "always" | "after-closing"',
    default: '"after-voting"',
    description: "When the results show.",
  },
  closed: { type: "boolean", default: "false", description: "Nobody can vote any more." },
  closesAt: {
    type: "string | number | Date",
    description:
      "When it closes by itself: an ISO text with its zone, milliseconds or a Date. Check the time on your server too.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, so that a poll that has run out is closed in its HTML already.",
  },
  canChange: { type: "boolean", default: "true", description: "Whether a vote can be changed." },
  onAddOption: {
    type: "(text: string) => void | Promise<void>",
    description:
      "Adds a field for an answer of one's own. Put the answer in options; a promise keeps the button busy until then. When it is rejected the text stays, with a message.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nobody can vote now, for a reader who has to sign in first.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 32 or 40px." },
  surface: {
    type: '"plain" | "card"',
    default: '"plain"',
    description: "On the page as it is, or on a card.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "How numbers and times are written. Default: the reader's own language.",
  },
  labels: {
    type: "Partial<PollLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
  children: {
    type: "ReactNode",
    default: "the question, the answers and the footer",
    description: "The parts, to put something among them or to change their order.",
  },
};

const choice: PropDocs<PollChoice> = {
  id: { type: "string", description: "Names the answer for value and onVote. Required." },
  label: { type: "string", description: "The answer in words. Required." },
  votes: {
    type: "number",
    description: "How many chose it, the reader among them once the vote is in value.",
  },
  media: { type: "ReactNode", description: "A picture or an icon of 40px before the words." },
};

const labels: PropDocs<PollLabels> = {
  vote: { type: "string", default: '"Vote"', description: "The button." },
  retry: {
    type: "string",
    default: '"Try again"',
    description: "The button after a vote that didn't get through.",
  },
  failed: {
    type: "string",
    default: '"Your vote didn\'t get through."',
    description: "Stands beside that button.",
  },
  change: {
    type: "string",
    default: '"Change my vote"',
    description: "The button that brings the choice back.",
  },
  voted: {
    type: "(answers: string) => string",
    default: '"Voted for Thursday"',
    description: "Said to screen readers after a vote.",
  },
  result: {
    type: "(result: PollResult) => string",
    default: '"41%, 34 votes, your vote"',
    description: "What a screen reader hears after an answer once the results show.",
  },
  own: {
    type: "string",
    default: '"your vote"',
    description: "What it hears after the reader's own answer while the results are kept back.",
  },
  people: {
    type: "(count: number, written: string) => string",
    default: '"84 people"',
    description: "How many took part. written is the number as the reader writes it.",
  },
  votes: {
    type: "(count: number, written: string) => string",
    default: '"84 votes"',
    description: "The same with several answers and without a total.",
  },
  empty: { type: "string", default: '"No votes yet"', description: "Stands there without votes." },
  closes: {
    type: "(time: ReactNode) => ReactNode",
    default: '"Closes in 3 hours"',
    description: "When it closes. time counts down by itself.",
  },
  closed: {
    type: "string",
    default: '"Closed"',
    description: "Stands in the footer, and is said when the poll closes while it is open.",
  },
  waiting: {
    type: "string",
    default: '"Results when the poll closes"',
    description: "Stands there after a vote while the results are kept back.",
  },
  limit: {
    type: "(max: number | null) => string",
    default: '"Choose up to 2"',
    description: "Above the answers when several may be chosen. max is null without a limit.",
  },
  full: {
    type: "(max: number) => string",
    default: '"That makes 2. Take one back to choose another."',
    description: "Stands there when no more may be chosen.",
  },
  several: {
    type: "string",
    default: '"Several answers were possible"',
    description: "Stands there once the results show.",
  },
  newOption: {
    type: "string",
    default: '"Another answer"',
    description: "The field for an answer of one's own.",
  },
  addOption: { type: "string", default: '"Add"', description: "The button beside it." },
  addFailed: {
    type: "string",
    default: '"Your answer didn\'t get through."',
    description: "Stands below them when the promise of onAddOption is rejected.",
  },
};

const result: PropDocs<PollResult> = {
  label: { type: "string", description: "The answer." },
  share: { type: "string", description: 'Its share, written out: "41%".' },
  votes: { type: "number", description: "How many chose it." },
  own: { type: "boolean", description: "Whether the reader chose it." },
};

const optionProps: PropDocs<PollOptionOwnProps> = {
  value: { type: "string", description: "The id of the answer in options. Required." },
  children: { type: "ReactNode", description: "What stands in place of the answer's words." },
};

export default {
  kind: "component",
  id: "poll",
  title: "Poll",
  description: "A question with a few answers to choose from and what others chose.",
  category: "data-display",
  keywords: ["vote", "survey", "voting", "results", "quiz", "questionnaire"],
  imports: ["Poll"],
  usage:
    'export function MeetingDay() {\n  return (\n    <Poll\n      question="Which day suits you?"\n      options={[\n        { id: "wed", label: "Wednesday", votes: 18 },\n        { id: "thu", label: "Thursday", votes: 34 },\n      ]}\n    />\n  );\n}',
  examples: ["poll-basic", "poll-several", "poll-closing", "poll-pictures"],
  exampleTitles: {
    "poll-several": "Several answers, and one of your own",
    "poll-closing": "Closes while one looks",
    "poll-pictures": "Pictures, and results from the start",
  },
  notes: [
    {
      id: "sending",
      title: "Sending a vote",
      text: "Choosing an answer doesn't vote yet, so nobody votes by touching the list while scrolling. `onVote` sends the vote. It counts at once in the numbers on the page, and is taken off again as soon as new numbers arrive in `options`, which have it in them.",
      code: '<Poll\n  question="Which day suits you?"\n  options={days}\n  defaultValue={myVote}\n  onVote={(ids) => saveVote(ids)}\n/>',
    },
    {
      id: "parts",
      title: "Something among the parts",
      text: "As children, the parts can be put in another order or have something between them. `PollFooter` shows what you put in it at its end.",
      code: "<Poll options={days}>\n  <PollQuestion render={<h2 />}>Which day suits you?</PollQuestion>\n  <p>We meet in the library.</p>\n  <PollOptions />\n  <PollFooter>Asked by Mina</PollFooter>\n</Poll>",
    },
    {
      id: "shares",
      title: "How the shares are worked out",
      text: "With one answer each, the shares are rounded so that they add up to 100. With several answers and a `total` they are shares of the people, and add up to more.",
    },
  ],
  size: {
    limit: 4800,
    why: "It is a form and its results in one, with votes that count at once and several answers.",
  },
  props: [
    { component: "Poll", rows: props, inherits: renderNote("div") },
    { component: "PollChoice", rows: choice },
    { component: "PollOption", rows: optionProps },
    { component: "Poll labels", rows: labels },
    { component: "PollResult", rows: result },
  ],
  variants: {
    axes: {
      surface: ["plain", "card"],
      size: ["sm", "md"],
      answers: ["one", "several"],
      state: ["choosing", "voted", "closed", "no-votes", "failed"],
    },
    except: [
      {
        when: { state: ["failed"], answers: ["several"] },
        why: "The message is the same with one answer.",
      },
      {
        when: { state: ["failed"], size: ["sm"] },
        why: "The footer has one size.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the answers, and then to the button." },
    { keys: "Arrow keys", action: "Choose another answer, when only one may be chosen." },
    { keys: "Space", action: "Chooses an answer or takes it back, and presses the button." },
  ],
  accessibility:
    'The answers are a group of radio buttons or checkboxes named by the question. The results are a list, and a screen reader hears "Thursday, 41%, 34 votes, your vote"; the bars are hidden from it. After a vote the focus goes to that list and "Voted for Thursday" is said. A poll that closes while it is open says so once. When no more answers may be chosen, the reason stands above them. Votes of others move the bars without a word.',
  motion:
    "After a vote the bars grow in half a second, and the rows keep their height. With reduced motion the bars are there at once.",
  variables: [
    {
      name: "--glowyx-poll-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of an answer.",
      part: "poll-option",
    },
    {
      name: "--glowyx-poll-height",
      default: "2.5rem",
      description: "The least height of an answer.",
      part: "poll-option",
    },
    {
      name: "--glowyx-poll-gap",
      default: "0.5rem",
      description: "The space between two answers.",
      part: ["radio-group", "poll-results"],
    },
    {
      name: "--glowyx-poll-fill",
      type: "color",
      default: "var(--primary)",
      description: "The tint that shows an answer's share. The one in front has more of it.",
      part: "poll-bar",
    },
  ],
} as const satisfies Item;

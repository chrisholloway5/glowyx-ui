import type { TwoPersonReleaseOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<TwoPersonReleaseOwnProps> = {
  change: {
    type: "{ id, title, maker: { id, name, src? }, at, reason?, expiresAt?, fields: { name, label, before, after }[] }",
    description:
      "The change that waits. src is a picture of the maker. An empty before or after is written as a word.",
  },
  self: { type: "string", description: "Who looks at it: the id of a person." },
  canRelease: {
    type: "boolean",
    default: "true",
    description: "Whether that person may release it, if they didn't make it.",
  },
  state: {
    type: '"waiting" | "released" | "refused" | "withdrawn" | "expired"',
    default: '"waiting"',
    description: "Where it stands. Past expiresAt, a waiting one counts as expired.",
  },
  decidedBy: {
    type: "{ name: string; at: string | number | Date; note?: string }",
    description: "Who ended the wait, when, and what they wrote.",
  },
  onRelease: {
    type: "(note: string) => unknown",
    description:
      "Shows Release, and runs with the note. A promise keeps the buttons busy; if it rejects, its message shows.",
  },
  onRefuse: {
    type: "(reason: string) => unknown",
    description: "Shows Refuse, and runs with the reason.",
  },
  onWithdraw: { type: "() => unknown", description: "Shows Withdraw to the maker." },
  children: {
    type: "ReactNode",
    description: "More than a list of fields, such as a DiffViewer, below them.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The text and the buttons." },
  locale: { type: "Intl.LocalesArgument", description: "The language of the times." },
  timeZone: { type: "string", description: "Whose day it is." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its page says how long ago already.",
  },
  labels: {
    type: "Partial<TwoPersonReleaseLabels>",
    description:
      "The words, for another language: madeBy, runsOut, state, decidedBy, field, before, after, changes, empty, release, refuse, withdraw, own, notAllowed, reasonMissing and failed.",
  },
  decisionLabels: {
    type: "Partial<DecisionBoxLabels>",
    description: "The other words of the box with the buttons, such as addNote, reason and send.",
  },
};

export default {
  kind: "component",
  id: "two-person-release",
  title: "Two Person Release",
  description: "A change by one person waits until a second one releases it, in plain sight.",
  category: "feedback",
  keywords: [
    "four eyes principle",
    "dual control",
    "second approval",
    "maker checker",
    "release a change",
    "pending change",
  ],
  imports: ["TwoPersonRelease"],
  clientUsage: true,
  usage:
    'const change = {\n  id: "price",\n  title: "Raise the price",\n  maker: { id: "mara", name: "Mara" },\n  at: "2026-05-02T09:00:00Z",\n  fields: [{ name: "price", label: "Price", before: "12", after: "14" }],\n};\n\nexport function Change() {\n  return <TwoPersonRelease change={change} self="ben" onRelease={(note) => console.log(note)} />;\n}',
  examples: [
    "two-person-release-basic",
    "two-person-release-own-change",
    "two-person-release-withdrawn",
  ],
  exampleTitles: {
    "two-person-release-own-change": "Your own change",
    "two-person-release-withdrawn": "After it was withdrawn",
  },
  notes: [
    {
      id: "enforce",
      title: "The rule is your server's",
      text: "That the maker and the releaser differ is shown here and has to be enforced on your server, as has who may release and whether the time has run out. Send the values you are about to use.",
    },
    {
      id: "state",
      title: "What happens next",
      text: "Give the new state once your server has it. Until then it says what was done here. One change at a time: give another id and it begins anew.",
    },
  ],
  props: [
    {
      component: "TwoPersonRelease",
      rows: ownProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      state: ["waiting", "released", "refused", "withdrawn", "expired"],
      size: ["md", "sm", "lg"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to Release, Refuse or Withdraw." },
    { keys: "Enter, Space", action: "Presses the button with the focus." },
    { keys: "Escape", action: "In the reason that is open: closes it without sending." },
  ],
  accessibility:
    "A section named by the title. The changes are a table with Before and After as column heads, and a list in a narrow place. The state is an icon and a word. The maker gets a sentence instead of a disabled button. When the buttons go while somebody is on them, the focus goes to the state, which is said to everybody else.",
} as const satisfies Item;

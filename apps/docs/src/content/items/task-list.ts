import type {
  TaskListGroupOwnProps,
  TaskListGroupProps,
  TaskListItemData,
  TaskListItemOwnProps,
  TaskListItemProps,
  TaskListLabels,
  TaskListOwnProps,
  TaskListProps,
  TaskListSummaryOwnProps,
  TaskListSummaryProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const list: PropDocs<TaskListOwnProps & Pick<TaskListProps, "children" | "className">> = {
  items: {
    type: "readonly TaskListItemData[]",
    description: "The parts, as data.",
  },
  children: {
    type: "ReactNode",
    description:
      "Or the parts as TaskListItems, alone or in TaskListGroups, and a TaskListSummary. Data follows after them.",
  },
  variant: {
    type: '"lines" | "cards"',
    default: '"lines"',
    description: "Hairlines between the parts, or each group on a card.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Titles of 14 or 16px." },
  numbered: {
    type: "boolean",
    default: "false",
    description:
      "Numbers the parts, through all groups. Leave it out where people can do them in any order.",
  },
  labels: {
    type: "Partial<TaskListLabels>",
    description: "The words for the states and the summary.",
  },
  className: classNameRow,
};

const data: PropDocs<TaskListItemData> = {
  id: { type: "string", required: true, description: "Tells the parts apart." },
  title: {
    type: "ReactNode",
    required: true,
    description: "What it is called, and the name of the link.",
  },
  href: { type: "string", description: "Where it leads." },
  hint: { type: "ReactNode", description: "A line about it." },
  status: { type: "TaskListStatus | string", default: '"todo"', description: "How far it is." },
  reason: {
    type: "ReactNode",
    description: "Why it can't begin yet, or what is wrong with it.",
  },
};

const group: PropDocs<TaskListGroupOwnProps & Pick<TaskListGroupProps, "children" | "className">> =
  {
    heading: {
      type: "ReactNode",
      required: true,
      description: "What its parts have in common. It names their list.",
    },
    headingLevel: {
      type: "2 | 3 | 4 | 5 | 6",
      default: "2",
      description: "The level of the heading in the page.",
    },
    children: {
      type: "ReactNode",
      description: "TaskListItems. Without any the group isn't there, nor its heading.",
    },
    className: classNameRow,
  };

const item: PropDocs<TaskListItemOwnProps & Pick<TaskListItemProps, "className">> = {
  title: {
    type: "ReactNode",
    required: true,
    description: "What it is called, and the name of the link.",
  },
  href: {
    type: "string",
    description: "Where it leads. Without an address, and while it is blocked, it is text.",
  },
  hint: {
    type: "ReactNode",
    description: "A line about it, such as what people need for it.",
  },
  status: {
    type: '"todo" | "started" | "done" | "waiting" | "blocked" | "error" | string',
    default: '"todo"',
    description:
      "How far it is. waiting is for somebody else, blocked for another part of the list. Any other word is shown as it is.",
  },
  reason: {
    type: "ReactNode",
    description:
      "Why a blocked part can't begin yet, or what is wrong with one that has a problem.",
  },
  render: {
    ...renderRow,
    description: "Your router's link, for the link in it. The row itself is always an li.",
  },
  className: classNameRow,
};

const summary: PropDocs<TaskListSummaryOwnProps & Pick<TaskListSummaryProps, "className">> = {
  done: {
    type: "number",
    description: "How many parts are done. By default it counts the parts of its TaskList.",
  },
  total: {
    type: "number",
    description: "How many there are. By default all of them, also those that wait.",
  },
  className: classNameRow,
};

const labels: PropDocs<TaskListLabels> = {
  todo: { type: "string", default: '"To do"', description: "Nothing is there yet." },
  started: { type: "string", default: '"Started"', description: "Some of it is there." },
  done: { type: "string", default: '"Done"', description: "All of it is there." },
  waiting: { type: "string", default: '"Waiting"', description: "Somebody else has to act." },
  blocked: { type: "string", default: '"Not yet"', description: "Another part comes first." },
  error: { type: "string", default: '"Problem"', description: "Something in it is wrong." },
  summary: {
    type: "(done: number, total: number) => string",
    default: "3 of 7 parts done",
    description: "What a TaskListSummary says.",
  },
};

export default {
  kind: "component",
  id: "task-list",
  title: "Task List",
  description: "The parts of a long application, each a link with its state, done in any order.",
  category: "navigation",
  keywords: ["application", "sections", "form overview", "to do", "status", "hub", "checklist"],
  imports: ["TaskList", "TaskListGroup", "TaskListItem", "TaskListSummary"],
  usage:
    '<TaskList>\n  <TaskListSummary />\n  <TaskListGroup heading="About you">\n    <TaskListItem title="Contact details" href="/apply/contact" status="done" />\n    <TaskListItem title="Your training" href="/apply/training" status="started" />\n  </TaskListGroup>\n  <TaskListGroup heading="Your project">\n    <TaskListItem title="Costs" href="/apply/costs" hint="In euros, without tax" />\n  </TaskListGroup>\n</TaskList>',
  examples: ["task-list-basic", "task-list-groups", "task-list-blocked", "task-list-router"],
  exampleTitles: {
    "task-list-groups": "Groups and a summary",
    "task-list-blocked": "A part that waits for another",
    "task-list-router": "With your router's link",
  },
  notes: [
    {
      id: "any-order",
      title: "In any order",
      text: "People fill in long papers over several days, in the order in which they find what they need. For steps in a fixed order take a Stepper or a Wizard, for the first days with a new account a Setup Checklist, and for work that a machine does Process Steps.",
    },
    {
      id: "states",
      title: "The states are your app's",
      text: "The list stores nothing. What is done stays a link, because people go back to change it. A state that it doesn't know, such as a new one from your server, is shown in the words it came with.",
    },
    {
      id: "count",
      title: "What the summary counts",
      text: "It counts the `TaskListItem`s written in the list, in its groups and in `items`. Parts drawn by a component of your own it can't see: tell it `done` and `total`.",
    },
  ],
  props: [
    { component: "TaskList", rows: list, inherits: renderNote("div") },
    { component: "TaskListItemData", rows: data },
    {
      component: "TaskListGroup",
      rows: group,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
    {
      component: "TaskListItem",
      rows: item,
      inherits: {
        text: "Also takes the props of an li element. See",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/li",
      },
    },
    { component: "TaskListSummary", rows: summary, inherits: renderNote("div") },
    { component: "TaskListLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["lines", "cards"],
      size: ["sm", "md"],
      state: ["todo", "started", "done", "waiting", "blocked", "error"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes from part to part. A blocked one is text and is passed over." },
    { keys: "Enter", action: "Opens the part." },
  ],
  accessibility:
    "Lists under real headings, and each list has the name of its heading. A link is called by its title alone; its state, its hint and the reason describe it, so they are read as one goes from link to link. The state is always a word with a mark beside it, never a colour alone. The count is text too. A press anywhere on a row follows its link, and a row is at least 48px high. States change while people are on another page, so nothing is announced.",
  motion: "A row lights up under the pointer over 150 ms. With reduced motion it does so at once.",
} as const satisfies Item;

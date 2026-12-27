import type { QueryBuilderOwnProps, QueryGroupOwnProps, QueryRuleOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<QueryBuilderOwnProps> = {
  fields: {
    type: "QueryField[]",
    required: true,
    description:
      "What rules can be about: { id, label, kind }, with options for a choice. The same as for Filter Bar and testQuery.",
  },
  value: {
    type: "QueryNode",
    description:
      "The rules: { id, combinator, rules }, plain JSON. Use with onValueChange to control them.",
  },
  defaultValue: {
    type: "QueryNode",
    default: "no rules",
    description: "The rules at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: QueryNode) => void",
    description: "Called with all rules at each change, also while one of them isn't finished.",
  },
  maxDepth: {
    type: "number",
    default: "3",
    description: "How many groups can stand in each other, with the outermost. 1 has no groups.",
  },
  allowNot: {
    type: "boolean",
    default: "false",
    description: 'Offers "None of these" and "Not all of these" too.',
  },
  sortable: {
    type: "boolean",
    default: "false",
    description: 'Puts "Move up" and "Move down" into the menus.',
  },
  validate: {
    type: '"submit" | "always" | "never"',
    default: '"submit"',
    description:
      "When a rule without its value is marked: as its form is sent, which the browser then holds back; at once; or never.",
  },
  look: {
    type: '"boxes" | "lines"',
    default: '"boxes"',
    description: "Tints the groups, or draws only the line at their start.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields: 32 or 40px.",
  },
  sentence: {
    type: "boolean",
    default: "true",
    description: "Whether all of it stands below in words.",
  },
  name: {
    type: "string",
    description: "The name in a form's data. The rules are sent as JSON.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the rules as text.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether it is out of use. Nothing is sent then.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "For the numbers and days in the sentence.",
  },
  words: {
    type: "QueryWords",
    description: "The operators and the sentence, for another language, as for queryToText.",
  },
  labels: {
    type: "Partial<QueryBuilderLabels>",
    description: "All other words, for another language, such as all, any, addRule and unfinished.",
  },
  children: {
    type: "ReactNode",
    default: "<QueryGroup />",
    description: "What draws the rules, for a rule with something of yours in it.",
  },
};

const groupProps: PropDocs<QueryGroupOwnProps> = {
  node: {
    type: "QueryNode",
    default: "the outermost group",
    description: "The group. Those inside it draw themselves.",
  },
  children: {
    type: "(rule: QueryCondition) => ReactNode",
    description: "Draws a rule, in this group and in those inside. Without it, a QueryRule.",
  },
};

const ruleProps: PropDocs<QueryRuleOwnProps> = {
  rule: {
    type: "QueryCondition",
    required: true,
    description: "The rule, as QueryGroup gives it.",
  },
  children: {
    type: "ReactNode",
    description: "Something of yours below its fields, such as how many records it lets through.",
  },
};

export default {
  kind: "component",
  id: "query-builder",
  title: "Query Builder",
  description: "Builds conditions with all, any and nested groups, for segments and rules.",
  category: "forms",
  keywords: [
    "rule builder",
    "condition builder",
    "segment",
    "filter builder",
    "and or",
    "nested conditions",
    "audience",
    "automation rules",
  ],
  imports: ["QueryBuilder"],
  usage:
    'export function Segment() {\n  return (\n    <QueryBuilder\n      name="segment"\n      fields={[\n        { id: "country", label: "Country", kind: "text" },\n        { id: "orders", label: "Orders", kind: "number" },\n        { id: "joined", label: "Joined", kind: "date" },\n      ]}\n    />\n  );\n}',
  examples: [
    "query-builder-basic",
    "query-builder-nested",
    "query-builder-matches",
    "query-builder-saved",
    "query-builder-counts",
  ],
  exampleTitles: {
    "query-builder-basic": "Customers of a segment",
    "query-builder-nested": "Groups in groups",
    "query-builder-matches": "The number of matches",
    "query-builder-saved": "An old rule on a field that is gone",
    "query-builder-counts": "Something of yours in each rule",
  },
  notes: [
    {
      id: "one-word",
      title: "One word for a group",
      text: 'There is no "and" or "or" between two rules, because mixed on one level nobody knows which comes first. A group says once what it asks of its rules: all of these, or any of these. For both together, put a group into a group. A new group begins with the other word.',
    },
    {
      id: "value",
      title: "What comes out",
      text: "The value is plain JSON: a group has an `id`, a `combinator` and `rules`, and a rule has an `id`, a `field`, an `operator` and a `value`. Save it as it is. `testQuery` says whether a record matches, in the browser and on a server, and `queryToText` writes the sentence.",
      code: 'const segment = {\n  id: "root",\n  combinator: "and",\n  rules: [{ id: "rule-1", field: "orders", operator: "more", value: 5 }],\n};\n\nconst members = customers.filter((customer) => testQuery(segment, customer, fields));',
    },
    {
      id: "server",
      title: "On a server",
      text: "The rules come from people. Look each field and each operator up in a list of your own, and pass the values as parameters of the query. Never build SQL by joining these texts.",
      code: 'const columns = { orders: "order_count", country: "country_code" };\nconst signs = { is: "=", more: ">", less: "<" };\n\nfunction toSql(rule, values) {\n  if (!Object.hasOwn(columns, rule.field) || !Object.hasOwn(signs, rule.operator)) {\n    throw new Error("Unknown rule");\n  }\n  values.push(rule.value);\n  return [columns[rule.field], signs[rule.operator], "?"].join(" ");\n}',
    },
    {
      id: "unfinished",
      title: "Rules that aren't finished",
      text: "A rule without a value counts as no rule: `testQuery` leaves it out, so a list doesn't go empty while somebody types. In a form its value is required. The browser holds the form back and all such rules are marked. An editor of your own has to do that itself.",
    },
    {
      id: "changes",
      title: "Another field",
      text: "The operator and the value stay where they still mean something. If not, they come back when the field is changed back before anything else is typed.",
    },
    {
      id: "gone",
      title: "Fields that are gone",
      text: "A saved rule may be about a field that you have since removed. It stays, can be read and says that it doesn't count, until somebody gives it another field or takes it out. An operator or an option that is gone stays in its list in the same way.",
    },
    {
      id: "editor",
      title: "Your own editor",
      text: "A text has an Input, a number a Number Field, a day the browser's date field and a choice a Select with several options. For anything else, such as Date Picker or a search among thousands of customers, give the field an `editor`.",
      code: 'const joined: QueryField = {\n  id: "joined",\n  label: "Joined",\n  kind: "date",\n  editor: ({ value, onValueChange }) => (\n    <MyDatePicker value={value} onChange={onValueChange} />\n  ),\n};',
    },
    {
      id: "which",
      title: "Query Builder or Filter Bar",
      text: "Filter Bar is for looking around in a table: a few filters in one row that all have to be met. Query Builder is for a rule that is saved and has a name, such as a segment, an alert or an automation.",
    },
  ],
  props: [
    { component: "QueryBuilder", rows: rootProps, inherits: renderNote("div") },
    { component: "QueryGroup", rows: groupProps, inherits: renderNote("div") },
    { component: "QueryRule", rows: ruleProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      look: ["boxes", "lines"],
      depth: ["flat", "nested"],
      state: ["default", "empty", "unfinished", "read-only", "disabled"],
    },
    except: [
      {
        when: { depth: ["nested"], state: ["empty", "unfinished"] },
        why: "Without a rule there are no groups, and a rule that isn't finished looks the same in any of them.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab, Shift + Tab", action: "Move through the fields, buttons and menus." },
    { keys: "Arrow Up, Arrow Down", action: "In a list, choose another entry." },
    { keys: "Enter or Space", action: "On the menu of a rule or a group, opens it." },
  ],
  accessibility:
    'Each group is a group with a name, "Group 2, any of these, 3 rules", so that it is heard and not only seen where one begins. Every control says which rule it belongs to: "Operator of rule 2". After adding, the focus is in the new rule. After removing it is in the next one, or on the button that adds another. The sentence is announced a second after the last change. The colour of a line only repeats the word.',
  motion: "Nothing moves by itself. The menus and the lists of options open as Menu and Select do.",
  size: {
    limit: 6_000,
    why: "Groups in groups with their menus, a control for each kind of value, and a focus that finds its place after every change.",
  },
} as const satisfies Item;

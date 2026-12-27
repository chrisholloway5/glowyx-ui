import type { RightsTableOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RightsTableOwnProps> = {
  roles: {
    type: "{ id: string; label: string; detail?: string; above?: string; fixed?: string }[]",
    default: "[]",
    description:
      "The columns. above is the role it takes from; fixed says why a role can't be changed.",
  },
  groups: {
    type: "{ id: string; label: string; rights: RightsItem[] }[]",
    default: "[]",
    description:
      "The rows. A right is { id, label, hint?, states?, needs? }: states [] means not possible, needs names rights switched on with it. They stay on when the needed one is switched off.",
  },
  value: {
    type: "Record<roleId, Record<rightId, RightState>>",
    description: 'What is chosen: "allow", "own", "deny" or "inherit". A missing one is inherit.',
  },
  defaultValue: { type: "RightsValue", default: "{}", description: "What is chosen at first." },
  onValueChange: {
    type: "(value, { role, right, state, also }) => void",
    description: "Runs when somebody chooses. also lists the rights switched on with it.",
  },
  saved: {
    type: "RightsValue",
    description:
      "What is stored. Differences are marked and counted, and can be shown alone. Give it the new rights only once your server has taken them.",
  },
  search: { type: "boolean", default: "true", description: "A field that searches the rights." },
  size: { type: '"sm" | "md"', default: '"md"', description: "Icons alone, or with a word." },
  readOnly: { type: "boolean", default: "false", description: "Shows without changing." },
  disabled: { type: "boolean", default: "false", description: "Takes the cells out of use." },
  labels: {
    type: "Partial<RightsTableLabels>",
    description:
      "The words, for another language: table, right, role, search, onlyChanged, unsaved, nothingFound, nothingChanged, allow, own, deny, inherit, notPossible, cell, from, notGiven, changed, also and roleChanged.",
  },
};

export default {
  kind: "component",
  id: "rights-table",
  title: "Rights Table",
  description: "Who may do what: roles across, rights down, and what changed before it is saved.",
  category: "forms",
  keywords: [
    "permission matrix",
    "roles and permissions",
    "access control table",
    "role editor",
    "who can do what",
  ],
  imports: ["RightsTable"],
  usage:
    'export function Rights() {\n  return (\n    <RightsTable\n      roles={[{ id: "member", label: "Member" }]}\n      groups={[{ id: "plans", label: "Plans", rights: [{ id: "see", label: "See plans" }] }]}\n    />\n  );\n}',
  examples: [
    "rights-table-basic",
    "rights-table-inherited-rights",
    "rights-table-own-records",
    "rights-table-review",
  ],
  exampleTitles: {
    "rights-table-inherited-rights": "Roles that take from each other",
    "rights-table-own-records": "Only one's own, and not possible",
    "rights-table-review": "See the changes before saving",
  },
  notes: [
    {
      id: "server",
      title: "It protects nothing",
      text: "The table shows and collects rights. Your server has to refuse what a person may not do, and to work out inherited rights itself.",
    },
    {
      id: "plain",
      title: "Only on and off?",
      text: "For plain ticks use Preference Matrix.",
    },
  ],
  props: [{ component: "RightsTable", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["md", "sm"] } },
  keyboard: [
    { keys: "Tab", action: "Reaches one cell, and leaves the table with the next press." },
    { keys: "Arrow keys", action: "Move between the cells." },
    { keys: "Enter, Space", action: "Take the next state the cell allows." },
    {
      keys: "Context menu key, Shift + F10",
      action: "Offers all states of the cell, and says what the role above would give.",
    },
  ],
  accessibility:
    "A table with row and column headings. Each cell is one button that says the role, the right, the state and where it comes from. States differ by icon and word, not by colour alone, and a right that a role denies is not said like one that nobody gives. On a narrow box one role shows at a time, chosen above, with the number of its changes.",
} as const satisfies Item;

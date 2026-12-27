import type { PeoplePickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<PeoplePickerOwnProps> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: PickerPerson[]; cursor?: string | null }>",
    required: true,
    description: "Asks your directory for the people and teams that fit the query, page by page.",
  },
  knownPeople: {
    type: "readonly PickerPerson[]",
    description: "People whose ids stand in value already, so that their names are there at once.",
  },
  multiple: { type: "boolean", default: "false", description: "Whether several can be chosen." },
  value: {
    type: "string | null, or readonly string[] with multiple",
    description: "The id of who is chosen, null for nobody.",
  },
  defaultValue: {
    type: "string | null, or readonly string[] with multiple",
    description: "Who is chosen to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value, details: PeoplePickerDetails) => void",
    description:
      "Called with the new ids. details holds the people and the reason, and cancel() refuses it.",
  },
  self: { type: "PickerPerson", description: "The one who is using it: a row Me chooses them." },
  recent: {
    type: "readonly PickerPerson[]",
    description: "Those chosen lately, shown first before anybody types. The app keeps them.",
  },
  teams: {
    type: '"open" | "whole" | "both"',
    default: '"both"',
    description: "A team opens into its people, is taken whole, or both: Enter takes, Right opens.",
  },
  max: { type: "number", description: "How many can be chosen at most." },
  locale: { type: "string", description: "The language of the days. By default the browser's." },
  labels: { type: "Partial<PeoplePickerLabels>", description: "The words, English by default." },
  disabled: { type: "boolean", default: "false", description: "Whether it is out of use." },
  readOnly: { type: "boolean", default: "false", description: "Whether the choice is fixed." },
  required: { type: "boolean", default: "false", description: "Whether something must be chosen." },
  placeholder: { type: "string", description: "What shows while nobody is chosen." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  delay: {
    type: "number",
    default: "250",
    description: "How long the typing has to pause before a request goes out, in milliseconds.",
  },
  name: { type: "string", description: "The name in a form, which gets one id for each person." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what load threw. Without it, that goes to the console.",
  },
  open: { type: "boolean", description: "Whether the list is open. Use with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the list opens or closes.",
  },
  container: containerRow("the list"),
};

export default {
  kind: "component",
  id: "people-picker",
  title: "People Picker",
  description:
    "Finds colleagues by name, team or role, shows who is away, and adds you in one press.",
  category: "forms",
  keywords: [
    "user picker",
    "assignee",
    "member select",
    "mentions",
    "directory search",
    "invitees",
  ],
  imports: ["PeoplePicker", "Field", "FieldLabel"],
  clientUsage: true,
  usage:
    'export function Assignee() {\n  return (\n    <Field>\n      <FieldLabel>Assignee</FieldLabel>\n      <PeoplePicker\n        name="assignee"\n        load={async ({ query, cursor, signal }) => {\n          const search = new URLSearchParams({ query, cursor: cursor ?? "" });\n          const answer = await fetch("/api/people?" + search, { signal });\n          if (!answer.ok) throw new Error("The people could not be loaded");\n          return answer.json();\n        }}\n      />\n    </Field>\n  );\n}',
  examples: [
    "people-picker-basic",
    "people-picker-several",
    "people-picker-teams",
    "people-picker-guests",
  ],
  exampleTitles: {
    "people-picker-several": "Several people",
    "people-picker-teams": "Teams",
    "people-picker-guests": "Guests and absence",
  },
  notes: [
    {
      id: "value",
      title: "Ids, not people",
      text: "The value is one id or a list of them, which is what a form submits. The people come along in `details.people`. A form that edits something often has only the ids: give the people in `knownPeople`, or the field shows the id until a search brings the name.",
    },
    {
      id: "lately",
      title: "Chosen lately and yourself",
      text: "The picker stores nothing. Keep those chosen lately in your app and pass them as `recent`, and pass the signed-in person as `self`.",
    },
    {
      id: "order",
      title: "Teams, and what stands first",
      text: "A press on a team takes all of it, and a press on its arrow opens it. With `multiple`, those chosen already stand first when the list opens, each by itself, also those from a team. In their team they stand once more. Somebody who is chosen beside a team they are in counts once for `max`.",
    },
    {
      id: "rights",
      title: "What it leaves to you",
      text: "It doesn't sign anyone in, send invitations or give rights. Your `load` decides who may be seen.",
    },
  ],
  props: [
    {
      component: "PeoplePicker",
      rows,
      inherits: {
        text: "Every other prop goes to the input; className styles the field. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], choice: ["single", "multiple"] } },
  keyboard: [
    { keys: "Typing", action: "Opens the list and searches after a short pause." },
    { keys: "Arrow Down or Arrow Up", action: "Moves between the options." },
    {
      keys: "Enter",
      action: "Chooses the highlighted option. While a search runs, it does nothing.",
    },
    { keys: "Arrow Right", action: "Opens a team. Right to left, Arrow Left does." },
    { keys: "Arrow Left", action: "Closes the team. Right to left, Arrow Right does." },
    { keys: "Backspace", action: "In the empty field, goes to the last chip; again, removes it." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "A combobox with a list. An option reads name, role, away and guest as one name, and a team also says whether it is open. Adding, removing, opening a team and the number of results are said once. Give the field a FieldLabel or an aria-label.",
  motion: "The list fades in as every popup does; with reduced motion it appears at once.",
} as const satisfies Item;

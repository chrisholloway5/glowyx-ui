import type { ConditionalFieldsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ConditionalFieldsOwnProps> & PropDocs<{ className: string }> = {
  when: {
    type: "boolean",
    description: "Whether the questions are asked, when you keep the answer yourself.",
  },
  name: {
    type: "string",
    description: "In place of when: the name of the control in the same form that decides.",
  },
  is: {
    type: "string | readonly string[] | ((value, all) => boolean)",
    description:
      "With name: the answer that asks for more. One value, any of a list, or a function of the value and of all values of a group. Default: any answer at all, or a ticked checkbox.",
  },
  defaultShown: {
    type: "boolean",
    default: "false",
    description:
      "With name: whether the questions show in the server's HTML, where nobody can read the form.",
  },
  children: { type: "ReactNode", description: "The further questions." },
  keepValues: {
    type: "boolean",
    default: "true",
    description:
      "Keeps what was typed while the questions are hidden. With false they start again each time.",
  },
  submitHidden: {
    type: "boolean",
    default: "false",
    description: "Sends the answers with the form while they are hidden too.",
  },
  variant: {
    type: '"line" | "indented" | "plain"',
    default: '"line"',
    description:
      "Indented to the label of a radio button or checkbox, behind a line or without one, or like any other field.",
  },
  focusFirst: {
    type: "boolean",
    default: "false",
    description:
      "Moves the focus into the first question when a button has brought them. After a radio button, a checkbox or a field the focus always stays.",
  },
  shownLabel: {
    type: "string",
    default: '"More questions below"',
    description: "What screen readers say when questions appear.",
  },
  className: classNameRow,
};

export default {
  kind: "component",
  id: "conditional-fields",
  title: "Conditional Fields",
  description: "Shows further questions when an answer asks for them, and forgets them otherwise.",
  category: "forms",
  keywords: ["dependent fields", "show and hide fields", "dynamic form", "follow-up question"],
  imports: ["Checkbox", "ConditionalFields", "Field", "FieldLabel", "Form", "Input"],
  usage:
    'export function Delivery() {\n  return (\n    <Form>\n      <Field name="gift">\n        <FieldLabel>\n          <Checkbox /> It is a gift\n        </FieldLabel>\n      </Field>\n      <ConditionalFields name="gift">\n        <Field name="card">\n          <FieldLabel>What shall the card say?</FieldLabel>\n          <Input required />\n        </Field>\n      </ConditionalFields>\n    </Form>\n  );\n}',
  examples: [
    "conditional-fields-radio",
    "conditional-fields-checkbox",
    "conditional-fields-nested",
    "conditional-fields-watch",
  ],
  exampleTitles: {
    "conditional-fields-radio": "After a radio button",
    "conditional-fields-checkbox": "After a checkbox",
    "conditional-fields-nested": "A question within a question",
    "conditional-fields-watch": "By the name of a control",
  },
  notes: [
    {
      id: "hidden",
      title: "What hidden means",
      text: "Hidden questions aren't checked, aren't sent and can't be reached by Tab, so a required field that nobody sees never holds a form back. They stay mounted, and what was typed comes back with the answer. `submitHidden` sends the answers all the same. `required` still doesn't count then, but a Field's own `validate` does.",
    },
    {
      id: "state-or-name",
      title: "With state or without",
      text: "Pass `when` if you know the answer already. With `name` it reads the control of that name in the same form, so that no state is needed: a text, a select, a checkbox, a radio group, or a component of this library. It follows a reset too. A question that is itself hidden counts as unanswered.",
      code: '<ConditionalFields name="age" is={(value) => value !== "" && Number(value) < 18}>\n  …\n</ConditionalFields>',
    },
    {
      id: "errors",
      title: "Errors from a server",
      text: "When an error comes for a question that is hidden, the questions open whatever the answer says, and stay open until the answer changes. The focus goes to the wrong field.",
    },
  ],
  props: [{ component: "ConditionalFields", rows }],
  variants: {
    axes: {
      variant: ["line", "indented", "plain"],
      content: ["one field", "several fields"],
    },
  },
  accessibility:
    "Put it right after the question that decides, so that the new ones come next in reading and with Tab. The focus stays on the answer, and a short message says that more follows. Radio buttons and checkboxes get no aria-expanded, which isn't allowed on them. ref, className and every other prop go to the fieldset around the questions, which is no group to a screen reader: for one with a name, put a Fieldset in it.",
  motion:
    "The questions open over 150 ms with a light fade, and nothing moves on the first paint. With reduced motion they are there at once.",
  variables: [
    {
      name: "--glowyx-conditional-fields-indent",
      default: "1.5rem",
      description: "How far the fields stand in, with a line before them or without.",
      part: "conditional-fields-body",
    },
    {
      name: "--glowyx-conditional-fields-gap",
      default: "1rem",
      description: "The space between the fields.",
      part: "conditional-fields-body",
    },
  ],
} as const satisfies Item;

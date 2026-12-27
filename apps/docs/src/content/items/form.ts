import type { FormProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const formProps = {
  onFormSubmit: {
    type: "(values, eventDetails) => void",
    description:
      "Called on submit once every Field is right, with the values by the name of each Field. The browser doesn't send the form itself.",
  },
  errors: {
    type: "Record<string, string | string[]>",
    description: "Messages from a server, each under the name of the Field it belongs to.",
  },
  validationMode: {
    type: '"onSubmit" | "onBlur" | "onChange"',
    default: '"onSubmit"',
    description:
      "When its Fields first check their constraints. A Field's own validationMode wins over this one. In onBlur an error can move the submit button from under a click, so leave room for it.",
  },
  actionsRef: {
    type: "RefObject<{ validate: (name?) => void } | null>",
    description: "Checks every Field from code, or only the one with that name.",
  },
} satisfies Partial<PropDocs<FormProps>>;

export default {
  kind: "component",
  id: "form",
  title: "Form",
  description: "A form that shows the error of every wrong field on submit and focuses the first.",
  category: "forms",
  keywords: [
    "validation",
    "contact form",
    "submit",
    "server errors",
    "error summary",
    "server action",
  ],
  imports: ["Button", "Field", "FieldError", "FieldLabel", "Form", "Input"],
  clientUsage: true,
  usage:
    'export function SignUp() {\n  return (\n    <Form onFormSubmit={(values) => console.log(values.email)}>\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldError>Enter your email address.</FieldError>\n      </Field>\n      <Button type="submit">Sign up</Button>\n    </Form>\n  );\n}',
  examples: ["form-basic", "form-server-errors", "form-reset", "form-react-action"],
  notes: [
    {
      id: "validation",
      title: "Checking on submit",
      text: 'On submit, each Field checks its constraints, such as `required` or `type="email"`, and its `validate` function. While one fails, nothing is sent: every wrong Field shows its FieldError, and the first wrong control gets the focus. After that a Field checks again at each change. A FieldError with no text of its own shows the browser\'s message, or what `validate` returns. The submit button needs `type="submit"`, because a Button is `type="button"` unless you say so. All this runs in the browser once the page has loaded, so check the values on your server too.',
    },
    {
      id: "values",
      title: "Reading the values",
      text: "`onFormSubmit` gets the values by the `name` of each Field, in the type its control holds: a number from Number Field, true or false from Checkbox. To let the browser or a React action send the form instead, leave `onFormSubmit` out. `onSubmit` runs only once every Field is right, too.",
    },
    {
      id: "server-errors",
      title: "Errors from a server",
      text: "When the reply comes, set `errors` to a new object with a message under the `name` of each wrong Field. The first of them gets the focus, so a screen reader reads its message. Don't clear `errors` when you submit: the focus moves only at the first change after a submit. A message goes away by itself once its Field changes, and until then the form isn't sent again. One about a value that was changed while the server still answered shows too, but doesn't hold the form back. Don't set `invalid` on the Field for this: the error would show, but nothing would announce it, and the form can't be sent until you take `invalid` off. A message that belongs to no Field isn't shown: put that one in an Alert.",
    },
    {
      id: "own-messages",
      title: "Your own wording and a server's",
      text: "A server's message shows only in a FieldError with no text and no `match`. Text inside a FieldError takes the place of the server's, and one with `match` never shows for a server's error. To have your own wording as well, return it from the Field's `validate` and leave out `required`, whose message is the browser's: one empty FieldError then shows both. Pass `aria-required` to the control in its place.",
    },
    {
      id: "reset",
      title: "Resetting the form",
      text: "A reset button puts the values back but leaves the errors, and a server's error goes on blocking the form. To clear them as well, put the Fields in a `Fragment` with a `key`, and in `onReset` set `errors` to `{}` and change the `key`. The Reset example does that. Keep the button out of the `Fragment`, and don't put the `key` on the Form: the button would be replaced and lose the focus. Once the form has been submitted, its Fields go on being checked at each change, after a reset too. Don't do this in a form with a React action, which React resets after each action.",
    },
    {
      id: "react-actions",
      title: "React 19 form actions",
      text: "Give Form your action in its `action` prop, and what the action found wrong in its `errors` prop. After an action React puts the form back to its defaults, whether it saved or not. Return the values with the errors and pass them as the new `defaultValue` of each control (`defaultChecked` for a Checkbox or Switch), or what the person typed is gone. For some controls, such as Checkbox and Select, Base UI then warns in development that a default changed. You can ignore that here: the control starts again from the new one.",
    },
    {
      id: "shadcn-form",
      title: "If you have shadcn/ui's Form",
      text: "Its `form.tsx` wraps react-hook-form and shares this one's file name, so the CLI asks before it replaces yours. To keep yours, say no and import Form from `@base-ui/react/form` where you need this one: Field works in it the same way. What is missing is the spacing between the Fields, and the live region that says an error when the focus is in the wrong control already. With a React action, a server's error on a Radio Group or Checkbox Group that had an answer is lost too.",
    },
  ],
  props: [{ component: "Form", rows: formProps, inherits: everyPropOf("form", "Base UI Form") }],
  // It lays out its fields and has no look of its own.
  variants: null,
  accessibility:
    "When a submit fails, a screen reader reads the first wrong control with its error, because the focus moves there. When the focus is there already, as after Enter in that field, a live region says the error. The other errors are read with their controls. The browser's own messages stay off.",
  variables: [
    {
      name: "--glowyx-form-gap",
      default: "var(--glowyx-gap-group, 1.5rem)",
      description: "Between the fields.",
    },
  ],
} as const satisfies Item;

import type { UseFormSubmitOptions, UseFormSubmitReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFormSubmitOptions> = {
  onDone: {
    type: "(data: Data | undefined, values: Values) => void",
    description: "Called after each success, with the reply's data and the values that were sent.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called with what the action threw: no network, a 500, a mistake in the code. Without it, the error goes to the console.",
  },
  offlineMessage: {
    type: "string",
    default:
      '"That didn\'t work. Check your connection and try again. What you entered is still here."',
    description: "The message when no answer came, or a refusal that gives no reason.",
  },
  holdOnSuccess: {
    type: "boolean",
    default: "false",
    description:
      "Keeps pending after a success, for a form that leads to another page: nobody can press again while that page loads. It ends when somebody comes back to the form.",
  },
};

const rows: PropDocs<UseFormSubmitReturn> = {
  submit: {
    type: "(values: Values) => void",
    description: "Sends the values, for Form's onFormSubmit. Does nothing while pending.",
  },
  pending: {
    type: "boolean",
    description: "true until the reply is there. For Button's loading.",
  },
  errors: {
    type: "Record<string, string>",
    description:
      "What is wrong with single fields, for Form's errors. A new object with each reply, so that Form moves the focus each time.",
  },
  message: {
    type: "string | null",
    description: "What is wrong with the whole. null during a request and without a refusal.",
  },
  retryAt: {
    type: "number | null",
    description:
      "When it may be tried again, as a time stamp for useDeadline. null without a limit.",
  },
  done: {
    type: "boolean",
    description: "true after a success, until the next submit or reset.",
  },
  reset: {
    type: "() => void",
    description:
      "Drops the request under way and what the last one said. The fields keep their values.",
  },
};

export default {
  kind: "hook",
  id: "use-form-submit",
  title: "useFormSubmit",
  description: "Sends a form once, keeps its state and sorts the reply into field and form errors.",
  category: "hooks",
  keywords: [
    "submit a form",
    "server errors",
    "double submit",
    "server action",
    "rate limit",
    "loading button",
  ],
  imports: ["Button", "Field", "FieldError", "FieldLabel", "Form", "Input", "useFormSubmit"],
  usage:
    'export function Invite() {\n  const { submit, pending, errors, message } = useFormSubmit(async (values: { email: string }) => {\n    const reply = await fetch("/api/invite", { method: "POST", body: JSON.stringify(values) });\n    if (reply.ok) return { ok: true };\n    if (reply.status === 422) return { ok: false, errors: await reply.json() };\n    throw new Error("The server answered " + reply.status);\n  });\n\n  return (\n    <Form errors={errors} onFormSubmit={submit}>\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldError />\n      </Field>\n      <p role="alert">{message}</p>\n      <Button type="submit" loading={pending}>Invite</Button>\n    </Form>\n  );\n}',
  clientUsage: true,
  examples: [
    "use-form-submit-sign-in",
    "use-form-submit-react-action",
    "use-form-submit-rate-limited",
  ],
  exampleTitles: {
    "use-form-submit-sign-in": "Wrong fields and a refusal",
    "use-form-submit-react-action": "Around a server action",
    "use-form-submit-rate-limited": "Too many tries",
  },
  notes: [
    {
      id: "reply",
      title: "What the action answers",
      text: "The action gets the form's values and answers with a `FormResult`. Nothing in return is a success. `errors` go to the fields by their `name`, `message` is about the whole, and `retryAfter` is in seconds, as servers say it. `canceled` changes nothing. What it throws becomes the `offlineMessage`, and the error itself goes to `onError`.",
      code: "type FormResult<Data = unknown> =\n  | { ok: true; data?: Data }\n  | {\n      ok: false;\n      errors?: Record<string, string>;\n      message?: string;\n      retryAfter?: number;\n      stepUp?: boolean;\n      canceled?: boolean;\n    };",
    },
    {
      id: "react-actions",
      title: "Server actions and React's own",
      text: "Pass `submit` to `onFormSubmit` and call the action inside, as the second example does. Given to the form's `action`, React empties the fields after every reply, also after one with errors. Let a server action return a result instead of calling `redirect`, which reaches the browser as an error, and go on in `onDone`.",
    },
    {
      id: "client",
      title: "A library's client",
      text: "Most clients give back an error instead of throwing it. Three lines make a `FormResult` of it.",
      code: "const { submit } = useFormSubmit(async (values: Credentials) => {\n  const { error } = await auth.signIn(values);\n  return error ? { ok: false, message: error.message } : { ok: true };\n});",
    },
    {
      id: "another-page",
      title: "A form that leads to another page",
      text: "With `holdOnSuccess` the button stays busy until the next page is there. Read where to go with `safeReturnPath`, which refuses addresses of other sites, and check it on the server too if the redirect is made there. `withReturnPath` puts the page somebody is on into the link to signing in.",
      code: 'const next = new URLSearchParams(location.search).get("next");\nconst { submit } = useFormSubmit(signIn, {\n  holdOnSuccess: true,\n  onDone: () => location.assign(safeReturnPath(next, { fallback: "/home" })),\n});\n\n<a href={withReturnPath("/sign-in", "/orders?page=2")}>Sign in</a>',
    },
    {
      id: "refused-fields",
      title: "A refused field",
      text: "Form holds back a field with a server's error until its value changes. So put into `errors` only what a change of that field can mend, and everything else into `message`.",
    },
  ],
  signature:
    "useFormSubmit<Values, Data>(action: SubmitAction<Values, Data>, options?: UseFormSubmitOptions<Values, Data>): UseFormSubmitReturn<Values>",
  parameters: {
    action: {
      type: "(values: Values, { signal }) => Promise<FormResult<Data> | void>",
      description:
        "Sends the values. signal is aborted when the form is gone or reset, so pass it to fetch.",
    },
    "options.onDone": options.onDone,
    "options.onError": options.onError,
    "options.offlineMessage": options.offlineMessage,
    "options.holdOnSuccess": options.holdOnSuccess,
  },
  returns: {
    type: "UseFormSubmitReturn<Values>",
    description: "The state of the form, ready for Form and Button.",
    rows,
  },
  accessibility:
    'Keep an element with `role="alert"` in the page from the start and put `message` into it: one that arrives together with its text is often not read. The message goes away while a request is under way, so the same refusal is read again the next time. Form moves the focus to the first wrong field. Use Button\'s `loading` and not `disabled`, which would take the focus away.',
} as const satisfies Item;

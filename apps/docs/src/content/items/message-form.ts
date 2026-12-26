import type {
  MessageFormField,
  MessageFormFieldsOwnProps,
  MessageFormOwnProps,
  MessageFormSentOwnProps,
  UseMessageFormOptions,
  UseMessageFormReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const defaultState: PropRow = {
  type: '{ status?: "idle" | "pending" | "error" | "done", values?, errors?, message? }',
  description:
    "What your server said to a form that was sent without a script, with what was typed in values.",
};
const onSent: PropRow = {
  type: "(values: MessageFormValues) => void",
  description: "Runs once a message has arrived.",
};
const onError: PropRow = {
  type: "(error: unknown) => void",
  description: "Runs with what onSend threw. Without it, that goes to the console.",
};
const headingLevel: PropRow = {
  type: "2 | 3 | 4 | 5 | 6",
  default: "2",
  description: "The level of the answer's title as a heading.",
};

const fieldsRows: PropDocs<MessageFormFieldsOwnProps> = {
  fields: {
    type: "(MessageFormFieldName | MessageFormField)[]",
    default: '["name", "email", "message"]',
    description:
      'The fields in order: "name", "email", "phone", "company", "topic", "message", "files", or an object for one of your own. With topics, the default has "topic" before the message.',
  },
  topics: {
    type: "(string | { value, label?, disabled? })[]",
    description: 'What the field "topic" offers.',
  },
  maxMessage: {
    type: "number",
    default: "4000",
    description:
      "The most characters of the message. Near it they are counted. A longer text can be typed, and isn't sent.",
  },
  values: {
    type: "MessageFormValues",
    description: "What the fields hold, by their names, when you keep it yourself.",
  },
  defaultValues: {
    type: "MessageFormValues",
    description: "What they begin with, and go back to when the form is reset.",
  },
  onValuesChange: {
    type: "(values, { name? }) => void",
    description:
      "Runs at each change with everything that was typed, also in fields that have gone. name is that of the field, and isn't there when all of them change.",
  },
  controls: {
    type: "Record<string, ComponentType>",
    description:
      "Kinds of your own: any component that takes name, value and onValueChange. One with the name of a built-in kind takes its place. Keep the object outside of your component.",
  },
  layout: {
    type: '"pairs" | "stacked"',
    default: '"pairs"',
    description:
      "Two fields beside each other where they have 28rem, or one below the other. A field without a neighbour takes the row.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the controls and of the button: 32, 40 or 44px.",
  },
  labels: {
    type: "Partial<MessageFormLabels>",
    description:
      "The words, for another language: name, email, phone, company, topic, message, files, optional, choose, none, missing, invalid, tooLong, left, limit, sending, failed, offline, mail, subject, cut, sent, answer and again. missing is a function of a field's name and kind, left and limit are functions of a number of characters, mail and answer of an address.",
  },
};

const formRows: Omit<PropDocs<MessageFormOwnProps>, keyof MessageFormFieldsOwnProps> = {
  onSend: {
    type: "(values, { signal, formData }) => Promise<MessageFormAnswer>",
    description:
      "Sends the message. Resolve with nothing when it has arrived, or with { errors } by the names of the fields, or { message } about the whole. Without it the browser posts the form to action.",
  },
  onSent,
  onError,
  sendLabel: {
    type: "ReactNode",
    default: '"Send message"',
    description: "The words of the button. As a string they name the form too.",
  },
  reply: {
    type: "ReactNode",
    description:
      'What happens next, and when, such as "We answer within two working days." It stands at the button and in the answer.',
  },
  privacy: {
    type: "ReactNode",
    description:
      "What you do with what people write, with a link to your notice. It stands at the button.",
  },
  mailTo: {
    type: "string",
    description:
      "Your address. If sending fails, a link opens the visitor's mail program with the same text.",
  },
  keepDraft: {
    type: "string | false",
    default: "false",
    description:
      "Keeps what was typed under this name until the tab is closed, and has it back after a reload. Files are left out.",
  },
  trap: {
    type: "boolean",
    default: "false",
    description: "Puts a SpamTrap into the form. Your server judges formData with readSpamTrap.",
  },
  defaultState,
  sentDetails: {
    type: "ReactNode | ((values) => ReactNode)",
    description: "More in the answer, such as the text that was sent.",
  },
  headingLevel,
  children: {
    type: "ReactNode",
    description: "Stands between the fields and the button, such as Fields of your own.",
  },
};

const field: PropDocs<MessageFormField> = {
  name: {
    type: "string",
    description:
      "The key of its value, and its name in the form's data. With a name that the form knows, what you leave out is as the form has it.",
  },
  label: { type: "ReactNode", description: "Default: the form's word for it, or else its name." },
  kind: {
    type: "string",
    default: '"text"',
    description:
      '"text", "email", "tel", "url", "textarea", "select", "checkbox", "files", or a key of controls.',
  },
  description: {
    type: "ReactNode",
    description: "A hint below the control, such as what you need it for.",
  },
  placeholder: {
    type: "string",
    description: "An example in the field, or what a select says before an answer.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: 'It is true for "name", "email" and "message". All others say "(optional)".',
  },
  requiredMessage: {
    type: "string",
    description: "What to say when it is empty and mustn't be.",
  },
  options: {
    type: "(string | { value, label?, disabled? })[]",
    description: "For a select. A text is its own label.",
  },
  maxLength: {
    type: "number",
    description: "The most characters of a text. In a text area they are counted near the limit.",
  },
  autoComplete: {
    type: "string",
    description: 'What the browser may fill in, such as "given-name".',
  },
  span: {
    type: '1 | "full"',
    description:
      "Whether it takes the whole row beside pairs. Default: a text area, files and a checkbox do.",
  },
  props: {
    type: "Record<string, unknown>",
    description: 'More props for its control, such as { accept: "image/*" }.',
  },
};

const sent: PropDocs<MessageFormSentOwnProps> = {
  email: {
    type: "string",
    description: "The address the answer goes to. Without it that sentence isn't there.",
  },
  reply: { type: "ReactNode", description: "What happens next, and when." },
  onAgain: {
    type: "() => void",
    description: "Brings an empty form. Without it there is no button.",
  },
  focusOnMount: {
    type: "boolean",
    default: "false",
    description:
      "Moves the focus to the title once it is there, so that it is read out. For an answer that takes the place of a form.",
  },
  headingLevel,
  labels: {
    type: "Partial<MessageFormLabels>",
    description: "The words, for another language: sent, answer and again.",
  },
  children: {
    type: "ReactNode",
    description: "More under the sentences, such as the text that was sent.",
  },
};

const options: PropDocs<UseMessageFormOptions> = {
  defaultState,
  onSent,
  onError,
  failedMessage: {
    type: "string",
    default:
      '"Your message wasn\'t sent. Check your connection and try again. What you wrote is still here."',
    description: "The message when no answer came.",
  },
};

const state: PropDocs<UseMessageFormReturn> = {
  status: { type: '"idle" | "pending" | "error" | "done"', description: "Where it stands." },
  values: { type: "MessageFormValues", description: "What was sent last." },
  errors: {
    type: "Record<string, string>",
    description: "What is wrong with single fields, for Form's errors.",
  },
  message: {
    type: "string | null",
    description:
      "What is wrong with the whole, and errors for names that weren't sent. null while nothing is, and during a request.",
  },
  submit: {
    type: "(values, details?) => void",
    description:
      "Sends the values, for Form's onFormSubmit. It does nothing while a request is under way.",
  },
  reset: { type: "() => void", description: "Begins anew, and drops a request under way." },
};

export default {
  kind: "component",
  id: "message-form",
  title: "Message Form",
  description:
    "A contact form with its errors, its sending and its answer already thought through.",
  category: "forms",
  keywords: [
    "contact form",
    "contact us",
    "enquiry",
    "feedback form",
    "support request",
    "mailto",
    "get in touch",
  ],
  imports: ["MessageForm"],
  usage:
    'export function Contact() {\n  return (\n    <MessageForm\n      onSend={async (values) => {\n        const reply = await fetch("/api/contact", { method: "POST", body: JSON.stringify(values) });\n        if (!reply.ok) throw new Error("The server answered " + reply.status);\n      }}\n      reply="We answer within two working days."\n      mailTo="hello@example.com"\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "message-form-basic",
    "message-form-topics",
    "message-form-files",
    "message-form-server-errors",
    "message-form-draft",
    "message-form-own-layout",
  ],
  exampleTitles: {
    "message-form-basic": "Name, address and message",
    "message-form-topics": "A subject, and a question that depends on it",
    "message-form-files": "With pictures",
    "message-form-server-errors": "When something is wrong",
    "message-form-draft": "Text that survives a reload",
    "message-form-own-layout": "A layout of your own",
  },
  notes: [
    {
      id: "answer",
      title: "What to answer",
      text: "Return nothing once the message has arrived. Return `{ errors }` with the names of fields for what a change there can mend: each error stands at its field, and the focus goes to the first. Return `{ message }` for everything else, such as a limit. If your function throws, the form asks to check the connection. Whatever happens, the text stays.",
      code: 'async function send(values: MessageFormValues, { signal }: { signal: AbortSignal }) {\n  const reply = await fetch("/api/contact", { method: "POST", body: JSON.stringify(values), signal });\n  if (reply.status === 422) return { errors: await reply.json() };\n  if (reply.status === 429) return { message: "Too many messages. Try again in an hour." };\n  if (!reply.ok) throw new Error("The server answered " + reply.status);\n}',
    },
    {
      id: "mail",
      title: "When it can't be sent",
      text: "With `mailTo` the form offers what was typed as an email: a link opens the visitor's own mail program with the subject and the text filled in. Mail programs refuse a very long link, so a long text is cut and says so. The address can be read too, for people without such a program. Files don't go along.",
    },
    {
      id: "fields",
      title: "Which fields",
      text: "Ask for what you need to answer, and no more. The form knows seven fields by name, with their labels and with what a browser may fill in. An object with one of these names changes only what it says, such as a `description` of why you ask for a phone number. Any other name is a field of your own. Give new `fields` at any time: what was typed comes back with a field, and a field that has gone isn't sent.",
      code: '<MessageForm\n  fields={[\n    "email",\n    { name: "phone", description: "Only for questions about the delivery." },\n    { name: "team", label: "Team size", kind: "select", options: ["1–10", "11–50", "More"] },\n    "message",\n    { name: "terms", label: "I have read the terms.", kind: "checkbox", required: true },\n  ]}\n/>',
    },
    {
      id: "controls",
      title: "Other controls",
      text: "`controls` takes a component for a kind, and only then is it loaded. A phone field is a plain input, since a person reads the number: with `{ tel: PhoneInput }` it knows the countries. Files come through the browser's own field until you pass `{ files: FileUpload }`. In `onSend` they are in `values.files` and in `formData` either way.",
      code: "const controls = { tel: PhoneInput, files: FileUpload };\n\n<MessageForm controls={controls} />",
    },
    {
      id: "draft",
      title: "A draft",
      text: "`keepDraft` stores the text in this tab and puts it back after a reload without asking. It is gone once the message was sent, and when the tab is closed. To keep it for longer, use `useDraft` with `values` and `onValuesChange`, and ask before you fill it in: somebody else may sit at that computer by then.",
    },
    {
      id: "without-a-script",
      title: "Without a script",
      text: "Give the form an `action` as well. The browser then posts to it when the page has no script yet, and `onSend` takes over once it has. Let your server lead back to the page, and set `defaultState` there to what it has to say. What people type before the script is there stays.",
      code: '<MessageForm\n  action="/contact"\n  onSend={send}\n  defaultState={{ status: "done", values: { email: "ines@example.com" } }}\n/>',
    },
    {
      id: "robots",
      title: "Against robots",
      text: "With `trap` a Spam Trap is in the form. Send the `formData` of the second argument then, since the trap's fields aren't in the values, and judge it on your server with `readSpamTrap`. Check there too what is required and how long a text may be: a robot doesn't use this form.",
    },
  ],
  props: [
    {
      component: "MessageForm",
      rows: { ...formRows, ...fieldsRows },
      inherits: {
        text: "Also takes every prop but errors and onFormSubmit of",
        label: "Form",
        href: "/docs/components/form/",
      },
    },
    { component: "MessageFormField", rows: field },
    {
      component: "MessageFormFields",
      rows: { ...fieldsRows, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "MessageFormSent",
      rows: { ...sent, render: renderRow },
      inherits: renderNote("div"),
    },
    { component: "useMessageForm(onSend, options)", rows: options },
    { component: "What useMessageForm returns", rows: state },
  ],
  variants: {
    axes: {
      layout: ["pairs", "stacked"],
      state: ["idle", "errors", "sending", "failed", "sent"],
    },
    except: [
      {
        when: { layout: ["stacked"], state: ["sent"] },
        why: "The answer has no fields to lay out.",
      },
    ],
  },
  size: {
    limit: 6500,
    why: "The fields of a contact form with their words, the sending and all its outcomes, and the answer that takes the form's place.",
  },
  keyboard: [
    {
      keys: "Enter in a line of text",
      action: "Sends the form. In the message it begins a new line.",
    },
    { keys: "Tab", action: "Goes through the fields in their order, and then to the button." },
    {
      keys: "Enter or Space on Send another",
      action: "Brings an empty form, with the focus in its first field.",
    },
  ],
  accessibility:
    "Each field has a visible label, and names the kind of its answer for browsers that fill it in. A press on the button shows all errors at once and leads to the first wrong field. From the fourth error on, an Error Summary on top lists them with links. What may stay empty says so in its label. Characters are counted aloud only near the limit. While a message is on its way the button keeps the focus and its name, and a request that takes longer is announced. The answer is a heading that takes the focus, so it is read at once.",
  motion:
    "The answer has the room of the form, so nothing below it moves. Its tick is drawn once, and stands there at once with reduced motion. The button's spinner comes after 200 ms, so that a quick answer doesn't flicker.",
} as const satisfies Item;

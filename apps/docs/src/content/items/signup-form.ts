import type {
  SignupFormAnswer,
  SignupFormDoneOwnProps,
  SignupFormNoteOwnProps,
  SignupFormOwnProps,
  UseSignupFormOptions,
  UseSignupFormReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const defaultState: PropRow = {
  type: '{ status?: "idle" | "pending" | "error" | "confirm" | "done", email?: string, error?: string }',
  description:
    "The address to begin with, or what your server said to a form that was sent without a script.",
};
const onError: PropRow = {
  type: "(error: unknown) => void",
  description: "Runs with what onSubscribe threw. Without it, that goes to the console.",
};

const answer: PropDocs<SignupFormAnswer> = {
  confirm: {
    type: "boolean",
    description: "Whether a link in an email has to be pressed before the address counts.",
  },
  error: {
    type: "string",
    description:
      "Why it didn't work, in words for people to read. An empty text shows the form's own words.",
  },
};

const form: PropDocs<SignupFormOwnProps> = {
  onSubscribe: {
    type: "(values, { signal, formData }) => Promise<SignupFormAnswer>",
    description:
      "Sends the address in values.email. Resolve with nothing when all is done, with { confirm: true } when a link in an email has to be pressed first, or with { error } and a reason to read. Without it the browser posts the form to action.",
  },
  onError,
  label: { type: "ReactNode", default: '"Email address"', description: "Names the field." },
  labelVisible: {
    type: "boolean",
    description:
      'Shows the label. Hidden, it is still read. Default: true in the layout "stacked", else false.',
  },
  layout: {
    type: '"joined" | "row" | "stacked"',
    default: '"joined"',
    description:
      "One frame round field and button, the two side by side, or one under the other. The first two come apart where the form is narrower than 22rem.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "The height of field and button: 40 or 44px.",
  },
  buttonLabel: {
    type: "ReactNode",
    default: '"Subscribe"',
    description: "The words of the button. As a string they name the form too.",
  },
  placeholder: {
    type: "string",
    default: '"name@example.com"',
    description: "Shows what an address looks like.",
  },
  consent: {
    type: "ReactNode",
    default: "false",
    description:
      "A sentence to agree to. It becomes a box that has to be ticked, and never is beforehand.",
  },
  note: {
    type: "ReactNode",
    description: "One sentence on what comes and how often, right under the field.",
  },
  privacyHref: {
    type: "string",
    description: "The address of your privacy notice, for a link after the note.",
  },
  trap: {
    type: "boolean",
    default: "false",
    description: "Puts a SpamTrap into the form. Your server judges formData with readSpamTrap.",
  },
  fieldName: {
    type: "string",
    default: '"email"',
    description: "The name under which the address is sent, for a service that asks for another.",
  },
  defaultState,
  labels: {
    type: "Partial<SignupFormLabels>",
    description:
      "The other words: empty, invalid, consent, failed, confirm, done, wrong, edit and privacy. confirm and done are functions of the address.",
  },
  children: {
    type: "ReactNode",
    description:
      'A control in place of the input, such as an EmailField. It has a frame of its own, so that "joined" looks as "row" does.',
  },
};

const note: PropDocs<SignupFormNoteOwnProps> = {
  privacyHref: {
    type: "string",
    description: "The address of your privacy notice, for a link after the text.",
  },
  privacyLabel: { type: "string", default: '"Privacy"', description: "The words of that link." },
};

const done: PropDocs<SignupFormDoneOwnProps> = {
  status: {
    type: '"confirm" | "done"',
    default: '"confirm"',
    description: "Whether a link in an email has to be pressed first, or nothing is left to do.",
  },
  email: { type: "string", description: "The address that was sent." },
  onEdit: {
    type: "() => void",
    description: "Leads back to the field. Without it there is no button.",
  },
  focusOnMount: {
    type: "boolean",
    default: "false",
    description:
      "Moves the focus to the sentence once it is there, so that it is read out. For an answer that takes the place of a form.",
  },
  labels: {
    type: "Partial<SignupFormLabels>",
    description: "The words, for another language: confirm, done, wrong and edit.",
  },
};

const options: PropDocs<UseSignupFormOptions> = {
  defaultState,
  onError,
  failedMessage: {
    type: "string",
    default: '"That didn\'t work. Check your connection and try again."',
    description: "The error when no answer came.",
  },
};

const state: PropDocs<UseSignupFormReturn> = {
  status: {
    type: '"idle" | "pending" | "error" | "confirm" | "done"',
    description: "Where it stands.",
  },
  email: { type: "string", description: "The address that was sent last." },
  error: {
    type: "string | null",
    description: "What is wrong, in words. null while nothing is, and during a request.",
  },
  errors: {
    type: "Record<string, string>",
    description:
      "The same for Form's errors, if it is about the address. It leads the focus back to a Field named email.",
  },
  submit: {
    type: "(values, details?) => void",
    description:
      "Sends the values, for Form's onFormSubmit. It does nothing while a request is under way.",
  },
  edit: { type: "() => void", description: "Leads back from the answer to the field." },
};

export default {
  kind: "component",
  id: "signup-form",
  title: "Signup Form",
  description: "One email field and one button for newsletters, with an answer that helps.",
  category: "forms",
  keywords: [
    "newsletter",
    "subscribe",
    "email capture",
    "waitlist",
    "double opt-in",
    "mailing list",
    "email signup",
  ],
  imports: ["SignupForm"],
  usage:
    'export function Letter() {\n  return (\n    <SignupForm\n      note="One letter a month."\n      onSubscribe={async ({ email }) => {\n        await fetch("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) });\n        return { confirm: true };\n      }}\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "signup-form-joined",
    "signup-form-consent",
    "signup-form-confirm",
    "signup-form-narrow",
    "signup-form-own-layout",
  ],
  exampleTitles: {
    "signup-form-joined": "With a note",
    "signup-form-consent": "With a box to tick",
    "signup-form-confirm": "The answer after sending",
    "signup-form-narrow": "In a narrow column",
    "signup-form-own-layout": "A layout of your own",
  },
  notes: [
    {
      id: "answer",
      title: "What to answer",
      text: "Return `{ confirm: true }` when your server has sent an email with a link to press: the form says so and names the address, with a way back for a slip. Return nothing when all is done. Return `{ error }` with a reason that helps: it stands at the field, and the address stays. If your function throws, the form asks to check the connection.",
      code: 'async function subscribe({ email }: { email: string }) {\n  const reply = await fetch("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) });\n  if (reply.status === 422) return { error: "This address can\'t get mail." };\n  if (!reply.ok) throw new Error("The server answered " + reply.status);\n  return { confirm: true };\n}',
    },
    {
      id: "known",
      title: "An address you know already",
      text: 'Give the same answer as for a new one, and as fast. "You\'re already subscribed" tells a stranger who is on your list. Write it into the email instead, which only the owner of the address reads.',
    },
    {
      id: "without-a-script",
      title: "Without a script",
      text: "Give the form an `action` as well. The browser then posts to it when the page has no script yet, and `onSubscribe` takes over once it has. Let your server lead back to the page, and set `defaultState` there to what it has to say. For a mailing service, `action` alone is enough: `fieldName` is the name that it asks for.",
      code: '<SignupForm\n  action="/newsletter"\n  onSubscribe={subscribe}\n  defaultState={{ status: "confirm", email: "ines@example.com" }}\n/>',
    },
    {
      id: "robots",
      title: "Against robots",
      text: "With `trap` a Spam Trap is in the form. Send the `formData` of the second argument then, since the trap's fields aren't in the values, and judge it on your server with `readSpamTrap`. Limit the number of requests there too: a form like this can be used to fill somebody's mailbox.",
      code: 'async function subscribe(\n  values: { email: string },\n  { formData, signal }: { formData: FormData; signal: AbortSignal },\n) {\n  await fetch("/api/newsletter", { method: "POST", body: formData, signal });\n  return { confirm: true };\n}',
    },
    {
      id: "own-layout",
      title: "Other questions beside it",
      text: "For topics to choose from, or another order, build the form yourself on `useSignupForm`. It keeps the status and the address, sends once, and hands out the errors for `Form`. `SignupFormDone` is the answer, and `SignupFormNote` the small print.",
    },
  ],
  props: [
    {
      component: "SignupForm",
      rows: form,
      inherits: {
        text: "Also takes every prop but errors and onFormSubmit of",
        label: "Form",
        href: "/docs/components/form/",
      },
    },
    { component: "SignupFormAnswer", rows: answer },
    {
      component: "SignupFormNote",
      rows: { ...note, render: renderRow },
      inherits: { ...renderNote("div"), text: "Also takes any p attribute. More on render in" },
    },
    {
      component: "SignupFormDone",
      rows: { ...done, render: renderRow },
      inherits: renderNote("div"),
    },
    { component: "useSignupForm(onSubscribe, options)", rows: options },
    { component: "What useSignupForm returns", rows: state },
  ],
  variants: {
    axes: {
      layout: ["joined", "row", "stacked"],
      size: ["md", "lg"],
      state: ["idle", "error", "sending", "confirm", "done"],
    },
  },
  size: {
    limit: 3700,
    why: "The form in three layouts, one of them a frame that comes apart, with the answer that takes its place, the state behind both, and a look at the address of the privacy notice.",
  },
  keyboard: [
    {
      keys: "Enter in the field",
      action: "Sends the form. A second press while it waits does nothing.",
    },
    {
      keys: "Tab",
      action: "Goes from the field to the box to tick, if there is one, and to the button.",
    },
    { keys: "Enter or Space on Change it", action: "Brings the field back, with its text marked." },
  ],
  accessibility:
    "The form is named by its button, or by a title of yours through aria-labelledby. The label is always there for screen readers, also where nobody sees it. The button isn't disabled while the field is empty: a press says what is missing, marks the field and leads there. The line under the field describes it, the note as well as an error. The answer takes the focus, so it is read at once. A link in the sentence to agree to opens its page and doesn't tick the box.",
  motion:
    "Nothing moves: the line for errors is kept free, and the answer has the room of the form. The button's spinner comes after 200 ms, so that a quick answer doesn't flicker.",
} as const satisfies Item;

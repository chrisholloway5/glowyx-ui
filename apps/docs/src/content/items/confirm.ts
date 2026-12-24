import type {
  ConfirmDialogOwnProps,
  ConfirmDialogProps,
  ConfirmLabels,
  ConfirmOptions,
  PromptTextOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const shared: PropDocs<Omit<ConfirmDialogOwnProps, "children">> = {
  title: { type: "ReactNode", description: "The question, which names the dialog. Required." },
  description: { type: "ReactNode", description: "What will happen. Read out after the title." },
  action: {
    type: "ReactNode",
    default: '"Confirm"',
    description: 'The text of the button that goes ahead: a verb, such as "Delete".',
  },
  cancel: {
    type: "ReactNode",
    default: '"Cancel"',
    description: "The text of the button that doesn't.",
  },
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description:
      "destructive is for what can't be undone: a red button, and the focus starts on Cancel.",
  },
  icon: { type: "ReactNode", description: "An icon in a quiet disc above the title." },
  onConfirm: {
    type: "({ signal, checked }) => unknown",
    description:
      "Does it. With a promise the dialog stays and its button loads until that settles. If it rejects, the dialog says the error's message, and people can try again.",
  },
  abortable: {
    type: "boolean",
    default: "false",
    description:
      "Whether Cancel and Escape work while onConfirm runs. They close the dialog and abort the signal, so pass that to fetch.",
  },
  requireText: {
    type: "string",
    description:
      "People have to type this first, such as the name of what they delete. They may paste it, and spaces around it don't count.",
  },
  ignoreCase: {
    type: "boolean",
    default: "false",
    description: "Takes capitals and small letters for the same in requireText.",
  },
  checkbox: {
    type: "ReactNode",
    description:
      "The label of a checkbox under the text. onConfirm gets checked, and confirm then answers with { confirmed, checked }.",
  },
  focus: {
    type: '"cancel" | "action"',
    description:
      "Where the focus starts. Without it: in the field if there is one, on Cancel if the dialog is destructive, else on the action.",
  },
  labels: {
    type: "Partial<ConfirmLabels>",
    description: "The dialog's own words, for another language. See the table below.",
  },
};

const dialogRows: PropDocs<
  Pick<
    ConfirmDialogProps,
    "children" | "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete" | "container"
  >
> = {
  children: {
    type: "ReactElement",
    description: "What opens it, such as a Button. Leave it out when you control open.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes, also after a confirmation.",
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description: "Called when the animation of opening or closing is over.",
  },
  container: containerRow("the dialog"),
};

const hostRows: PropDocs<Pick<ConfirmOptions, "id" | "signal" | "host">> = {
  id: {
    type: "string",
    description: "While a dialog with this id is open, asking again shows no second one.",
  },
  signal: {
    type: "AbortSignal",
    description: "Closes the dialog when it is aborted. The answer is then the one for Cancel.",
  },
  host: {
    type: "string",
    default: '"default"',
    description: "The name of the DialogHost to show it in.",
  },
};

const promptRows: PropDocs<
  Pick<
    PromptTextOptions,
    | "label"
    | "defaultValue"
    | "placeholder"
    | "select"
    | "required"
    | "validate"
    | "onConfirm"
    | "labels"
  >
> = {
  label: { type: "ReactNode", description: "Names the field. Required." },
  defaultValue: {
    type: "string",
    description: "What is in the field at first. It is marked, so that typing replaces it.",
  },
  placeholder: { type: "string", description: "An example of what to type." },
  select: {
    type: '"all" | "stem"',
    default: '"all"',
    description: "stem marks a file's name without its ending.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Doesn't take an empty text, or one of spaces only.",
  },
  validate: {
    type: "(text: string) => string | null | undefined | Promise<…>",
    description:
      "Says what is wrong with a text, or returns nothing. It may ask a server: the button loads meanwhile.",
  },
  onConfirm: {
    type: "({ signal, text }) => unknown",
    description: "Does it while the dialog waits, as confirm's does.",
  },
  labels: {
    type: "{ required?: string; failed?: string }",
    description: 'What it says about an empty text ("Fill this in.") and about a nameless error.',
  },
};

const labelRows: PropDocs<ConfirmLabels> = {
  requireText: {
    type: "(text: ReactNode) => ReactNode",
    default: "Type … to confirm",
    description: "Names the field for requireText. It gets that text, set as code.",
  },
  mismatch: {
    type: "(text: string) => string",
    default: "This doesn't match “…”.",
    description: "Said when that text is missing or differs.",
  },
  failed: {
    type: "string",
    default: "Something went wrong. Try again.",
    description: "Said when onConfirm fails without a message.",
  },
};

export default {
  kind: "component",
  id: "confirm",
  title: "Confirm",
  description: "Asks before something happens, in one line of code or as a ready dialog.",
  category: "overlays",
  keywords: [
    "are you sure",
    "confirmation dialog",
    "window.confirm",
    "window.prompt",
    "delete confirmation",
    "type to confirm",
    "rename dialog",
  ],
  imports: ["Button", "confirm", "DialogHost"],
  usage:
    'export function DeleteProject() {\n  async function remove() {\n    const sure = await confirm({\n      title: "Delete this project?",\n      description: "Its files are removed for good.",\n      action: "Delete",\n      variant: "destructive",\n    });\n    if (sure) console.log("Deleted");\n  }\n  return (\n    <>\n      <Button onClick={remove}>Delete project</Button>\n      {/* In your app: once, near the root, beside the Toaster. */}\n      <DialogHost />\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "confirm-basic",
    "confirm-destructive",
    "confirm-async",
    "confirm-component",
    "confirm-prompt",
  ],
  exampleTitles: {
    "confirm-basic": "One line of code",
    "confirm-destructive": "With the name to type",
    "confirm-async": "Fails, and is tried again",
    "confirm-component": "As a component",
    "confirm-prompt": "Asking for a text",
  },
  notes: [
    {
      id: "which",
      title: "The function or the component",
      text: "`confirm` fits in the middle of a handler, and in menus, whose items are gone once the dialog is open. It needs one `<DialogHost />` in the app. `ConfirmDialog` needs none, and it sees the context and the state around it: take it when its text changes while it is open. Forget the import of `confirm`, and the browser's own `window.confirm` runs: TypeScript says so, since that one takes a text.",
    },
    {
      id: "when",
      title: "When to ask",
      text: 'People who are asked all the time stop reading. Ask before what can\'t be undone, and offer an undo for the rest, such as in a Toast. Say in the title what will happen, and repeat its verb on the button: "Delete" beside "Keep it", not "Yes" beside "No".',
    },
    {
      id: "work",
      title: "While it works",
      text: "Do the work in `onConfirm`, and the dialog waits for it. Until it has settled, neither Cancel nor Escape closes the dialog, because that would look as if the work had been stopped. If it can be stopped, set `abortable` and pass on the `signal`.",
      code: 'await confirm({\n  title: "Send the newsletter?",\n  abortable: true,\n  onConfirm: ({ signal }) => fetch("/api/send", { method: "POST", signal }),\n});',
    },
    {
      id: "errors",
      title: "Errors",
      text: "What `onConfirm` throws is shown as it is, so throw words that people understand. `fetch` doesn't reject when the server answers with an error: check `response.ok`.",
      code: 'onConfirm: async () => {\n  const response = await fetch("/api/projects/7", { method: "DELETE" });\n  if (!response.ok) throw new Error("The project couldn\'t be deleted. Try again later.");\n},',
    },
    {
      id: "language",
      title: "In another language",
      text: "Write a function of your own that holds the words, and call that one everywhere.",
      code: 'const ask = (options: ConfirmOptions) =>\n  confirm({ cancel: "Abbrechen", action: "Weiter", ...options });',
    },
  ],
  picture: { press: "Archive project" },
  props: [
    { component: "ConfirmDialog and confirm", rows: shared },
    {
      component: "ConfirmDialog",
      rows: dialogRows,
      inherits: {
        text: "Its className, ref and other props go to the dialog. For those, see Popup in",
        label: "Base UI Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "confirm and promptText", rows: hostRows },
    {
      component: "promptText",
      rows: promptRows,
      inherits: {
        text: "Also takes title, description, action, cancel, variant, icon and abortable, as above. The dialog is an",
        label: "Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "labels", rows: labelRows },
  ],
  // Closed, there is nothing to see of it, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter", action: "In a field, does what the action button does." },
    { keys: "Tab", action: "Moves between the fields and the buttons. Focus stays inside." },
    { keys: "Escape", action: "Closes it, as Cancel does. Not while onConfirm runs." },
  ],
  accessibility:
    "Read as an alert dialog, named by its title and described by its text. A press beside it doesn't close it. The focus starts on the safe button when the dialog is destructive, and in the field when there is one. The action button is never dead: pressed with the wrong text, it says what is missing and moves the focus to the field. An error is read out at once, and the same one again after another try. On closing, the focus goes back to where it was.",
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
} as const satisfies Item;

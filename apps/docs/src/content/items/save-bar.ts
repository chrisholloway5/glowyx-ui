import type { SaveBarLabels, SaveBarMessageProps, SaveBarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const barRows: PropDocs<SaveBarOwnProps> = {
  onSave: {
    type: "(data: FormData) => unknown",
    description:
      "Saves. It gets what the form sends once its fields are right, and the browser doesn't send it then. With a promise the button loads until that settles. If it rejects, the bar says the error's message. Leave it out when the form saves by itself, and pass saving and error.",
  },
  onDiscard: {
    type: "() => void",
    description:
      "Called after the form is back at what was last saved. With dirty: takes the changes back, and without it there is no Discard.",
  },
  dirty: {
    type: "boolean | number",
    description:
      "Whether there are changes, or how many, when you know better than the form. Then the bar doesn't look at the form.",
  },
  saving: {
    type: "boolean",
    description: "Whether it saves now, when the form does that by itself.",
  },
  error: { type: "ReactNode", description: "Why it wasn't saved. Shown while there are changes." },
  forms: {
    type: "string[]",
    description:
      "The ids of the forms it saves, when it stands outside of them. Default: the form around it.",
  },
  side: {
    type: '"bottom" | "top"',
    default: '"bottom"',
    description:
      "The edge it keeps to. At the bottom it goes last in the form, at the top first, where it lies over what comes next: leave room there.",
  },
  strategy: {
    type: '"sticky" | "fixed" | "static"',
    default: '"sticky"',
    description: "How it stays in view: within the form, in the window, or not at all.",
  },
  variant: {
    type: '"floating" | "edge"',
    default: '"floating"',
    description: "A pill over the page, or a strip as wide as its place.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Buttons of 28 or 32px. For a finger they are 44px in both.",
  },
  confirmDiscard: {
    type: "boolean | number",
    default: "5",
    description: "Whether to ask before discarding, or from how many changes on.",
  },
  guard: {
    type: "boolean",
    default: "true",
    description: "Whether to ask before somebody leaves the page with changes.",
  },
  router: {
    type: "LeaveRouter",
    description: "The app's router, for guard. Next.js's useRouter() fits as it is.",
  },
  shortcut: {
    type: "boolean",
    default: "true",
    description: "Whether Ctrl+S, or ⌘S on a Mac, saves.",
  },
  labels: {
    type: "Partial<SaveBarLabels>",
    description: "The words, for another language. See the table below.",
  },
};

const messageRows: PropDocs<Pick<SaveBarMessageProps, "children">> = {
  children: {
    type: "(count: number | undefined) => ReactNode",
    description: "Writes the text from the number of changes. Default: labels.changes.",
  },
};

const labelRows: PropDocs<SaveBarLabels> = {
  changes: {
    type: "(count: number | undefined) => string",
    default: '"3 unsaved changes", "Unsaved changes"',
    description: "How much has changed. Without a number it isn't known, and that names the bar.",
  },
  save: { type: "string", default: '"Save"', description: "The button that saves." },
  discard: {
    type: "string",
    default: '"Discard"',
    description: "The button that takes the changes back.",
  },
  saved: {
    type: "string",
    default: '"Saved"',
    description: "Stands there for a moment after that worked.",
  },
  failed: {
    type: "string",
    default: '"Your changes weren’t saved. Try again."',
    description: "Said when saving fails without a message.",
  },
  invalid: {
    type: "(count: number) => string",
    default: '"2 fields need a look"',
    description: "Said when fields are wrong.",
  },
  show: {
    type: "string",
    default: '"Show"',
    description: "The button that goes to the first of them.",
  },
  discardTitle: {
    type: "string",
    default: '"Discard your changes?"',
    description: "Asks before many changes are taken back.",
  },
  discardText: {
    type: "string",
    default: '"Everything goes back to how it was last saved."',
    description: "What happens then.",
  },
  leaveTitle: {
    type: "string",
    default: '"Save before you leave?"',
    description: "Asks before somebody leaves the page.",
  },
  leaveText: {
    type: "string",
    default: '"Your changes on this page are lost if you don’t."',
    description: "What happens otherwise.",
  },
  keep: {
    type: "string",
    default: '"Keep editing"',
    description: "The button of both questions that changes nothing.",
  },
};

export default {
  kind: "component",
  id: "save-bar",
  title: "Save Bar",
  description: "A bar that appears while a form has changes, with Save and Discard.",
  category: "feedback",
  keywords: [
    "unsaved changes",
    "dirty form",
    "contextual save bar",
    "settings page",
    "discard changes",
    "sticky footer",
    "ctrl+s",
  ],
  imports: ["Field", "FieldLabel", "Form", "Input", "SaveBar"],
  usage:
    'export function Profile({ name, save }: {\n  name: string;\n  save: (data: FormData) => Promise<void>;\n}) {\n  return (\n    <Form>\n      <Field name="name">\n        <FieldLabel>Name</FieldLabel>\n        <Input defaultValue={name} />\n      </Field>\n      <SaveBar onSave={save} />\n    </Form>\n  );\n}',
  clientUsage: true,
  examples: [
    "save-bar-basic",
    "save-bar-invalid",
    "save-bar-leaving",
    "save-bar-by-hand",
    "save-bar-top",
  ],
  picture: { type: " and Sons" },
  exampleTitles: {
    "save-bar-basic": "A page of settings",
    "save-bar-invalid": "With a field that is wrong",
    "save-bar-leaving": "Asks before leaving",
    "save-bar-by-hand": "Changes that are not in a form",
    "save-bar-top": "A strip at the top",
  },
  notes: [
    {
      id: "changes",
      title: "What counts as a change",
      text: "The bar compares what the form would send with what was last saved, name by name. So a value that is typed back is no change, and every control with a `name` counts, a Select or a Slider too. A field without a `name` is not seen, and one that is disabled counts as it did before, so a form may be locked while it saves. Render the form when its values are there: values that arrive later look like changes.",
    },
    {
      id: "own",
      title: "A form that saves by itself",
      text: "Without `onSave`, Save sends the form as its own button would. Pass `saving` and `error`, and the bar knows how it went.",
      code: "<form onSubmit={handleSubmit(update)}>\n  …\n  <SaveBar\n    dirty={formState.isDirty}\n    saving={formState.isSubmitting}\n    error={formState.errors.root?.message}\n    onDiscard={() => reset()}\n  />\n</form>",
    },
    {
      id: "discard",
      title: "What Discard does",
      text: "It resets the form, and then writes back what was saved since the page came. It can't choose a file again, nor bring back a row that was removed: keep those yourself, with `dirty` and `onDiscard`.",
    },
    {
      id: "leaving",
      title: "Leaving the page",
      text: "Links in the page wait for an answer. For the back button, and for links that a menu has already closed, pass `router`: the page of `useLeaveGuard` says how. When the tab is closed only the browser can ask, in its own words.",
    },
    {
      id: "when",
      title: "When not to use it",
      text: "For one or two fields a plain Save button is clearer. A switch that works at once needs no bar at all.",
    },
  ],
  size: {
    limit: 7000,
    why: "It follows any form by itself: what changed, what is wrong, saving, discarding, the focus, the shortcut and the two questions.",
  },
  props: [
    {
      component: "SaveBar",
      rows: barRows,
      inherits: {
        text: "Also takes the props of a section element. See",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/section",
      },
    },
    { component: "SaveBarMessage", rows: messageRows },
    { component: "labels", rows: labelRows },
  ],
  // "Saved" stands there only after saving, so no prop asks for it.
  variants: {
    axes: {
      variant: ["floating", "edge"],
      side: ["bottom", "top"],
      state: ["dirty", "saving", "error"],
      size: ["md", "sm"],
    },
    except: [
      {
        when: { side: ["top"], state: ["saving", "error"] },
        why: "Only the place differs.",
      },
      { when: { size: ["sm"], state: ["saving", "error"] }, why: "Only the height differs." },
    ],
  },
  keyboard: [
    { keys: "Ctrl+S or ⌘S", action: "Saves, also from within a field." },
    { keys: "Enter", action: "In a field of one line, saves." },
    { keys: "Tab", action: "Reaches Discard and Save after the last field." },
    { keys: "Escape", action: "In a question, goes on editing." },
  ],
  accessibility:
    "A region with a name. It never takes the focus: that there are changes is said once, politely, and so is that they are saved, or why not. When its buttons go, the focus goes back to the field that was used last. A field that gets the focus is scrolled out from under the bar. Discard and Save are 44px high where people point with a finger, and with little room they stand under the text.",
  motion:
    "It fades in over 150 ms and moves 8px from its edge. With reduced motion it is there and gone at once.",
  variables: [
    {
      name: "--glowyx-save-bar-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of a bar that floats.",
    },
    {
      name: "--glowyx-save-bar-width",
      default: "40rem",
      description: "How wide a bar that floats gets.",
    },
  ],
} as const satisfies Item;

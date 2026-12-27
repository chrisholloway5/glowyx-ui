import type { StatusButtonOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<StatusButtonOwnProps> = {
  action: {
    type: "() => unknown",
    description:
      "What a press does. Return the promise of your request: until it settles another press does nothing, and then the button shows how it went.",
  },
  status: {
    type: '"idle" | "pending" | "success" | "error"',
    description:
      "Where the work stands, when you keep it yourself, as for a form. It wins over what action says.",
  },
  onStatusChange: {
    type: '(status: "idle" | "pending" | "success" | "error") => void',
    description: "Called with each new status of action, and with idle when resetAfter is over.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what action threw. Without it the error goes to the console.",
  },
  pendingLabel: {
    type: "ReactNode",
    default: "the children",
    description: "What it says while it works.",
  },
  successLabel: {
    type: "ReactNode",
    default: "the children",
    description: "What it says when it is done.",
  },
  errorLabel: {
    type: "ReactNode",
    default: "the children",
    description: "What it says when it has failed. Say what a press does now, such as Try again.",
  },
  successMessage: {
    type: "string",
    default: 'the text of successLabel, else "Done"',
    description: "What a screen reader is told when it is done.",
  },
  errorMessage: {
    type: "string",
    default: 'the text of errorLabel, else "Failed"',
    description: "What a screen reader is told when it has failed.",
  },
  resetAfter: {
    type: "number",
    default: "2000",
    description:
      "How long success shows, in milliseconds. Infinity keeps it until the next press. An error always stays.",
  },
  progress: {
    type: "number",
    description:
      "How much of the work is done, from 0 to 1. While it is pending it fills the button.",
  },
  progressLabel: {
    type: "(percent: number) => string",
    default: '"40%"',
    description: "What a screen reader reads for progress when it comes to the button.",
  },
  delay: {
    type: "number",
    default: "200",
    description: "How long the work has to last before the spinner shows, in milliseconds.",
  },
  minimum: {
    type: "number",
    default: "400",
    description: "How long the spinner then stays at least, in milliseconds.",
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive"',
    default: '"default"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high, and more when the words need two lines.",
  },
};

export default {
  kind: "component",
  id: "status-button",
  title: "Status Button",
  description: "A button that shows its action running, done or failed, in its own place.",
  category: "feedback",
  keywords: [
    "loading button",
    "async button",
    "save button",
    "submit button",
    "stateful button",
    "progress button",
    "upload button",
    "success button",
  ],
  imports: ["StatusButton"],
  usage:
    'export function SaveButton({ save }: { save: () => Promise<void> }) {\n  return (\n    <StatusButton action={save} pendingLabel="Saving" successLabel="Saved" errorLabel="Try again">\n      Save changes\n    </StatusButton>\n  );\n}',
  clientUsage: true,
  examples: [
    "status-button-save",
    "status-button-form",
    "status-button-error",
    "status-button-progress",
  ],
  picture: { example: "status-button-progress", press: "Upload 12 photos", after: 1400 },
  exampleTitles: {
    "status-button-form": "In a form",
    "status-button-error": "When it fails",
    "status-button-progress": "With progress",
  },
  notes: [
    {
      id: "form",
      title: "In a form",
      text: 'Leave out `action` there, or a press skips the form and its checks. Give the button `type="submit"` and the `status` of your request. A success still ends by itself after `resetAfter`, though your status stays the same.',
      code: '<form action={formAction}>\n  <StatusButton type="submit" status={isPending ? "pending" : state.status}>\n    Send\n  </StatusButton>\n</form>',
    },
    {
      id: "width",
      title: "Why it is a little wider",
      text: "All its labels lie in the same place, and the button is as wide as the widest of them with its icon. So nothing beside it moves when it says Saved. Keep the labels about equally long.",
    },
    {
      id: "reason",
      title: "Why it failed",
      text: "A button has room for what to do next, not for a reason. Write the reason beside it, as in the third example. Don't disable the button after an error: a press is how people try again.",
    },
  ],
  props: [
    {
      component: "StatusButton",
      rows: props,
      inherits: {
        ...everyPropOf("button", "Base UI Button"),
        text: "The button, and ref with it, also takes every prop of",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "ghost", "destructive"],
      size: ["sm", "md", "lg"],
      state: ["idle", "pending", "progress", "success", "error", "disabled"],
    },
    except: [
      {
        when: { variant: ["secondary", "destructive"], state: ["success", "error"] },
        why: "Every button with a fill takes the same soft green or red.",
      },
      {
        when: { variant: ["ghost"], state: ["progress"] },
        why: "It has no surface to fill: only its ring shows how far it is.",
      },
    ],
  },
  keyboard: [{ keys: "Enter or Space", action: "Does the action, or tries again after an error." }],
  accessibility:
    "The button is named by the label it shows. While it works it keeps the focus and is marked as busy and disabled. A screen reader hears once that it is done, when it is quiet, and at once that it has failed. Where a label is missing, the tick or the cross has a name of its own. With progress, the percentage is the button's description: it is read when somebody comes to the button, and not at each step.",
  motion:
    "A label leaves upwards by 8 px as the next one follows, in 200 ms, and the tick draws itself. Work of less than 200 ms shows no spinner, and a spinner stays for at least 400 ms, so nothing flickers. A press after an error shows it at once. With reduced motion the labels change in place and the spinner stands still.",
  variables: [
    {
      name: "--glowyx-status-button-height",
      default: "2.5rem",
      description: "The least height.",
    },
  ],
} as const satisfies Item;

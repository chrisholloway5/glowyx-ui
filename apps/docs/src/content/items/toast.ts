import type { ToasterOwnProps, ToasterProps, ToastOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const toasterProps: PropDocs<ToasterOwnProps & Pick<ToasterProps, "className">> = {
  position: {
    type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
    default: '"bottom-right"',
    description:
      "Where the toasts stack, and the edge they slide in from and are swiped away toward.",
  },
  limit: {
    type: "number",
    default: "3",
    description:
      "The most toasts on screen at once. The newest show; an older one comes back if a newer one closes before its time is up.",
  },
  timeout: {
    type: "number",
    default: "5000",
    description:
      "Milliseconds before a toast goes away. 0 keeps toasts until they are closed. A toast with an action stays until it is used or closed, unless it has a timeout of its own.",
  },
  appearance: {
    type: '"card" | "solid"',
    default: '"card"',
    description: "A card with a coloured icon, or one filled with the colour of its status.",
  },
  stack: {
    type: '"list" | "pile"',
    default: '"list"',
    description:
      "list shows every toast whole. In a pile the older ones lie behind the newest until somebody points at them, taps them or comes to them with the keyboard.",
  },
  label: {
    type: "string",
    default: '"Notifications"',
    description: "The landmark's accessible name.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The accessible name of each toast's close button.",
  },
  container: containerRow("the viewport that holds the toasts"),
  className: {
    type: "string",
    description: "Added to the viewport that holds the toasts, after the defaults.",
  },
};

const toastOptionsProps: PropDocs<ToastOptions> = {
  description: {
    type: "ReactNode | Error",
    description:
      "A line of detail under the title. Here, as the title and as the error of toast.promise, an Error shows its message.",
  },
  action: {
    type: "{ label: ReactNode; onClick: () => void }",
    description:
      "A button that runs onClick once, then closes the toast. Without a timeout, the toast stays until it is used or closed. When more than the Toaster's limit are open, the oldest are out of sight until newer ones close.",
  },
  secondaryAction: {
    type: "{ label: ReactNode; onClick: () => void }",
    description:
      "A second, quieter button after action. It closes the toast too, and of the two only the first one pressed counts.",
  },
  icon: {
    type: "ReactNode",
    description:
      "A picture before the text, such as an Avatar, or null for none. An icon given to toast.success and its like takes the place of the tick in the coloured disc.",
  },
  progress: {
    type: "number | null",
    description:
      "How far a task has got, from 0 to 100, as a bar under the text, or null for a length nobody knows. For an upload from beginning to end take toastProgress of Toast Extras.",
  },
  dismissible: {
    type: "boolean",
    default: "true",
    description:
      "false takes away the close button and the swipe, for work that has to stay in sight. Escape still closes a toast that has the focus.",
  },
  showTimer: {
    type: "boolean",
    default: "false",
    description: "Shows the time left as a thin line at the lower edge.",
  },
  timeout: {
    type: "number",
    description:
      "Milliseconds before this toast goes away. 0 keeps it until it is closed. Defaults to 0 with a button or with progress, and otherwise to the Toaster's.",
  },
  priority: {
    type: '"low" | "high"',
    default: '"low"',
    description: 'A "high" toast is read at once. toast.error makes its toasts high.',
  },
  id: {
    type: "string",
    description: "Showing a toast with the id of one that is on screen replaces it in place.",
  },
  onClose: { type: "() => void", description: "Called when the toast closes." },
};

export default {
  kind: "component",
  id: "toast",
  title: "Toast",
  description:
    "Short messages at the edge of the screen that go away on their own, or wait for an answer.",
  category: "feedback",
  keywords: ["notification", "snackbar", "toaster", "flash message", "undo"],
  imports: ["Button", "Toaster", "toast"],
  clientUsage: true,
  usage:
    '// toast() also has info, warning, error, promise and dismiss.\nexport function SaveButton() {\n  return (\n    <Button onClick={() => toast.success("Changes saved")}>\n      Save changes\n    </Button>\n  );\n}\n\nexport function App() {\n  return (\n    <>\n      <SaveButton />\n      {/* Once, in your root layout, after the page. Without it no toast appears. */}\n      <Toaster />\n    </>\n  );\n}',
  notes: [
    {
      id: "closing-and-updating",
      title: "Closing and updating a toast",
      text: "`toast()` and its variants return the toast's id. `toast.dismiss(id)` closes that one, `toast.dismiss()` closes them all, and a new toast with the same `id` replaces it in place. `toast.promise` shows `loading`, then puts the outcome in its place: `success` and `error` are what to show, or functions that make it from the result or the reason. It returns the promise you gave it.",
      code: 'const id = toast("Connection lost", { timeout: 0 });\n// Later: say so in the same toast, or close it.\ntoast.success("Connected again", { id });\ntoast.dismiss(id);\n\ntoast.promise(uploadFile(), {\n  loading: "Uploading…",\n  success: (file) => file.name + " is uploaded",\n  error: "Upload failed",\n});',
    },
  ],
  examples: ["toast-basic", "toast-status", "toast-action", "toast-promise"],
  props: [
    {
      component: "Toaster",
      rows: toasterProps,
      inherits: {
        text: "Toaster passes its ref and any other prop to the viewport. Except for children, it takes the props of",
        label: "Base UI Toast's Viewport",
        href: baseUi("toast"),
      },
    },
    { component: "toast()", rows: toastOptionsProps },
  ],
  // A toast shows once something happened: the examples send each kind.
  picture: { press: "Save changes" },
  variants: null,
  size: {
    limit: 4700,
    why: "One file draws the region and its keys, a list and a pile, two appearances, six positions, swiping and scrolling by touch, and a toast's bar, picture and two buttons. Every Toaster needs all of it, so parts in files of their own would be loaded just the same.",
  },
  keyboard: [
    { keys: "F6", action: "Moves focus to the toasts, which all show the focus ring, and back." },
    { keys: "Tab", action: "Moves to each toast and its buttons, newest first." },
    { keys: "Arrow keys", action: "Scroll a long message, once Tab has moved to it." },
    {
      keys: "Escape",
      action: "Closes the toast that has focus, and leaves a dialog or popover behind it open.",
    },
  ],
  accessibility:
    'Toasts sit in a landmark named by label ("Notifications") and are read politely. toast.error and priority "high" are read at once. A toast waits while the pointer or focus is on it, and one with an action stays until it is used or closed. A message taller than half the screen scrolls inside its toast, so that its buttons stay in view, and a stack taller than the screen scrolls too. A toast is easily missed or closed, so don\'t make it the only way to do something.',
  motion:
    "Toasts fade and slide in from their edge over 150 ms, and can be swiped away toward it. A pile spreads out over 150 ms. With reduced motion all of it happens at once.",
  variables: [
    {
      name: "--glowyx-toast-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, var(--radius))",
      description: "The corner.",
    },
    {
      name: "--glowyx-toast-width",
      default: "22.5rem",
      description: "The width; a phone shows it as wide as the screen allows.",
      part: "toast-viewport",
    },
    { name: "--glowyx-toast-pad", default: "1rem", description: "The space inside." },
    {
      name: "--glowyx-toast-gap",
      default: "0.5rem",
      description: "Between two toasts; a pile keeps 0.5rem.",
      part: "toast-viewport",
    },
    {
      name: "--glowyx-toast-edge",
      default: "1.5rem",
      description:
        "Between the toasts and the edge of the screen; 1rem on a phone while it isn't set.",
      part: "toast-viewport",
    },
    {
      name: "--glowyx-toast-shadow",
      type: "shadow",
      default: "0 12px 32px oklch(0.18 0.02 265 / 0.2)",
      description: "The shadow.",
    },
  ],
} as const satisfies Item;

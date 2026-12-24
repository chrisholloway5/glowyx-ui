import type {
  ToastProgressErrorOptions,
  ToastProgressHandle,
  ToastProgressOptions,
  ToastTimerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const optionRows: PropDocs<Pick<ToastProgressOptions, "progress" | "description" | "id">> = {
  progress: {
    type: "number | null",
    default: "0",
    description: "Where it begins, from 0 to 100. null is for a length that nobody knows.",
  },
  description: {
    type: "ReactNode | Error",
    description: "A line under the title, until update() gives another.",
  },
  id: { type: "string", description: "Takes over the toast with this id, if one is on screen." },
};

const handleRows: PropDocs<ToastProgressHandle> = {
  id: { type: "string", description: "The toast's id, for toast() and toast.dismiss()." },
  update: {
    type: "(percent: number | null, description?: ReactNode) => void",
    description:
      "How far it is. Call it as often as you like: at most ten figures a second are drawn. After error() it begins again in the same toast. After success() it does nothing, since a figure may come late.",
  },
  success: {
    type: "(title: ReactNode, options?: ToastOptions) => void",
    description: "Ends it well. The same toast says so, is read out, and goes away as others do.",
  },
  error: {
    type: "(title: ReactNode | Error, options?: ToastProgressErrorOptions) => void",
    description: "Ends it badly. It is read out at once.",
  },
  dismiss: { type: "() => void", description: "Closes the toast." },
};

const errorRows: PropDocs<Pick<ToastProgressErrorOptions, "retry" | "retryLabel">> = {
  retry: {
    type: "() => void",
    description: "Adds a button that runs this. Call update(0) in it, and the same toast goes on.",
  },
  retryLabel: { type: "ReactNode", default: '"Try again"', description: "The button's words." },
};

const timerRows: PropDocs<ToastTimerOwnProps> = {
  shape: {
    type: '"line" | "ring"',
    default: '"line"',
    description:
      "A line along the toast's lower edge, or a ring to give to icon, with its children in the middle.",
  },
};

export default {
  kind: "component",
  id: "toast-extras",
  title: "Toast Extras",
  description: "Progress, pictures, two buttons and time left for toasts.",
  category: "feedback",
  keywords: [
    "upload progress",
    "progress toast",
    "toast with avatar",
    "stacked toasts",
    "countdown",
    "retry",
  ],
  // The Toaster shows what toastProgress() makes, and no import leads from here to it.
  needs: ["toast"],
  imports: ["Button", "toastProgress"],
  clientUsage: true,
  usage:
    'async function upload(file: File) {\n  const progress = toastProgress("Uploading " + file.name);\n  try {\n    // Your own function, which says how far it is.\n    await send(file, (percent) => progress.update(percent));\n    progress.success(file.name + " is uploaded");\n  } catch {\n    progress.error(file.name + " failed", { retry: () => upload(file) });\n  }\n}\n\nexport function UploadButton({ file }: { file: File }) {\n  return <Button onClick={() => upload(file)}>Upload</Button>;\n}\n\n/** Stands in for your request. */\nasync function send(file: File, onProgress: (percent: number) => void) {\n  await fetch("/api/files", { method: "POST", body: file });\n  onProgress(100);\n}',
  examples: [
    "toast-extras-progress",
    "toast-extras-two-actions",
    "toast-extras-picture",
    "toast-extras-timer",
  ],
  exampleTitles: {
    "toast-extras-progress": "An upload that ends or fails",
    "toast-extras-two-actions": "Two buttons",
    "toast-extras-picture": "A picture",
    "toast-extras-timer": "The time left",
  },
  notes: [
    {
      id: "toaster",
      title: "Before you start",
      text: "These build on Toast: the `Toaster` has to be in your root layout, once. Two buttons, a picture and the time left are options of `toast()`, which its page lists.",
    },
    {
      id: "progress",
      title: "One toast from beginning to end",
      text: "A progress toast has no time limit. It comes back when newer toasts had pushed it off the screen, and when a change of page took the `Toaster` away for a moment. If somebody closes it, only its end is shown again. A figure lower than the last one is drawn as it is, since an upload that goes on after a break does that. To keep it in sight until it has ended, pass `dismissible: false`.",
      code: 'const progress = toastProgress("Making the backup", { progress: null, dismissible: false });\nprogress.update(40, "2 of 5 folders");\nprogress.success("The backup is ready");',
    },
    {
      id: "pile",
      title: "A pile instead of a list",
      text: 'With `stack="pile"` the older toasts lie behind the newest one, until somebody points at them, taps them or comes to them with F6. With `appearance="solid"` each toast is filled with the colour of its status. Both are props of the `Toaster`, and so hold for all toasts.',
      code: '<Toaster stack="pile" appearance="solid" />;',
    },
    {
      id: "ring",
      title: "A ring of your own",
      text: "`showTimer` draws the line. For a ring, give `ToastTimer` to `icon`. It runs only in a toast with a time limit.",
      code: 'toast("Signing you out", {\n  timeout: 10_000,\n  icon: <ToastTimer shape="ring"><LogOutIcon /></ToastTimer>,\n});',
    },
  ],
  picture: { press: "Upload a film", after: 900 },
  props: [
    {
      component: "toastProgress()",
      rows: optionRows,
      inherits: {
        text: "The title comes first, then these. Except for timeout and showTimer, it takes every option of",
        label: "toast()",
        href: "/docs/components/toast/#props",
      },
    },
    { component: "What it returns", rows: handleRows },
    { component: "error()", rows: errorRows },
    { component: "ToastTimer", rows: timerRows },
  ],
  // A toast shows once something happened: the examples send each kind.
  variants: null,
  accessibility:
    "The bar is a progressbar named by the toast's title. Its figures aren't read out by themselves, and the end is, once. The time left is a picture only and hidden from screen readers. It stands still while the pointer or the focus is with the toasts, as the toast's own clock does. Escape closes a toast that has the focus even with dismissible: false.",
  motion:
    "The time left runs down evenly and costs no rendering. With reduced motion it isn't drawn, and the toast still goes at its time.",
} as const satisfies Item;

import type { DialogHostProps, HostedDialogProps, OpenDialogOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const dialogHostProps: PropDocs<DialogHostProps> = {
  name: {
    type: "string",
    default: '"default"',
    description:
      "Tells several hosts apart, such as one in a shadow root or in another window. openDialog picks one by its host option.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called with the error of a dialog that crashed. Only that dialog goes away, and its promise gives undefined. React also writes the error to the console.",
  },
  children: {
    type: "ReactNode",
    description:
      "What stands in it finds this host with useDialogHost. An app with one host needs none.",
  },
};

const openDialogRows: PropDocs<OpenDialogOptions> = {
  id: {
    type: "string",
    description:
      "While a dialog with this id is open, opening it again shows no second one: both calls get its answer.",
  },
  signal: {
    type: "AbortSignal",
    description:
      "Closes the dialog when it is aborted, such as when the record it is about has gone. The answer is then undefined.",
  },
  host: {
    type: "string",
    default: '"default"',
    description: "The name of the DialogHost to show it in.",
  },
};

const dialogRows: PropDocs<HostedDialogProps> = {
  open: { type: "boolean", description: "Whether it is open." },
  onOpenChange: {
    type: "(open: boolean, details?: { reason: string }) => void",
    description:
      "For the dialog's own ways to close: Escape, the backdrop, a close button. The answer is then undefined. If you wrap it, pass on the details too: they keep an early Escape from closing a dialog below another.",
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description:
      "Tells the host that the closing animation is over. Without it, the dialog is taken out half a second after it closes.",
  },
  close: {
    type: "(answer?: Answer) => void",
    description: "Closes the dialog and gives the answer to whoever opened it.",
  },
};

export default {
  kind: "component",
  id: "dialog-host",
  title: "Dialog Host",
  description: "Opens any dialog from code and waits for its answer.",
  category: "overlays",
  keywords: [
    "open a dialog from code",
    "imperative dialog",
    "await dialog",
    "modal manager",
    "confirm",
    "promise",
  ],
  imports: ["Button", "Dialog", "DialogContent", "DialogHost", "DialogTitle", "openDialog"],
  usage:
    'export function PickPlan() {\n  async function pick() {\n    const plan = await openDialog<"free" | "team">(({ close, ...dialog }) => (\n      <Dialog {...dialog}>\n        <DialogContent>\n          <DialogTitle>Choose a plan</DialogTitle>\n          <Button onClick={() => close("free")}>Free</Button>\n          <Button onClick={() => close("team")}>Team</Button>\n        </DialogContent>\n      </Dialog>\n    ));\n    // undefined when the dialog was dismissed\n    if (plan) console.log(plan);\n  }\n  return (\n    <>\n      <Button onClick={pick}>Choose a plan</Button>\n      {/* In your app: once, near the root, beside the Toaster. */}\n      <DialogHost />\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "dialog-host-basic",
    "dialog-host-stacked",
    "dialog-host-from-a-menu",
    "dialog-host-aborted",
  ],
  exampleTitles: {
    "dialog-host-basic": "Edit and remove",
    "dialog-host-stacked": "A dialog that opens another",
    "dialog-host-from-a-menu": "From a menu",
    "dialog-host-aborted": "Closed from outside",
  },
  notes: [
    {
      id: "context",
      title: "What the dialog can see",
      text: "`openDialog` works with a Dialog, an Alert Dialog, a Drawer, or a component of yours that passes the props on to one. It is rendered in the `DialogHost`, so it sees the context providers around the host and not those of the component that opened it. Put the host inside the providers your dialogs need, such as those for the theme, the language and the data.",
    },
    {
      id: "values",
      title: "Values stay as they were",
      text: "The function takes what it uses from the moment of the call, and it doesn't run again when the component that called it renders. A dialog that has to follow changing data reads that data itself, from a store or a context.",
    },
    {
      id: "own-component",
      title: "Dialogs in files of their own",
      text: "Type the props with `HostedDialogProps` and the type of the answer. A dialog loaded with `lazy` shows once it has arrived, and the page stays as it is until then.",
      code: 'function DeleteFile({ name, close, ...dialog }: HostedDialogProps<boolean> & { name: string }) {\n  return (\n    <AlertDialog {...dialog}>\n      <AlertDialogContent>\n        <AlertDialogTitle>Delete {name}?</AlertDialogTitle>\n        <Button onClick={() => close(true)}>Delete</Button>\n      </AlertDialogContent>\n    </AlertDialog>\n  );\n}\n\nconst sure = await openDialog<boolean>((dialog) => <DeleteFile {...dialog} name="notes.txt" />);',
    },
    {
      id: "without-a-host",
      title: "Without a host",
      text: "A dialog opened before the host is mounted waits for it, and after two seconds a warning in the console says that there is none. When the host is unmounted, every dialog in it answers `undefined`, so no promise stays open. On a server `openDialog` throws: call it from an event or an effect.",
    },
    {
      id: "close-all",
      title: "Closing them all",
      text: "`useDialogHost()` gives `open`, which is `openDialog` for the nearest host, and `closeAll`. Without a host around the component, both are for the default one.",
      code: "function SignOut() {\n  const { closeAll } = useDialogHost();\n  return <Button onClick={closeAll}>Sign out</Button>;\n}",
    },
  ],
  props: [
    { component: "DialogHost", rows: dialogHostProps },
    { component: "openDialog, its options", rows: openDialogRows },
    { component: "What the dialog gets", rows: dialogRows },
  ],
  // It draws nothing: the dialogs are the caller's own.
  picture: { press: "Rename" },
  variants: null,
  keyboard: [{ keys: "Escape", action: "Closes the dialog on top. The others stay." }],
  accessibility:
    "When a dialog closes, focus goes back to the element that had it when openDialog was called. If that was a menu item, which is gone by then, it goes to the menu's trigger. If it was a button on something you removed after the answer, move focus to what comes next yourself. Everything else, such as the name and the focus trap, is up to the dialog you return: give each one a title.",
  motion:
    "The host draws and moves nothing. It keeps a closed dialog until its closing animation is over.",
} as const satisfies Item;

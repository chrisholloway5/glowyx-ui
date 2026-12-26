import type { AlertDialogContentProps, AlertDialogProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { descriptionNote } from "../shared/dialogs.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const alertDialogProps: PropDocs<Pick<AlertDialogProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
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
      description: "Called when it opens or closes.",
    },
  };

const alertDialogContentProps: PropDocs<Pick<AlertDialogContentProps, "size" | "container">> = {
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How wide it may get: 22 or 28rem.",
  },
  container: containerRow("the alert dialog"),
};

export default {
  kind: "component",
  id: "alert-dialog",
  title: "Alert Dialog",
  description: "Asks the user to confirm before an action happens.",
  category: "overlays",
  keywords: ["confirm dialog", "confirmation", "are you sure", "delete confirmation", "modal"],
  imports: [
    "AlertDialog",
    "AlertDialogClose",
    "AlertDialogContent",
    "AlertDialogDescription",
    "AlertDialogFooter",
    "AlertDialogHeader",
    "AlertDialogTitle",
    "AlertDialogTrigger",
    "Button",
  ],
  usage:
    'export function DeleteProject() {\n  return (\n    <AlertDialog>\n      <AlertDialogTrigger render={<Button variant="outline" />}>\n        Delete project\n      </AlertDialogTrigger>\n      <AlertDialogContent>\n        <AlertDialogHeader>\n          <AlertDialogTitle>Delete this project?</AlertDialogTitle>\n          <AlertDialogDescription>\n            Its files and settings are removed for good. This can\'t be undone.\n          </AlertDialogDescription>\n        </AlertDialogHeader>\n        <AlertDialogFooter>\n          <AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose>\n          <AlertDialogClose render={<Button variant="destructive" />}>Delete</AlertDialogClose>\n        </AlertDialogFooter>\n      </AlertDialogContent>\n    </AlertDialog>\n  );\n}',
  examples: ["alert-dialog-basic"],
  notes: [descriptionNote("AlertDialogDescription")],
  props: [
    {
      component: "AlertDialog",
      rows: alertDialogProps,
      inherits: {
        text: "For the other props of Alert Dialog and its parts, see",
        label: "Base UI Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "AlertDialogContent", rows: alertDialogContentProps },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens the dialog." },
    { keys: "Tab", action: "Moves between the dialog's buttons. Focus stays inside." },
    { keys: "Escape", action: "Closes it, as Cancel does." },
  ],
  accessibility:
    "Read as an alert dialog, named by AlertDialogTitle and described by AlertDialogDescription. It doesn't close when the user clicks outside, so they have to choose. Focus starts on the first button, so put the safe choice first.",
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  variables: [
    {
      name: "--glowyx-alert-dialog-width",
      default: "--theme(--container-md)",
      description: "The most width.",
      part: "alert-dialog-content",
    },
  ],
} as const satisfies Item;

import type { DialogContentProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { descriptionNote } from "../shared/dialogs.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const dialogContentProps: PropDocs<
  Pick<DialogContentProps, "showCloseButton" | "closeLabel" | "container">
> = {
  showCloseButton: {
    type: "boolean",
    default: "true",
    description:
      "Shows an icon button that closes the dialog, in the top-right corner (top-left in right-to-left text).",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The close button's accessible name. Translate it for your language.",
  },
  container: containerRow("the dialog"),
};

export default {
  kind: "component",
  id: "dialog",
  title: "Dialog",
  description: "A window over the page that traps focus and returns it when it closes.",
  category: "overlays",
  keywords: ["modal", "popup window", "overlay", "lightbox", "window"],
  imports: [
    "Button",
    "Dialog",
    "DialogContent",
    "DialogDescription",
    "DialogHeader",
    "DialogTitle",
    "DialogTrigger",
  ],
  usage:
    'export function DeleteDialog() {\n  return (\n    <Dialog>\n      <DialogTrigger render={<Button variant="destructive" />}>\n        Delete project\n      </DialogTrigger>\n      <DialogContent>\n        <DialogHeader>\n          <DialogTitle>Delete project?</DialogTitle>\n          <DialogDescription>Its files and history go too.</DialogDescription>\n        </DialogHeader>\n      </DialogContent>\n    </Dialog>\n  );\n}',
  examples: ["dialog-basic", "dialog-several-triggers"],
  notes: [
    {
      id: "payload",
      title: "One dialog, several triggers",
      text: "Give each DialogTrigger a `payload`, and pass Dialog a function as its children: it receives the payload of the trigger that opened it. The Several triggers example above shows it. `Dialog<Member>` gives that payload its type. In Next.js, do this in a client component: a server component cannot pass a function. Alert Dialog and Drawer work the same way.",
    },
    {
      id: "payload-values",
      title: "What to pass as a payload",
      text: "A payload has to be the same on every render, so pass an item of your data, a string or an id. An object written inside the function is new each time, and React stops with an error. If you set `open` yourself, the dialog still has the payload of the last trigger pressed. For a dialog that starts empty, such as New member, use a DialogTrigger without a payload.",
    },
    descriptionNote("DialogDescription"),
    {
      id: "layout",
      title: "Sizes and long content",
      text: 'DialogContent has five sizes, and with `scroll="body"` the title and the buttons stay in view while a DialogBody scrolls between them. Both are on the page of Dialog Layout.',
      code: '<DialogContent size="lg" scroll="body">\n  <DialogHeader>…</DialogHeader>\n  <DialogBody>…</DialogBody>\n  <DialogFooter>…</DialogFooter>\n</DialogContent>',
    },
  ],
  props: [
    {
      component: "DialogContent",
      rows: dialogContentProps,
      inherits: {
        text: "For open, onOpenChange and the other props of Dialog and its parts, see",
        label: "Base UI Dialog",
        href: baseUi("dialog"),
      },
    },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens the dialog." },
    { keys: "Tab", action: "Moves to the next control inside the dialog." },
    { keys: "Shift + Tab", action: "Moves to the previous control inside the dialog." },
    { keys: "Escape", action: "Closes the dialog and returns focus to the trigger." },
  ],
  accessibility:
    "The title names the dialog and the description describes it. Focus moves inside when it opens and stays there until it closes.",
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  variables: [
    {
      name: "--glowyx-dialog-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner.",
      part: "dialog-content",
    },
    {
      name: "--glowyx-dialog-width",
      default: "var(--glowyx-width-dialog, 32rem)",
      description: "The width of the middle size, which never gets wider than the screen.",
      part: "dialog-content",
    },
    {
      name: "--glowyx-dialog-pad",
      default: "var(--glowyx-pad-dialog, 1.5rem)",
      description: "The space inside, in the parts of a framed one too.",
      part: "dialog-content",
    },
    {
      name: "--glowyx-dialog-gap",
      default: "1.25rem",
      description: "Between its parts.",
      part: "dialog-content",
    },
    {
      name: "--glowyx-dialog-shadow",
      type: "shadow",
      default: "0 12px 32px oklch(0.18 0.02 265 / 0.2)",
      description: "The shadow.",
      part: "dialog-content",
    },
  ],
} as const satisfies Item;

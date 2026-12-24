import type {
  AlertActionsOwnProps,
  AlertCloseOwnProps,
  AlertOwnProps,
  DismissibleAlertOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const alertProps: PropDocs<Pick<AlertOwnProps, "appearance" | "size">> = {
  appearance: {
    type: '"card" | "soft" | "solid"',
    default: '"card"',
    description:
      "How much it stands out: a plain card with a coloured icon, a card tinted in the status's colour, or one filled with it.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text, 13 or 14px, and the padding and icon that go with it.",
  },
};

const actionsProps: PropDocs<AlertActionsOwnProps> = {
  placement: {
    type: '"below" | "end"',
    default: '"below"',
    description:
      "Where the buttons stand: under the text, or at the end of its last line. They move under the text by themselves when there is no room beside it.",
  },
};

const dismissibleProps: PropDocs<DismissibleAlertOwnProps> = {
  open: {
    type: "boolean",
    description: "Whether it shows, when you hold that state yourself. Use it with onOpenChange.",
  },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description: "Whether it shows at first, when it holds the state itself.",
  },
  onOpenChange: {
    type: "(open: boolean, details: AlertOpenChangeDetails) => void",
    description:
      "Called with false when the close button is pressed. details.cancel() keeps the alert open, and details.event is the press.",
  },
};

const closeProps: PropDocs<AlertCloseOwnProps> = {
  label: {
    type: "string",
    default: '"Dismiss"',
    description: "The button's name for a screen reader. Translate it with your page.",
  },
};

export default {
  kind: "component",
  id: "alert-actions",
  title: "Alert Actions",
  description: "Buttons, a close button and three looks for Alert.",
  category: "feedback",
  keywords: ["dismissible alert", "close alert", "alert button", "banner", "retry", "solid alert"],
  imports: [
    "AlertActions",
    "AlertClose",
    "AlertDescription",
    "AlertTitle",
    "Button",
    "DismissibleAlert",
  ],
  usage:
    'export function PaymentAlert() {\n  return (\n    <DismissibleAlert variant="warning">\n      <AlertTitle>Your card runs out this month</AlertTitle>\n      <AlertDescription>Add a new one to keep your plan.</AlertDescription>\n      <AlertActions>\n        <Button size="sm" variant="outline">\n          Update card\n        </Button>\n      </AlertActions>\n      <AlertClose />\n    </DismissibleAlert>\n  );\n}',
  examples: [
    "alert-actions-basic",
    "alert-actions-closable",
    "alert-actions-inline",
    "alert-actions-looks",
    "alert-actions-controlled",
  ],
  notes: [
    {
      id: "which-alert",
      title: "Alert or DismissibleAlert",
      text: "`AlertActions` goes into either. `AlertClose` needs a `DismissibleAlert`, which takes every prop of Alert and holds whether it is open. Put it last: it stands in the corner wherever it is written, and is then read after the text and the other buttons.",
    },
    {
      id: "remember",
      title: "Closed for good",
      text: "The alert is back when the page loads again. To keep it away, remember that it was closed and leave it out from then on:",
      code: "<DismissibleAlert\n  open={!hidden}\n  onOpenChange={() => {\n    setHidden(true);\n    saveHidden();\n  }}\n>",
    },
    {
      id: "solid-buttons",
      title: "Buttons on a solid alert",
      text: "Outline, ghost and link Buttons take the text colour of a solid Alert. A destructive one on a solid error can't be told from the alert.",
    },
  ],
  props: [
    {
      component: "DismissibleAlert",
      rows: dismissibleProps,
      inherits: {
        text: "Also takes every prop of",
        label: "Alert",
        href: "/docs/components/alert/",
      },
    },
    { component: "Alert", rows: alertProps },
    { component: "AlertActions", rows: actionsProps, inherits: renderNote("div") },
    {
      component: "AlertClose",
      rows: closeProps,
      inherits: {
        text: "Also takes the props of Button but size and loading. A press whose onClick calls preventDefault() doesn't close the alert. More in",
        label: "Base UI Button",
        href: baseUi("button"),
      },
    },
  ],
  variants: {
    axes: {
      appearance: ["card", "soft", "solid"],
      variant: ["default", "info", "success", "warning", "error"],
      size: ["sm", "md"],
      placement: ["below", "end"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the close button, closes the alert." },
    { keys: "Tab", action: "Moves through the buttons, the close button last." },
  ],
  accessibility:
    "The alert keeps its role, so a screen reader reads its buttons with the text: use two short labels at most. Closed from the keyboard, it hands the focus to the next control on the page, or to the one before, and stays inside a dialog. Closed with a mouse or a finger, it leaves the focus alone. Escape doesn't close it, since it isn't a popup. An alert that opens again is announced again.",
  motion: "A closing alert folds and fades over 150 ms. With reduced motion it goes at once.",
} as const satisfies Item;

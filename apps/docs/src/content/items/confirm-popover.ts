import type {
  ConfirmPopoverContentProps,
  ConfirmPopoverLabels,
  ConfirmPopoverProps,
  ConfirmPopoverTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { alignRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootRows: PropDocs<
  Pick<
    ConfirmPopoverProps,
    "onConfirm" | "skip" | "disabled" | "returnFocus" | "open" | "defaultOpen" | "onOpenChange"
  >
> = {
  onConfirm: {
    type: "() => unknown",
    description:
      "Does it. With a promise the popover stays and its button loads until that settles. If it rejects, the popover says the error's message, and people can try again. Required.",
  },
  skip: {
    type: "boolean | (() => boolean)",
    default: "false",
    description:
      "Runs onConfirm at once, without a question, as when there is nothing to lose. A function is asked at each press. If onConfirm then fails, the popover opens and says why.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether the trigger is out of use.",
  },
  returnFocus: {
    type: "() => HTMLElement | null | undefined",
    description:
      "What gets the focus when the trigger has gone with its row. Without it: the same control in the next row, or in the one before, or else the list.",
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
};

const triggerRows: PropDocs<Pick<ConfirmPopoverTriggerProps, "render" | "disabled">> = {
  render: {
    type: "ReactElement | function",
    description: "What to press, usually a Button. The trigger has no classes of its own.",
  },
  disabled: {
    type: "boolean",
    description: "Whether this trigger is out of use. Goes before the one of ConfirmPopover.",
  },
};

const contentRows: PropDocs<
  Pick<
    ConfirmPopoverContentProps,
    | "title"
    | "description"
    | "action"
    | "cancel"
    | "variant"
    | "icon"
    | "side"
    | "align"
    | "labels"
    | "container"
  >
> = {
  title: { type: "ReactNode", description: "The question, which names the popover. Required." },
  description: { type: "ReactNode", description: "What will happen. Read out after the title." },
  action: {
    type: "ReactNode",
    default: '"Confirm"',
    description: 'The text of the button that goes ahead: a verb, such as "Remove".',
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
      "destructive is for what takes something away: a red button, and the focus starts on Cancel.",
  },
  icon: {
    type: "ReactNode",
    description:
      "Stands before the title. By default a question mark, or a warning sign when it is destructive. null for none.",
  },
  side: sideRow("the popover", "the trigger", '"top"'),
  align: alignRow("the popover", "the trigger"),
  labels: {
    type: "Partial<ConfirmPopoverLabels>",
    description: "The popover's own words, for another language. See the table below.",
  },
  container: containerRow("the popover"),
};

const labelRows: PropDocs<ConfirmPopoverLabels> = {
  failed: {
    type: "string",
    default: "Something went wrong.",
    description: "Said when onConfirm fails without a message.",
  },
  retry: {
    type: "string",
    default: "Try again",
    description: "The text of the action button after a failure.",
  },
};

export default {
  kind: "component",
  id: "confirm-popover",
  title: "Confirm Popover",
  description: "A small question right beside the button that was pressed.",
  category: "overlays",
  keywords: [
    "popconfirm",
    "are you sure",
    "inline confirmation",
    "delete confirmation",
    "remove a row",
    "confirm button",
  ],
  imports: ["Button", "ConfirmPopover", "ConfirmPopoverContent", "ConfirmPopoverTrigger"],
  usage:
    'export function RemoveMember({ onRemove }: { onRemove: () => Promise<void> }) {\n  return (\n    <ConfirmPopover onConfirm={onRemove}>\n      <ConfirmPopoverTrigger render={<Button variant="outline" />}>Remove</ConfirmPopoverTrigger>\n      <ConfirmPopoverContent\n        variant="destructive"\n        title="Remove this member?"\n        description="You can invite them again at any time."\n        action="Remove"\n      />\n    </ConfirmPopover>\n  );\n}',
  clientUsage: true,
  examples: [
    "confirm-popover-basic",
    "confirm-popover-async",
    "confirm-popover-in-a-table",
    "confirm-popover-skip",
  ],
  exampleTitles: {
    "confirm-popover-basic": "Removing a member",
    "confirm-popover-async": "Fails, and is tried again",
    "confirm-popover-in-a-table": "In each row of a table",
    "confirm-popover-skip": "Asks only when there is something to lose",
  },
  notes: [
    {
      id: "which",
      title: "This, a dialog, or an undo",
      text: "This is for small steps that people take often and can take back with a little work, such as removing one member. For what can't be undone, or touches more than one thing, use Confirm: a dialog is harder to answer by habit. Best of all is not to ask: do it at once and offer Undo in a Toast.",
    },
    {
      id: "focus",
      title: "When the row goes",
      text: "The trigger goes with its row, and a keyboard would be back at the top of the page. So the focus moves to the same control in the next row, or in the one before, or to the list. It finds rows by `tr`, `li` and their roles. In a list that is built of plain `div`s, or to move it elsewhere, pass `returnFocus`.",
      code: "<ConfirmPopover onConfirm={remove} returnFocus={() => searchField.current}>",
    },
    {
      id: "menu",
      title: "Not in a menu",
      text: "A menu closes on a press, and the popover's trigger with it. In a Menu call `confirm()` instead.",
      code: '<MenuItem\n  onClick={() => confirm({ title: "Remove Mara?", action: "Remove", onConfirm: remove })}\n>\n  Remove\n</MenuItem>',
    },
    {
      id: "result",
      title: "Say what happened",
      text: "The popover closes when `onConfirm` is done. Where the page itself doesn't show the result, say it in a Toast.",
    },
  ],
  props: [
    { component: "ConfirmPopover", rows: rootRows },
    {
      component: "ConfirmPopoverTrigger",
      rows: triggerRows,
      inherits: everyPropOf("popover", "Base UI Popover.Trigger"),
    },
    {
      component: "ConfirmPopoverContent",
      rows: contentRows,
      inherits: {
        text: "Also takes the other props of PopoverContent. See",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    { component: "labels", rows: labelRows },
  ],
  // Loading and the message after a failure come from onConfirm, so no prop asks for them.
  variants: {
    axes: {
      variant: ["default", "destructive"],
      side: ["top", "right", "bottom", "left"],
      icon: ["with", "without"],
    },
    except: [
      {
        when: { side: ["right", "bottom", "left"], icon: ["without"] },
        why: "The icon looks the same on every side.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, asks. On a button, answers." },
    { keys: "Tab", action: "Moves between the two buttons. Focus stays inside." },
    { keys: "Escape", action: "Closes it, as Cancel does. Not while onConfirm runs." },
  ],
  accessibility:
    "Read as a dialog, named by its question and described by its text. The focus starts on Cancel when it is destructive, else on the action, and stays inside until there is an answer. The Enter key that opened it doesn't answer while it is held down. An error takes the place of the text and is read out at once. On closing, the focus goes back to the trigger, or to the next row when that has gone. The two buttons are 44px high where people point with a finger.",
  motion:
    "It fades and scales in over 150 ms with its arrow. With reduced motion it is there and gone at once.",
  variables: [
    {
      name: "--glowyx-confirm-popover-pad",
      default: "0.75rem",
      description: "The space inside it.",
      part: "confirm-popover-content",
    },
  ],
} as const satisfies Item;

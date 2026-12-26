import type {
  ResponsivePopoverContentProps,
  ResponsivePopoverFooterOwnProps,
  ResponsivePopoverProps,
  ResponsivePopoverTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import { alignRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<ResponsivePopoverProps> = {
  breakpoint: {
    type: "string",
    default: '"(min-width: 40rem)"',
    description: "The media query of the screens on which it is a popover. On all others, a sheet.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description:
      "Whether it starts open, when you do not control it. On a page that a server drew, it opens once the screen is known.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      "Called when it opens or closes, in either form. details.cancel() keeps it as it is.",
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description: "Called once it has opened or closed, after the movement.",
  },
  snapPoints: {
    type: "(number | string)[]",
    description:
      "The heights at which the sheet rests, as on Bottom Sheet. The popover has the height of its content.",
  },
  children: {
    type: "ReactNode | ((state: { payload }) => ReactNode)",
    description:
      "The parts. With several triggers, a function that gets the payload of the one that opened it.",
  },
};

const triggerProps: PropDocs<Pick<ResponsivePopoverTriggerProps, "payload" | "openOnHover">> = {
  payload: {
    type: "any",
    description: "What the root's function gets when this trigger has opened it.",
  },
  openOnHover: {
    type: "boolean",
    default: "false",
    description: "Opens the popover under a mouse too. The sheet always wants a press.",
  },
};

const contentProps: PropDocs<
  Pick<
    ResponsivePopoverContentProps,
    | "size"
    | "arrow"
    | "side"
    | "align"
    | "sideOffset"
    | "showHandle"
    | "closeLabel"
    | "handleLabels"
    | "initialFocus"
    | "container"
  >
> = {
  size: {
    type: '"sm" | "md" | "lg" | "auto" | "trigger"',
    default: '"md"',
    description:
      "The popover's width: 16, 18 or 24rem, as wide as its content, or as its trigger. The sheet is as wide as the phone.",
  },
  arrow: {
    type: "boolean",
    default: "false",
    description: "Points at the trigger with a small arrow, in the popover only.",
  },
  side: sideRow("the popover", "the trigger"),
  align: alignRow("the popover", "the trigger"),
  sideOffset: sideOffsetRow("the popover", "the trigger"),
  showHandle: {
    type: "boolean",
    default: "true",
    description: "Shows the handle at the top of the sheet.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "Names the sheet's handle, which closes it, for your language.",
  },
  handleLabels: {
    type: "Partial<BottomSheetHandleLabels>",
    description: "The words of the handle in a sheet with several heights. See Bottom Sheet.",
  },
  initialFocus: {
    type: "RefObject<HTMLElement | null> | boolean | function",
    description:
      "What gets the focus on opening, in both forms. Without it, the first control in the popover, and the sheet itself in the sheet.",
  },
  container: containerRow("it"),
};

const footerProps: PropDocs<ResponsivePopoverFooterOwnProps> = {
  sheetOnly: {
    type: "boolean",
    default: "false",
    description:
      "Leaves the footer out of the popover, for a Done button: a popover closes by a press beside it, which a sheet over the whole phone hardly shows.",
  },
};

export default {
  kind: "component",
  id: "responsive-popover",
  title: "Responsive Popover",
  description: "A popover on wide screens that is a bottom sheet on phones.",
  category: "overlays",
  keywords: ["mobile popover", "adaptive popover", "filter sheet", "dropdown", "sheet", "picker"],
  imports: [
    "Button",
    "ResponsivePopover",
    "ResponsivePopoverBody",
    "ResponsivePopoverClose",
    "ResponsivePopoverContent",
    "ResponsivePopoverFooter",
    "ResponsivePopoverHeader",
    "ResponsivePopoverTitle",
    "ResponsivePopoverTrigger",
  ],
  usage:
    'export function SortBy() {\n  return (\n    <ResponsivePopover>\n      <ResponsivePopoverTrigger render={<Button variant="outline" />}>Sort</ResponsivePopoverTrigger>\n      <ResponsivePopoverContent>\n        <ResponsivePopoverHeader>\n          <ResponsivePopoverTitle>Sort by</ResponsivePopoverTitle>\n        </ResponsivePopoverHeader>\n        <ResponsivePopoverBody>Newest first</ResponsivePopoverBody>\n        <ResponsivePopoverFooter sheetOnly>\n          <ResponsivePopoverClose render={<Button />}>Done</ResponsivePopoverClose>\n        </ResponsivePopoverFooter>\n      </ResponsivePopoverContent>\n    </ResponsivePopover>\n  );\n}',
  examples: [
    "responsive-popover-filters",
    "responsive-popover-columns",
    "responsive-popover-picker",
  ],
  exampleTitles: {
    "responsive-popover-filters": "Filters, and a button to apply them",
    "responsive-popover-columns": "Changes that hold at once",
    "responsive-popover-picker": "One choice from a list",
  },
  notes: [
    {
      id: "which-one",
      title: "Which of them to take",
      text: "Responsive Popover is for something small that belongs to the button it opens from: filters, a colour, a list of columns. The page behind stays in use on a wide screen. Responsive Dialog is for something people have to finish or give up, such as a form, and blocks the page on every screen. For a list of commands take Menu.",
    },
    {
      id: "form",
      title: "Which form it takes",
      text: "It is settled when it opens, and stays until it has closed. Turning a phone or making the window smaller doesn't change it, so nothing that was ticked is lost. The next time it opens, it takes the form that fits then.",
    },
    {
      id: "closing",
      title: "Closing is not cancelling",
      text: "A sheet that is swiped away has only been closed. If changes hold at once, they stay. If they should wait for an Apply button, keep them in a state of their own and begin that anew when it opens, as the first example does.",
    },
    {
      id: "differences",
      title: "Larger rows on a phone",
      text: "The content has `data-mode`, so a class on anything inside can ask for the form it is in. For more than looks, `useResponsivePopover()` gives the same to a component inside.",
      code: '<Label className="py-1.5 in-data-[mode=sheet]:min-h-12">…</Label>;\n\nfunction Hint() {\n  const { mode } = useResponsivePopover();\n  return <p>{mode === "sheet" ? "Swipe down to close." : "Press Escape to close."}</p>;\n}',
    },
    {
      id: "slots",
      title: "Styling its parts",
      text: "The parts are those of Popover or Bottom Sheet, with their `data-slot`: `popover-footer` in the one form, `bottom-sheet-footer` in the other. What you have styled there holds here too.",
    },
  ],
  props: [
    { component: "ResponsivePopover", rows: rootProps },
    {
      component: "ResponsivePopoverTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes every prop, but for handle, of",
        label: "Base UI Popover",
        href: baseUi("popover"),
      },
    },
    { component: "ResponsivePopoverContent", rows: contentProps },
    { component: "ResponsivePopoverFooter", rows: footerProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      form: ["popover", "sheet"],
      size: ["sm", "md", "lg", "auto", "trigger"],
      arrow: ["without", "with"],
    },
    except: [
      {
        when: { form: ["sheet"], size: ["sm", "lg", "auto", "trigger"] },
        why: "The size is the popover's. A sheet is as wide as the phone.",
      },
      {
        when: { form: ["sheet"], arrow: ["with"] },
        why: "A sheet has nothing to point at.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens it, and closes the popover again." },
    {
      keys: "Tab, Shift + Tab",
      action: "Move between the controls inside. The sheet keeps them in.",
    },
    { keys: "Enter or Space", action: "On the sheet's handle, closes the sheet." },
    { keys: "Escape", action: "Closes it and returns focus to the trigger." },
  ],
  accessibility:
    "In both forms it is a dialog named by ResponsivePopoverTitle, and modal only as a sheet. Without a title it takes the trigger's name, and the console says so in development. The popover puts the focus on its first control. The sheet takes it itself, because a field would bring up the phone's keyboard. Both give it back on closing. Links and buttons in the sheet's footer are 44px high.",
  motion:
    "The popover fades and scales in over 150 ms, the sheet slides up over 250 ms and follows the finger. With reduced motion both are there at once.",
} as const satisfies Item;

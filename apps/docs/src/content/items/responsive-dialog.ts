import type { ResponsiveDialogContentProps, ResponsiveDialogProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<
  Pick<
    ResponsiveDialogProps,
    "breakpoint" | "open" | "defaultOpen" | "onOpenChange" | "dismissible" | "snapPoints"
  >
> = {
  breakpoint: {
    type: "string",
    default: '"(min-width: 40rem)"',
    description: "The media query of the screens on which it is a dialog. On all others, a sheet.",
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
    description: "Called when it opens or closes.",
  },
  dismissible: {
    type: "boolean",
    default: "true",
    description:
      "false keeps it open on Escape, on a press outside and on a swipe. Only its own buttons close it then.",
  },
  snapPoints: {
    type: "(number | string)[]",
    description:
      "The heights at which the sheet rests, as on Bottom Sheet. The dialog has the height of its content.",
  },
};

const contentProps: PropDocs<
  Pick<
    ResponsiveDialogContentProps,
    | "size"
    | "scroll"
    | "position"
    | "showCloseButton"
    | "closeLabel"
    | "showHandle"
    | "handleLabels"
    | "initialFocus"
    | "container"
  >
> = {
  size: {
    type: '"sm" | "md" | "lg" | "xl" | "full"',
    default: '"md"',
    description: "The dialog's greatest width: 24, 32, 48 or 64rem, or the whole window.",
  },
  scroll: {
    type: '"page" | "body"',
    default: '"page"',
    description:
      "What scrolls in a high dialog: all of it, or only the body between the title and the buttons. In the sheet it is always the body.",
  },
  position: {
    type: '"center" | "top"',
    default: '"center"',
    description: "Where the dialog stands. top holds its upper edge still while its content grows.",
  },
  showCloseButton: {
    type: "boolean",
    default: "true",
    description: "Shows the dialog's close button in the corner. The sheet has its handle.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "Names the dialog's close button and the sheet's handle, for your language.",
  },
  showHandle: {
    type: "boolean",
    default: "true",
    description: "Shows the handle at the top of the sheet.",
  },
  handleLabels: {
    type: "Partial<BottomSheetHandleLabels>",
    description: "The words of the handle in a sheet with several heights. See Bottom Sheet.",
  },
  initialFocus: {
    type: "RefObject<HTMLElement | null> | boolean | function",
    description:
      "What gets the focus on opening, in both forms. Without it, the first field in the dialog, and the sheet itself in the sheet.",
  },
  container: containerRow("it"),
};

export default {
  kind: "component",
  id: "responsive-dialog",
  title: "Responsive Dialog",
  description: "A dialog on wide screens that is a bottom sheet on phones.",
  category: "overlays",
  keywords: ["modal", "drawer dialog", "mobile dialog", "credenza", "adaptive", "sheet"],
  imports: [
    "Button",
    "ResponsiveDialog",
    "ResponsiveDialogBody",
    "ResponsiveDialogClose",
    "ResponsiveDialogContent",
    "ResponsiveDialogFooter",
    "ResponsiveDialogHeader",
    "ResponsiveDialogTitle",
    "ResponsiveDialogTrigger",
  ],
  usage:
    'export function ShareDialog() {\n  return (\n    <ResponsiveDialog>\n      <ResponsiveDialogTrigger render={<Button variant="outline" />}>Share</ResponsiveDialogTrigger>\n      <ResponsiveDialogContent>\n        <ResponsiveDialogHeader>\n          <ResponsiveDialogTitle>Share this list</ResponsiveDialogTitle>\n        </ResponsiveDialogHeader>\n        <ResponsiveDialogBody>Everybody with the link can read it.</ResponsiveDialogBody>\n        <ResponsiveDialogFooter>\n          <ResponsiveDialogClose render={<Button />}>Copy link</ResponsiveDialogClose>\n        </ResponsiveDialogFooter>\n      </ResponsiveDialogContent>\n    </ResponsiveDialog>\n  );\n}',
  examples: ["responsive-dialog-basic", "responsive-dialog-picker", "responsive-dialog-whats-new"],
  exampleTitles: { "responsive-dialog-whats-new": "What's new" },
  notes: [
    {
      id: "form",
      title: "Which form it takes",
      text: "It is settled when it opens, and stays until it has closed. Turning a phone or making the window smaller doesn't change it, so a half-written form is never lost. The next time it opens, it takes the form that fits then.",
    },
    {
      id: "body",
      title: "Everything goes into the body",
      text: 'Between the header and the footer, put your content into ResponsiveDialogBody. In the sheet it has the padding and it is what scrolls. A form goes around the body and the footer, with `className="contents"`, so that the submit button is in it.',
    },
    {
      id: "differences",
      title: "Something else on a phone",
      text: "`useResponsiveDialog()` tells a component inside which form it is in. For what only looks different, CSS does: the content has `data-mode`.",
      code: 'function Hint() {\n  const { mode } = useResponsiveDialog();\n  return <p>{mode === "sheet" ? "Swipe down to close." : "Press Escape to close."}</p>;\n}',
    },
    {
      id: "slots",
      title: "Styling its parts",
      text: "The parts are those of Dialog or Bottom Sheet, with their `data-slot`: `dialog-footer` in the one form, `bottom-sheet-footer` in the other. What you have styled there holds here too.",
    },
  ],
  props: [
    {
      component: "ResponsiveDialog",
      rows: rootProps,
      inherits: {
        text: "Takes every prop of Bottom Sheet too. For the other props of its parts, see",
        label: "Base UI Dialog",
        href: baseUi("dialog"),
      },
    },
    { component: "ResponsiveDialogContent", rows: contentProps },
  ],
  variants: {
    axes: {
      form: ["dialog", "sheet"],
      size: ["sm", "md", "lg", "xl", "full"],
    },
    except: [
      {
        when: { form: ["sheet"], size: ["sm", "lg", "xl", "full"] },
        why: "The size is the dialog's. A sheet is as wide as the phone.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens it." },
    { keys: "Tab, Shift + Tab", action: "Move between the controls inside." },
    { keys: "Enter or Space", action: "On the sheet's handle, closes the sheet." },
    { keys: "Escape", action: "Closes it and returns focus to the trigger." },
  ],
  accessibility:
    "In both forms it is a dialog named by ResponsiveDialogTitle, which keeps the focus inside and gives it back on closing. The dialog puts the focus in its first field. The sheet takes it itself, because a field would bring up the phone's keyboard over what one should read first. Links and buttons in the sheet's footer are 44px high.",
  motion:
    "The dialog fades and scales in over 150 ms, the sheet slides up over 250 ms and follows the finger. With reduced motion both are there at once.",
} as const satisfies Item;

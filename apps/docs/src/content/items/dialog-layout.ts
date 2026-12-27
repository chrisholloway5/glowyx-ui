import type { AlertDialogContentProps, DialogContentProps, DialogFooterProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const contentProps: PropDocs<Pick<DialogContentProps, "size" | "scroll" | "position">> = {
  size: {
    type: '"sm" | "md" | "lg" | "xl" | "full"',
    default: '"md"',
    description:
      "How wide it may get: 24, 32, 48 or 64rem, or the whole window. On a phone full has no margin.",
  },
  scroll: {
    type: '"page" | "body"',
    default: '"page"',
    description:
      "What scrolls when it is higher than the screen: the whole dialog, or only DialogBody.",
  },
  position: {
    type: '"center" | "top"',
    default: '"center"',
    description: "top holds its upper edge still while its content grows and shrinks.",
  },
};

const dividedProps: PropDocs<Pick<DialogFooterProps, "divided">> = {
  divided: {
    type: "boolean",
    default: "false",
    description:
      "With scroll body, keeps the line towards the body there always. Without it the line shows only while there is more that way.",
  },
};

const alertProps: PropDocs<Pick<AlertDialogContentProps, "size">> = {
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How wide it may get: 22 or 28rem.",
  },
};

export default {
  kind: "component",
  id: "dialog-layout",
  title: "Dialog Layout",
  description: "Sizes for Dialog, and a body that scrolls between a fixed head and foot.",
  category: "overlays",
  keywords: [
    "dialog size",
    "scrollable dialog",
    "sticky footer",
    "full screen dialog",
    "large modal",
    "dialog body",
  ],
  imports: [
    "Button",
    "Dialog",
    "DialogBody",
    "DialogClose",
    "DialogContent",
    "DialogFooter",
    "DialogHeader",
    "DialogTitle",
    "DialogTrigger",
  ],
  usage:
    'export function TermsDialog() {\n  return (\n    <Dialog>\n      <DialogTrigger render={<Button variant="outline" />}>Read the terms</DialogTrigger>\n      <DialogContent size="lg" scroll="body">\n        <DialogHeader>\n          <DialogTitle>Terms</DialogTitle>\n        </DialogHeader>\n        <DialogBody>As long as you like.</DialogBody>\n        <DialogFooter>\n          <DialogClose render={<Button />}>I agree</DialogClose>\n        </DialogFooter>\n      </DialogContent>\n    </Dialog>\n  );\n}',
  examples: [
    "dialog-layout-sizes",
    "dialog-layout-long-body",
    "dialog-layout-form",
    "dialog-layout-full",
    "dialog-layout-top",
  ],
  picture: { example: "dialog-layout-form" },
  notes: [
    {
      id: "form",
      title: "A form round the body and the buttons",
      text: 'The parts have to stand directly in the dialog\'s column. A form around DialogBody and DialogFooter would take that place, so give it `className="contents"`: it then has no box of its own, and still sends its fields.',
      code: '<DialogContent scroll="body">\n  <DialogHeader>…</DialogHeader>\n  <form className="contents" onSubmit={save}>\n    <DialogBody>…</DialogBody>\n    <DialogFooter>\n      <Button type="submit">Save</Button>\n    </DialogFooter>\n  </form>\n</DialogContent>',
    },
    {
      id: "own-width",
      title: "Another width",
      text: "A class on DialogContent wins over its size: `max-w-2xl` gives one between md and lg.",
    },
    {
      id: "which-scroll",
      title: "Which one to choose",
      text: 'Choose `scroll="body"` when the buttons should be in reach all the time: forms, terms, long lists. Leave it out for a short text. On a screen with hardly any height, such as a phone on its side with the keyboard open, the whole dialog scrolls either way.',
    },
  ],
  props: [
    {
      component: "DialogContent",
      rows: contentProps,
      inherits: {
        text: "The other props of DialogContent are on the page of",
        label: "Dialog",
        href: "/docs/components/dialog/",
      },
    },
    { component: "DialogBody", rows: { render: renderRow }, inherits: renderNote("div") },
    { component: "DialogHeader and DialogFooter", rows: dividedProps },
    { component: "AlertDialogContent", rows: alertProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg", "xl", "full"],
      scroll: ["page", "body"],
      position: ["center", "top"],
      divided: [false, true],
    },
    except: [
      {
        when: { size: ["full"], position: ["top"] },
        why: "It fills the window, so it has no place.",
      },
      {
        when: { scroll: ["page"], divided: [true] },
        why: "The lines belong to a body that scrolls.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Stops at the body too when it scrolls and holds nothing else to focus.",
    },
    { keys: "Arrow keys, Page Up, Page Down", action: "Scroll the body while it has the focus." },
    { keys: "Escape", action: "Closes the dialog." },
  ],
  accessibility:
    "A body that scrolls and has nothing to focus becomes a region named by the dialog's title, so the keyboard reaches it. One that fits stays a plain element.",
  motion: "Opens as every Dialog does. Nothing here adds to it.",
} as const satisfies Item;

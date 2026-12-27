import type { PopoverContentProps, PopoverHeaderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const contentRows: PropDocs<Pick<PopoverContentProps, "size" | "padding" | "collisionAvoidance">> =
  {
    size: {
      type: '"sm" | "md" | "lg" | "auto" | "trigger"',
      default: '"md"',
      description:
        "sm is 16rem wide with less padding, md 18rem, lg 24rem. auto is as wide as its content, up to 32rem, and trigger as wide as its trigger, but at least 12rem. None is wider than the screen.",
    },
    padding: {
      type: '"md" | "none"',
      default: '"md"',
      description:
        "none lets a list or a picture go to the edge. PopoverHeader and PopoverFooter keep a padding of their own then.",
    },
    collisionAvoidance: {
      type: "CollisionAvoidance",
      description:
        'What it does where there is no room: by default it changes to the other side. { side: "none" } keeps it on its side.',
    },
  };

const headerRows: PropDocs<PopoverHeaderOwnProps> = {
  showCloseButton: {
    type: "boolean",
    default: "false",
    description: "Shows an icon button that closes the popover. Give a popover with a form one.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The name of the close button for screen readers.",
  },
};

const partRows = { render: renderRow, className: classNameRow };

export default {
  kind: "component",
  id: "popover-layout",
  title: "Popover Layout",
  description: "An arrow, five widths, and a body that scrolls between a fixed head and foot.",
  category: "overlays",
  keywords: [
    "popover arrow",
    "popover caret",
    "scrollable popover",
    "popover footer",
    "popover close button",
    "filter popover",
    "same width as trigger",
  ],
  imports: [
    "Button",
    "Popover",
    "PopoverArrow",
    "PopoverBody",
    "PopoverContent",
    "PopoverFooter",
    "PopoverHeader",
    "PopoverTitle",
    "PopoverTrigger",
  ],
  usage:
    'export function ReleaseNotes({ notes }: { notes: string[] }) {\n  return (\n    <Popover>\n      <PopoverTrigger render={<Button variant="outline" />}>What changed</PopoverTrigger>\n      <PopoverContent size="lg">\n        <PopoverArrow />\n        <PopoverHeader showCloseButton>\n          <PopoverTitle>What changed</PopoverTitle>\n        </PopoverHeader>\n        <PopoverBody>\n          {notes.map((note) => (\n            <p key={note}>{note}</p>\n          ))}\n        </PopoverBody>\n        <PopoverFooter>\n          <Button size="sm">See all versions</Button>\n        </PopoverFooter>\n      </PopoverContent>\n    </Popover>\n  );\n}',
  examples: [
    "popover-layout-arrow",
    "popover-layout-filters",
    "popover-layout-form",
    "popover-layout-edge-to-edge",
    "popover-layout-sizes",
  ],
  picture: { example: "popover-layout-form", whole: true },
  exampleTitles: {
    "popover-layout-arrow": "An arrow on each side",
    "popover-layout-filters": "A long list, and buttons that stay",
    "popover-layout-form": "A small form with a close button",
    "popover-layout-edge-to-edge": "A list that goes to the edge",
    "popover-layout-sizes": "Five widths",
  },
  notes: [
    {
      id: "scrolling",
      title: "What scrolls",
      text: "With a `PopoverBody` the popover is a column no higher than the free space, and only the body scrolls. Without one it scrolls as a whole, as every Popover does. On a very low screen, such as a phone on its side, it scrolls as a whole in any case, since the head and the foot would leave no room between them.",
    },
    {
      id: "form",
      title: "A form round the parts",
      text: "Give a form that stands round `PopoverBody` and `PopoverFooter` the class `contents`, so that both are still parts of the popover's column.",
      code: '<PopoverContent>\n  <Form className="contents">\n    <PopoverBody>…</PopoverBody>\n    <PopoverFooter>…</PopoverFooter>\n  </Form>\n</PopoverContent>',
    },
    {
      id: "height",
      title: "A height of your own",
      text: "The free space can be a whole screen. To end a list earlier, give `PopoverContent` a `max-height` that still knows the free space.",
      code: '<PopoverContent className="max-h-[min(24rem,var(--available-height))]">',
    },
    {
      id: "arrow",
      title: "The arrow",
      text: "`PopoverArrow` may stand anywhere in the content, and is drawn beside the popover. The popover moves away by the arrow's height, so `sideOffset` still is the gap you see. Where the arrow would come too close to a round corner, the popover moves along a little. With a background of your own on the popover, give the arrow the same: its shape is filled by `[&>svg]:fill-…`.",
    },
  ],
  props: [
    {
      component: "PopoverContent",
      rows: contentRows,
      inherits: {
        text: "Its other props are on the page of",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    {
      component: "PopoverHeader",
      rows: { ...headerRows, ...partRows },
      inherits: renderNote("div"),
    },
    { component: "PopoverBody", rows: { className: classNameRow } },
    { component: "PopoverFooter", rows: partRows, inherits: renderNote("div") },
    {
      component: "PopoverArrow",
      rows: { className: classNameRow },
      inherits: everyPropOf("popover", "Base UI Popover.Arrow"),
    },
  ],
  // The arrow is a part that is put in, not a prop.
  variants: {
    axes: {
      size: ["sm", "md", "lg", "auto", "trigger"],
      padding: ["md", "none"],
      arrow: ["without", "with"],
      side: ["top", "right", "bottom", "left"],
    },
    except: [
      {
        when: { side: ["top", "right", "left"], size: ["md", "lg", "auto", "trigger"] },
        why: "Each side looks the same at every size, so the sides are drawn small.",
      },
      {
        when: { side: ["top", "right", "left"], arrow: ["without"] },
        why: "Without an arrow a popover looks the same on every side.",
      },
      {
        when: { size: ["auto"], padding: ["none"] },
        why: "A list or a picture that goes to the edge needs a width.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Enter or Space",
      action: "On the trigger, opens the popover and moves focus into it.",
    },
    {
      keys: "Tab",
      action:
        "Moves through what is in it. A body that scrolls with nothing to focus in it is a stop itself, and the arrow keys scroll it.",
    },
    { keys: "Escape", action: "Closes it and returns focus to the trigger." },
  ],
  accessibility:
    "It stays the dialog that a Popover is, named by PopoverTitle. The close button comes before the content, but the focus starts on what follows it, so that people land in the first field. By touch it starts on the popover, and the keyboard stays shut. The arrow is hidden from screen readers. While the body scrolls and holds nothing to focus, it is a region with the title's name, so that it can be scrolled by keyboard. In forced colours the popover and its arrow have an outline.",
  motion:
    "The arrow fades in with the popover over 150 ms, and the lines under the head and over the foot fade. With reduced motion all of it is there at once.",
} as const satisfies Item;

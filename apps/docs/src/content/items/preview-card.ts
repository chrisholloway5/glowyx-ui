import type { PreviewCardContentProps, PreviewCardProps, PreviewCardTriggerProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { alignRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const previewCardProps: PropDocs<Pick<PreviewCardProps, "open" | "defaultOpen" | "onOpenChange">> =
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

const previewCardTriggerProps: PropDocs<
  Pick<PreviewCardTriggerProps, "href" | "delay" | "closeDelay">
> = {
  href: {
    type: "string",
    description: "Where the link goes. The card previews this page.",
  },
  delay: {
    type: "number",
    default: "600",
    description: "How long the pointer rests on the link before the card opens, in milliseconds.",
  },
  closeDelay: {
    type: "number",
    default: "300",
    description: "How long the card stays after the pointer leaves, in milliseconds.",
  },
};

const previewCardContentProps: PropDocs<
  Pick<PreviewCardContentProps, "side" | "sideOffset" | "align" | "container">
> = {
  side: {
    ...sideRow("the preview card", "the link"),
    description:
      'Which side of the link the preview card opens on. "left" and "right" suit wide screens: a phone has little room beside the link.',
  },
  sideOffset: sideOffsetRow("the preview card", "the link"),
  align: alignRow("the preview card", "the link"),
  container: containerRow("the preview card"),
};

export default {
  kind: "component",
  id: "preview-card",
  title: "Preview Card",
  description: "A preview of a link's destination that appears on hover.",
  category: "overlays",
  keywords: ["hover card", "link preview", "profile preview", "popup"],
  imports: ["PreviewCard", "PreviewCardContent", "PreviewCardTrigger"],
  usage:
    'export function BuiltOn() {\n  return (\n    <p>\n      Glowyx UI is built on{" "}\n      <PreviewCard>\n        <PreviewCardTrigger href="https://base-ui.com">Base UI</PreviewCardTrigger>\n        <PreviewCardContent>\n          <p className="font-medium text-sm">Base UI</p>\n          <p className="text-muted-foreground text-sm">\n            Unstyled, accessible components for building React apps.\n          </p>\n        </PreviewCardContent>\n      </PreviewCard>\n      .\n    </p>\n  );\n}',
  examples: ["preview-card-basic"],
  props: [
    {
      component: "PreviewCard",
      rows: previewCardProps,
      inherits: {
        text: "For the other props of PreviewCard and its parts, see",
        label: "Base UI Preview Card",
        href: baseUi("preview-card"),
      },
    },
    { component: "PreviewCardTrigger", rows: previewCardTriggerProps },
    { component: "PreviewCardContent", rows: previewCardContentProps },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Tab", action: "To the link, shows the preview. Focus stays on the link." },
    { keys: "Enter", action: "Follows the link." },
  ],
  accessibility:
    "The preview is for sighted mouse and keyboard users. Screen readers and touch screens get only the link, so put nothing in the card that the linked page doesn't also have.",
  motion:
    "The preview card fades and scales in over 150 ms; with reduced motion it appears at once.",
  variables: [
    {
      name: "--glowyx-preview-card-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, var(--radius))",
      description: "The corner.",
      part: "preview-card-content",
    },
    {
      name: "--glowyx-preview-card-width",
      default: "20rem",
      description: "The width.",
      part: "preview-card-content",
    },
    {
      name: "--glowyx-preview-card-pad",
      default: "1rem",
      description: "The space inside.",
      part: "preview-card-content",
    },
  ],
} as const satisfies Item;

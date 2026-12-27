import type { LinkAreaOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const areaProps: PropDocs<LinkAreaOwnProps> = {
  lift: {
    type: "boolean",
    default: "false",
    description:
      "Brings a soft glow, and some of the primary colour to a border, under the pointer and with focus.",
  },
  selectable: {
    type: "boolean",
    default: "false",
    description:
      "Lets people select the text of paragraphs. A press on a paragraph then doesn't open the link.",
  },
};

export default {
  kind: "component",
  id: "link-overlay",
  title: "Link Overlay",
  description: "Makes a whole card or row open one link, with other links in it still working.",
  category: "typography",
  keywords: [
    "clickable card",
    "card link",
    "link card",
    "clickable row",
    "stretched link",
    "block link",
  ],
  imports: ["LinkArea", "LinkOverlay"],
  usage:
    'export function Post() {\n  return (\n    <LinkArea>\n      <h3>\n        <LinkOverlay href="/posts/ovens">Baking in a small oven</LinkOverlay>\n      </h3>\n      <p>Four minutes to read</p>\n    </LinkArea>\n  );\n}',
  examples: ["link-overlay-card", "link-overlay-row", "link-overlay-selectable"],
  exampleTitles: {
    "link-overlay-card": "A card with other links in it",
    "link-overlay-row": "A row with a menu",
    "link-overlay-selectable": "Text that can be selected",
  },
  notes: [
    {
      id: "which-link",
      title: "One area, one link",
      text: "Put the `LinkOverlay` round the title, not round the whole card: its words are the link's name, and in a list of all links they stand alone. Every other link, button and field in the area works by itself and needs no class for it.",
    },
    {
      id: "router",
      title: "With your router",
      text: "`LinkOverlay` is a Link and takes the same props. Pass your router's link in `render`.",
      code: 'import NextLink from "next/link";\n\n<LinkOverlay render={<NextLink href="/posts/ovens" />}>Baking in a small oven</LinkOverlay>',
    },
    {
      id: "selecting",
      title: "Text under a link can't be selected",
      text: "A drag that starts on the area drags the link, as it does on any link. Where people copy something out of a card, such as a number, set `selectable`: paragraphs then lie above the link. They no longer open it, so leave enough of the card free.",
    },
    {
      id: "in-between",
      title: "When only a part of the card opens the link",
      text: "Something between `LinkArea` and `LinkOverlay` holds its surface: an element with `relative`, a transform, a filter or `@container`. In development the console says so, with both sizes. Move the class to the `LinkArea`, or the link out of that element.",
    },
    {
      id: "above",
      title: "Your own controls",
      text: "Links, buttons, fields, labels and elements with the role of a button, checkbox or switch lie above the link's surface. Anything else that has to be pressed or hovered needs `relative z-2`.",
    },
  ],
  props: [
    { component: "LinkArea", rows: areaProps, inherits: renderNote("div") },
    {
      component: "LinkOverlay",
      rows: {
        variant: {
          type: '"underline" | "quiet" | "plain"',
          default: '"plain"',
          description: "How the link looks. plain looks like the text around it.",
        },
      },
      inherits: {
        text: "Takes every other prop of a Link. More in",
        label: "Link",
        href: "/docs/components/link/",
      },
    },
  ],
  variants: {
    axes: { lift: [false, true], selectable: [false, true] },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the link, and then to the other controls in the area." },
    { keys: "Enter", action: "Follows the link." },
  ],
  accessibility:
    "One real link, named by its own words and not by all that the card says. Its focus is drawn round the whole area, with a line under its words, and a button inside has a focus of its own. A middle click, Ctrl and a click, dragging and the context menu are the browser's, since the surface belongs to the link. In forced colours the focus is an outline too.",
  motion: "With lift, the border and the glow fade in. With reduced motion they change at once.",
  variables: [
    {
      name: "--glowyx-link-overlay-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The edge of a card that lifts, under the pointer. Half of it lets the card's own through.",
      part: "link-area",
    },
    {
      name: "--glowyx-link-overlay-shadow",
      type: "shadow",
      default:
        "0 0.5rem 2rem -0.5rem color-mix(in oklab, var(--glow-1, var(--primary)) calc(30% + 25% * var(--glow-dark, 0)), transparent)",
      description: "The light round a card that lifts, under the pointer.",
      part: "link-area",
    },
  ],
} as const satisfies Item;

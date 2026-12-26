import type {
  ExpandingCardCloseOwnProps,
  ExpandingCardContentProps,
  ExpandingCardOwnProps,
  ExpandingCardSharedOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<ExpandingCardOwnProps> = {
  open: {
    type: "boolean",
    description: "Whether the large view is open, when you hold that yourself.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first. It then stands there without a flight.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      "Runs when it opens or closes. The details hold the reason and the event, and cancel() stops it.",
  },
  size: {
    type: '"md" | "lg" | "full"',
    default: '"md"',
    description:
      "How wide the view may get: 32 or 48rem, or the whole window. On a phone each of them fills the screen.",
  },
  duration: {
    type: "number",
    default: "0.4",
    description: "How long the way from the card to the view takes, in seconds.",
  },
};

const contentProps: PropDocs<Pick<ExpandingCardContentProps, "container">> = {
  container: containerRow("the view"),
};

const closeProps: PropDocs<ExpandingCardCloseOwnProps> = {
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The accessible name of the round button. Not used with children.",
  },
};

const sharedProps: PropDocs<ExpandingCardSharedOwnProps> = {
  name: {
    type: "string",
    description: "Names the part. The one of the same name on the other side is where it flies to.",
  },
};

export default {
  kind: "effect",
  id: "expanding-card",
  title: "Expanding Card",
  description: "A card that grows into a full view of itself and back.",
  category: "interactive-effects",
  keywords: [
    "expandable card",
    "shared element transition",
    "card to modal",
    "quick view",
    "morphing dialog",
    "zoom card",
  ],
  imports: [
    "CardContent",
    "ExpandingCard",
    "ExpandingCardClose",
    "ExpandingCardContent",
    "ExpandingCardPreview",
    "ExpandingCardShared",
    "ExpandingCardTitle",
    "ExpandingCardTrigger",
  ],
  usage:
    'export function Story() {\n  return (\n    <ExpandingCard>\n      <ExpandingCardPreview style={{ paddingTop: 0 }}>\n        <ExpandingCardShared name="cover" style={{ aspectRatio: "4 / 3" }}>\n          <img src="/ferry.jpg" alt="" />\n        </ExpandingCardShared>\n        <CardContent>\n          <h3>\n            <ExpandingCardTrigger>The last ferry</ExpandingCardTrigger>\n          </h3>\n        </CardContent>\n      </ExpandingCardPreview>\n      <ExpandingCardContent>\n        <ExpandingCardClose />\n        <ExpandingCardShared name="cover" style={{ aspectRatio: "16 / 9" }}>\n          <img src="/ferry.jpg" alt="A white ferry at dusk" />\n        </ExpandingCardShared>\n        <div style={{ padding: "1.5rem" }}>\n          <ExpandingCardTitle>The last ferry</ExpandingCardTitle>\n          <p>At ten past nine Runa casts off.</p>\n        </div>\n      </ExpandingCardContent>\n    </ExpandingCard>\n  );\n}',
  notes: [
    {
      id: "trigger",
      title: "The button is the title",
      text: "Put `ExpandingCardTrigger` round the title, inside its heading. The whole card opens the view, but a screen reader hears a short name and still finds the heading. Other links and buttons in the card work as usual.",
    },
    {
      id: "shared",
      title: "What travels",
      text: "Wrap a picture in `ExpandingCardShared` in the card and in the view, with the same `name`, and give each its size: `aspect-video`, or a height. It changes its box on the way and is never squeezed. Words can travel too: they move and don't change their size. All else fades.",
    },
    {
      id: "list",
      title: "Many cards",
      text: "Each card has its own `ExpandingCard`. Only the open one has a view in the page, so a list may hold a hundred. A card that was filtered out or is off screen when the view closes gets no flight: the view then fades.",
    },
    {
      id: "address",
      title: "Opened from an address",
      text: "Hold `open` yourself to keep it in the address, so that Back closes it and a link opens it. A view that is open from the first render stands there without a flight.",
    },
  ],
  examples: [
    "expanding-card-stories",
    "expanding-card-product",
    "expanding-card-list-row",
    "expanding-card-address",
  ],
  props: [
    { component: "ExpandingCard", rows: rootProps },
    {
      component: "ExpandingCardPreview",
      rows: { render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "ExpandingCardContent",
      rows: contentProps,
      inherits: everyPropOf("dialog", "Dialog.Popup"),
    },
    {
      component: "ExpandingCardClose",
      rows: closeProps,
      inherits: everyPropOf("dialog", "Dialog.Close"),
    },
    { component: "ExpandingCardShared", rows: sharedProps, inherits: renderNote("div") },
  ],
  // Open or closed is no axis: only one view can be open at a time.
  // Open, it would take the focus from the panel.
  panel: { controls: { ExpandingCard: { defaultOpen: false } } },
  variants: { axes: { size: ["md", "lg", "full"] } },
  keyboard: [
    { keys: "Enter, Space", action: "On the title of the card: opens the view." },
    { keys: "Tab", action: "Goes round inside the view." },
    { keys: "Escape", action: "Closes the view, also while it is still on its way." },
  ],
  accessibility:
    "The view is a modal dialog, named by ExpandingCardTitle. The focus moves into it and comes back to the title of the card, and the page behind it is out of reach meanwhile. The button in the card is named by the words in it and not by everything the card holds.",
  motion:
    "The surface and the shared pictures travel from their place in the card to their place in the view, and the rest follows a moment later. They are taken out of the page's layout for that time, and nothing is scaled. The card keeps its room, so the page stays still. Closing reads anew where the card is, and turns round if the view is still on its way. With reduced motion the view only fades.",
  variables: [
    {
      name: "--glowyx-expanding-card-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the large view. On a phone it has none.",
      part: "expanding-card-content",
    },
    {
      name: "--glowyx-expanding-card-width",
      default: "32rem",
      description: "How wide the large view gets at most, but for the size `full`.",
      part: "expanding-card-content",
    },
  ],
} as const satisfies Item;

import type { FlipCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const flipCardProps: PropDocs<FlipCardOwnProps> = {
  flipped: {
    type: "boolean",
    description: "Whether the back is up, when you hold the state.",
  },
  defaultFlipped: {
    type: "boolean",
    default: "false",
    description: "Whether it begins with the back up.",
  },
  onFlippedChange: {
    type: "(flipped: boolean, details: FlipCardChangeDetails) => void",
    description:
      'Called when the card is asked to turn. details has the event and the reason: "trigger-press", "card-press" or "hover".',
  },
  axis: {
    type: '"x" | "y"',
    default: '"y"',
    description: "y turns it sideways like a page, x over its top.",
  },
  duration: {
    type: "number",
    default: "0.5",
    description: "Seconds a turn takes. 0 changes the side at once.",
  },
  flipOn: {
    type: '"press" | "hover"',
    default: '"press"',
    description:
      "hover also turns it while a mouse rests on it. The triggers work all the same, and touch needs them.",
  },
  pressAnywhere: {
    type: "boolean",
    default: "false",
    description:
      "Also turns it for a press on any free part, for people with a mouse or a finger. It still needs a trigger on each side.",
  },
  height: {
    type: '"tallest" | "front"',
    default: '"tallest"',
    description:
      "tallest makes room for the taller side. front is as tall as the front, and a longer back scrolls.",
  },
};

export default {
  kind: "effect",
  id: "flip-card",
  title: "Flip Card",
  description: "A card with two sides that turns over when it is asked to.",
  category: "interactive-effects",
  keywords: ["flashcard", "two-sided card", "3D card", "turn over", "card back", "reveal"],
  imports: ["CardContent", "FlipCard", "FlipCardBack", "FlipCardFront", "FlipCardTrigger"],
  usage: `<FlipCard>
  <FlipCardFront>
    <CardContent>
      <p>Bread for beginners</p>
      <FlipCardTrigger>What you need</FlipCardTrigger>
    </CardContent>
  </FlipCardFront>
  <FlipCardBack>
    <CardContent>
      <p>Flour, water, salt and a warm place</p>
      <FlipCardTrigger>Back to the front</FlipCardTrigger>
    </CardContent>
  </FlipCardBack>
</FlipCard>`,
  notes: [
    {
      id: "what-goes-where",
      title: "What goes on which side",
      text: "The back is for more of the same: an answer, a caption, details. What people need to decide or to act belongs on the front, because many never turn a card over. Put a `FlipCardTrigger` on each side and name what comes, such as “Show details”. A single trigger beside the two sides turns the card both ways.",
    },
    {
      id: "parts",
      title: "The parts inside",
      text: "Each side is a Card and holds Card's parts: `CardHeader`, `CardContent` and `CardFooter`. If you copy the source, add Card as well, or keep the one you have. To tell the sides apart, give one another background, such as `bg-muted`.",
    },
    {
      id: "height",
      title: "Height",
      text: 'The card is as tall as its taller side, so no text is cut and no height has to be set. Where a long back would leave the front half empty, set `height="front"`: the back then scrolls. Give that back its trigger at the top, in a `CardAction`.',
    },
    {
      id: "room",
      title: "Room to turn",
      text: "In the middle of a turn the card is a little taller than at rest. In a box that clips or scrolls, leave about 24 pixels around it.",
    },
  ],
  examples: [
    "flip-card-plan",
    "flip-card-question-cards",
    "flip-card-controlled",
    "flip-card-photo",
  ],
  exampleTitles: {
    "flip-card-question-cards": "Cards to learn with",
    "flip-card-controlled": "All turned by one button",
    "flip-card-photo": "A picture with its caption behind",
  },
  props: [
    { component: "FlipCard", rows: flipCardProps, inherits: renderNote("div") },
    {
      component: "FlipCardFront, FlipCardBack",
      rows: { className: classNameRow, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "FlipCardTrigger",
      rows: {
        onClick: {
          type: "(event) => void",
          description:
            "Called before the card is asked to turn. preventDefault() on the event leaves it as it is.",
        },
      },
      inherits: {
        text: "Takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  // axis and flipOn say how it turns, and nobody sees them in a card that lies still.
  variants: { axes: { height: ["tallest", "front"], side: ["front", "back"] } },
  size: {
    limit: 3000,
    why: "It is four parts in one file, and most of it isn't the turn: it hands the focus to the other side, tells a resting mouse from one that crosses, turns back from any angle, prints both sides and fades with reduced motion.",
  },
  keyboard: [
    { keys: "Enter or Space", action: "On a trigger, turns the card. The focus goes with it." },
  ],
  accessibility:
    "The triggers are real buttons. The side that is turned away is inert: Tab doesn't reach its links, and screen readers don't read it. When the card turns, the focus goes to the other side's trigger, whose description is that side for once, so it is read. A side without a trigger, or one that scrolls, gets the focus itself. Pressing anywhere on the card and hovering are extras for a mouse, never the only way.",
  motion:
    "Each side turns with a transform for half a second, and only while it turns. Asked to go back half way, it goes on from the angle it has come to. When the visitor has asked their system for reduced motion, the sides fade into each other without a turn.",
} as const satisfies Item;

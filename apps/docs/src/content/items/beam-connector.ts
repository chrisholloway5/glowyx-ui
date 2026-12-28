import type {
  BeamConnectorLineProps,
  BeamConnectorNodeOwnProps,
  BeamConnectorOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<BeamConnectorOwnProps> = {
  label: {
    type: "string",
    description:
      "What the whole picture shows. With it, screen readers hear a group of that name, with its lines in words. Leave it out when the picture is decoration.",
  },
  lineLabel: {
    type: "(names: { from: string; to: string; both: boolean }) => string",
    default: '"Mail to Hub", "Mail and Hub"',
    description:
      "Writes a line in words, for another language. Both is true for a line that goes both ways, or has no direction.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier for all lights: 2 is twice as fast, and 0 or less holds them where they are. At 1 they go 140 pixels a second, on short lines and long ones.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds all lights where they are; they go on from there.",
  },
};

const nodeProps: PropDocs<BeamConnectorNodeOwnProps> = {
  id: {
    type: "string",
    description: "The name lines find it by. It isn't written into the page as an id.",
  },
  label: {
    type: "string",
    default: "the text in it",
    description:
      "What screen readers call it in the lines. Give one to a node with a picture alone, or with more text than a name.",
  },
};

const side = '"auto" | "top" | "end" | "bottom" | "start"';

const lineProps: PropDocs<BeamConnectorLineProps> = {
  from: { type: "string", description: "The id of the node the line leaves." },
  to: { type: "string", description: "The id of the node it goes to." },
  shape: {
    type: '"curve" | "straight" | "step"',
    default: '"curve"',
    description: "A soft bend, a straight line, or right angles with round corners.",
  },
  bend: {
    type: "number",
    default: "0",
    description:
      "Pulls the middle of the line aside by so many pixels: down for a line that goes across, to the right for one that goes down. Less than 0 is the other way.",
  },
  fromSide: {
    type: side,
    default: '"auto"',
    description:
      "The side of the first node it leaves. With auto it is the one nearest to the other node. Start and end follow the reading direction.",
  },
  toSide: {
    type: side,
    default: '"auto"',
    description: "The side of the second node it comes in at.",
  },
  arrow: {
    type: '"none" | "end" | "both"',
    default: '"none"',
    description: "An arrow at the second node, or at both.",
  },
  dashed: { type: "boolean", default: "false", description: "Draws the line in dashes." },
  label: {
    type: "string",
    description:
      'What screen readers say for the line, instead of the names of its nodes: "New email arrives in the hub".',
  },
  flow: {
    type: '"forward" | "back" | "both" | "none"',
    default: '"forward"',
    description: "The way the light runs, or none for a line without light.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed of this line's light, on top of the speed of all. 0 or less is a line without light.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's cobalt and coral glows",
    description: "Two colours, for the front and the tail of the light. One is used for both.",
  },
  delay: {
    type: "number",
    default: "0",
    description:
      "Seconds before the first light sets out. Give lines side by side different ones, or they pulse as one.",
  },
};

export default {
  kind: "effect",
  id: "beam-connector",
  title: "Beam Connector",
  description: "Lines between any elements, with light that runs along them.",
  category: "interactive-effects",
  keywords: [
    "animated beam",
    "connect elements",
    "integrations",
    "diagram lines",
    "data flow",
    "pipeline",
    "arrows between elements",
  ],
  imports: ["BeamConnector", "BeamConnectorLine", "BeamConnectorNode"],
  usage:
    'export function MailToHub() {\n  return (\n    <BeamConnector\n      label="Mail goes to the hub"\n      style={{ display: "flex", justifyContent: "space-between", width: 320 }}\n    >\n      <BeamConnectorNode id="mail">Mail</BeamConnectorNode>\n      <BeamConnectorNode id="hub">Hub</BeamConnectorNode>\n      <BeamConnectorLine from="mail" to="hub" />\n    </BeamConnector>\n  );\n}',
  notes: [
    {
      id: "layout",
      title: "You place the nodes",
      text: "Lay the nodes out as you like, with a grid, a flex row or by hand, and leave room between them. The lines are drawn behind them, from edge to edge, and follow when the page wraps, a font loads or a node grows. A node that is hidden hides its lines. For data that needs a layout of its own, take a chart.",
    },
    {
      id: "backgrounds",
      title: "Lines that don't show",
      text: "They lie behind everything inside Beam Connector. A box round some of the nodes with a background of its own covers them: give that background to Beam Connector itself.",
    },
    {
      id: "two-lines",
      title: "Two lines between two nodes",
      text: "They are set apart by themselves. Use `bend` to pull a single line round something that stands in its way.",
    },
    {
      id: "content-security-policy",
      title: "With a content security policy",
      text: "The light needs `data:` in `img-src`. Without it the lines and arrows are there, and no light runs.",
    },
  ],
  examples: [
    "beam-connector-integrations",
    "beam-connector-pipeline",
    "beam-connector-both-ways",
    "beam-connector-org",
  ],
  props: [
    { component: "BeamConnector", rows: rootProps, inherits: renderNote("div") },
    { component: "BeamConnectorNode", rows: nodeProps, inherits: renderNote("div") },
    { component: "BeamConnectorLine", rows: lineProps },
  ],
  variants: {
    axes: {
      shape: ["curve", "straight", "step"],
      flow: ["forward", "back", "both", "none"],
      arrow: ["none", "end", "both"],
      line: ["solid", "dashed"],
    },
  },
  size: {
    limit: 3100,
    why: "Its three parts find each other, measure the nodes and follow them, and say each line in words. The shapes of the lines are in a file of their own.",
  },
  accessibility:
    "With a label it is a group of that name, and a list that only screen readers get says each line in words, such as Mail to Hub. Links and buttons in the nodes stay where they are in the order of Tab. The drawing itself is hidden. The lines keep 3:1 against the page in light and dark mode, and take the colour of text in forced colours.",
  motion: `The lights move by transform under a mask in the shape of the line, so nothing is painted again while they run. They keep one pace on lines of any length. With reduced motion no light runs, and an arrow shows the way it would have gone. ${pausesNote}`,
} as const satisfies Item;

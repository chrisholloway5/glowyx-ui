import type { IconTileOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const iconTileProps: PropDocs<IconTileOwnProps> = {
  variant: {
    type: '"soft" | "solid" | "outline" | "glow"',
    default: '"soft"',
    description:
      "A tint, a fill, a line around a card's surface, or a surface with light rising from its lower edge.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description: "What it is about, which sets the colour. The default one is neutral.",
  },
  size: {
    type: '"sm" | "md" | "lg" | "xl"',
    default: '"md"',
    description:
      "32, 40, 48 or 64px, with an icon of 16, 20, 24 or 32px. An icon with a size class of its own, such as size-5, keeps it.",
  },
  shape: {
    type: '"square" | "circle"',
    default: '"square"',
    description: "The corners of a square follow --radius.",
  },
  label: {
    type: "string",
    description:
      "What the icon says, for a tile with no words beside it. Without it, screen readers pass over the tile.",
  },
};

export default {
  kind: "component",
  id: "icon-tile",
  title: "Icon Tile",
  description: "An icon on a tinted shape, for features, lists, cards and empty states.",
  category: "data-display",
  keywords: ["icon box", "icon container", "feature icon", "themed icon", "icon badge", "app icon"],
  imports: ["IconTile"],
  usageImports: [{ from: "lucide-react", names: ["Rocket"] }],
  usage:
    'export function LaunchTile() {\n  return (\n    <IconTile tone="success">\n      <Rocket />\n    </IconTile>\n  );\n}',
  examples: [
    "icon-tile-basic",
    "icon-tile-tones",
    "icon-tile-feature-list",
    "icon-tile-in-a-card",
    "icon-tile-letters",
  ],
  exampleTitles: { "icon-tile-letters": "Letters and emoji" },
  notes: [
    {
      id: "beside-text",
      title: "Beside text",
      text: "A tile never shrinks, however long the words beside it are. Give the text `min-w-0`, so that a long word breaks there and doesn't push the row wide. With more than one line of text, `items-start` on the row keeps the tile at the top.",
    },
    {
      id: "pressing",
      title: "Not a button",
      text: "A tile is a picture. For something to press, use an `IconButton`. Inside a button or a link the tile lets every press through to it.",
    },
  ],
  props: [
    {
      component: "IconTile",
      rows: { ...iconTileProps, render: renderRow, className: classNameRow },
      inherits: renderNote("span"),
    },
  ],
  variants: {
    axes: {
      variant: ["soft", "solid", "outline", "glow"],
      tone: ["default", "brand", "info", "success", "warning", "error"],
      size: ["sm", "md", "lg", "xl"],
      shape: ["square", "circle"],
    },
  },
  accessibility:
    "Hidden from screen readers, since the words beside it say the same. With a label it is an image of that name. The icon keeps a contrast of 3:1 on its tile in every tone and variant, light and dark. Don't let the colour alone carry a meaning: choose an icon that shows it as well. In forced colours the tile is an outline.",
  variables: [
    {
      name: "--glowyx-icon-tile-size",
      default: "2.5rem",
      description: "How large the tile is. The icon is half as large.",
    },
    {
      name: "--glowyx-icon-tile-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.625)",
      description: "The corner of a `square` tile.",
    },
  ],
} as const satisfies Item;

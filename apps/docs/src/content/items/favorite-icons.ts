import type { FavoriteIconOwnProps, ThumbToggleIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const favoriteIconProps: PropDocs<FavoriteIconOwnProps> = {
  on: onRow("Fills the shape: it is chosen."),
  fill: {
    type: '"solid" | "soft"',
    default: '"solid"',
    description: "What fills the chosen one: the icon's colour, or a fifth of it.",
  },
  ...stateIconRows,
};

const thumbToggleIconProps: PropDocs<ThumbToggleIconOwnProps> = {
  direction: {
    type: '"up" | "down"',
    default: '"up"',
    description: "Where the thumb points.",
  },
  ...favoriteIconProps,
};

export default {
  kind: "icon",
  id: "favorite-icons",
  title: "Favourite Icons",
  description: "Heart, star, bookmark, thumb and pin that fill when they are chosen.",
  category: "icons",
  keywords: ["favorite", "like", "heart", "star", "bookmark", "save", "thumbs up", "vote", "pin"],
  imports: ["HeartToggleIcon", "Toggle"],
  usage:
    'export function Like() {\n  return (\n    <Toggle size="icon" aria-label="Like">\n      <HeartToggleIcon />\n    </Toggle>\n  );\n}',
  examples: ["favorite-icons-basic", "favorite-icons-in-a-toggle", "favorite-icons-votes"],
  notes: [
    {
      id: "colour",
      title: "A colour for the chosen one",
      text: "The icons have the colour of the text around them. While an icon follows its button only the button knows the state, so colour it from there. With `on` set, the icon has the attribute `data-on` for the same purpose.",
      code: '<Toggle size="icon" aria-label="Like" className="data-pressed:[&_svg]:text-chart-2">\n  <HeartToggleIcon />\n</Toggle>\n\n<HeartToggleIcon on={liked} className="data-on:text-chart-2" />',
    },
    {
      id: "name",
      title: "The button's name",
      text: 'Name the button after what it does, "Like", and keep that name when it is pressed: a Toggle says "pressed" by itself. A name that changes to "Unlike" as well says the opposite of the state.',
    },
  ],
  props: [
    { component: "HeartToggleIcon", rows: favoriteIconProps, inherits: svgNote },
    { component: "StarToggleIcon", rows: favoriteIconProps, inherits: svgNote },
    { component: "BookmarkToggleIcon", rows: favoriteIconProps, inherits: svgNote },
    { component: "ThumbToggleIcon", rows: thumbToggleIconProps, inherits: svgNote },
    { component: "PinToggleIcon", rows: favoriteIconProps, inherits: svgNote },
  ],
  variants: {
    axes: {
      icon: ["heart", "star", "bookmark", "thumb", "pin"],
      fill: ["solid", "soft"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      { when: { state: ["off"], fill: ["soft"] }, why: "Nothing is filled until it is chosen." },
    ],
  },
  accessibility:
    "Hidden from screen readers: `aria-pressed` on the button around it says the state. An outline and a filled shape differ without colour, in forced colours too.",
  motion:
    "A chosen icon dips, comes back a little larger and settles, in 260 ms, while it fills. Taking it back is a fade of 120 ms. It is CSS alone, and only a change starts it, so a page with thirty chosen hearts opens still. With reduced motion the change is instant.",
} as const satisfies Item;

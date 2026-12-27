import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-navigation",
  title: "Animated Navigation",
  description: "Home, calendar, map pin, globe, log in and out: icons for getting around.",
  category: "icons",
  keywords: ["sidebar icon", "menu icon", "house", "map", "sign in", "sign out", "door", "news"],
  imports: ["AnimatedHomeIcon"],
  usage:
    'export function HomeLink() {\n  return (\n    <a href="/" className="flex items-center gap-2">\n      <AnimatedHomeIcon />\n      Home\n    </a>\n  );\n}',
  examples: [
    "animated-navigation-basic",
    "animated-navigation-sidebar",
    "animated-navigation-bottom-bar",
    "animated-navigation-menu",
  ],
  exampleTitles: {
    "animated-navigation-sidebar": "In a sidebar",
    "animated-navigation-bottom-bar": "In a bar on a phone",
    "animated-navigation-menu": "In a menu",
  },
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedHomeIcon`, `AnimatedDashboardIcon`, `AnimatedCompassIcon`, `AnimatedMapPinIcon`, `AnimatedGlobeIcon`, `AnimatedRouteIcon`, `AnimatedLayersIcon`, `AnimatedCalendarIcon`, `AnimatedFlagIcon`, `AnimatedLogInIcon`, `AnimatedLogOutIcon` and `AnimatedNewspaperIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "sidebar",
      title: "Many below each other",
      text: "In a sidebar the pointer runs over all of the icons on its way to one. Each plays once and is over after half a second at most, so no wave follows the pointer. The whole link plays its icon, and on a touch screen a tap does.",
    },
    {
      id: "current",
      title: "The current page",
      text: 'Give the icon of the current page `look="duotone"` and leave the others as lines. The tint is a second sign beside the row\'s own, and nothing changes its place.',
      code: '<AnimatedHomeIcon look={current ? "duotone" : "line"} />',
    },
    {
      id: "doors",
      title: "Log in or import",
      text: "`AnimatedLogInIcon` and `AnimatedLogOutIcon` show a door, for an account. For a file that comes in or goes out, take the box of `AnimatedImportIcon` and `AnimatedExportIcon`.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "home",
        "dashboard",
        "compass",
        "map-pin",
        "globe",
        "route",
        "layers",
        "calendar",
        "flag",
        "log-in",
        "log-out",
        "newspaper",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
  },
  accessibility:
    "Hidden from screen readers: the link's own text says where it leads. A link that shows nothing but its icon needs a name, by `aria-label` on the link. In right-to-left text the two doors and the newspaper are turned round, and its lines write themselves from the right.",
  motion:
    "The door opens, tiles swap their heights, the needle swings past north, the pin hops, the globe turns once, the way draws itself, the page of the calendar flips. Each takes half a second at most, by the browser's own animations, and ends at the drawing it began with. With reduced motion the icon stands still.",
  size: {
    limit: 2_100,
    why: "It holds twelve drawings and their movements. An app carries those of the icons it imports.",
  },
} as const satisfies Item;

import type {
  FullscreenToggleIconOwnProps,
  SidebarToggleIconOwnProps,
  StateIconOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const plain = (shows: string): PropDocs<StateIconOwnProps> => ({
  on: onRow(shows),
  ...stateIconRows,
});

const sidebarRows: PropDocs<SidebarToggleIconOwnProps> = {
  side: {
    type: '"start" | "end" | "bottom"',
    default: '"start"',
    description: "Where the panel is. start and end follow the reading direction.",
  },
  ...plain("The panel is open."),
};

const fullscreenRows: PropDocs<FullscreenToggleIconOwnProps> = {
  kind: {
    type: '"corners" | "arrows"',
    default: '"corners"',
    description: "Four corners, or two arrows along the diagonal.",
  },
  ...plain("The whole screen is filled, so the icon points inwards."),
};

export default {
  kind: "icon",
  id: "layout-toggle-icons",
  title: "Layout Toggle Icons",
  description: "Sidebar, full screen, view and density symbols that show both states.",
  category: "icons",
  keywords: [
    "sidebar",
    "panel",
    "collapse",
    "full screen",
    "expand",
    "minimise",
    "list view",
    "grid view",
    "compact rows",
    "wrap lines",
  ],
  imports: ["SidebarToggleIcon", "Toggle"],
  usage:
    'export function ShowDetails() {\n  return (\n    <Toggle size="icon" aria-label="Details">\n      <SidebarToggleIcon side="end" />\n    </Toggle>\n  );\n}',
  examples: [
    "layout-toggle-icons-basic",
    "layout-toggle-icons-toolbar",
    "layout-toggle-icons-panels",
    "layout-toggle-icons-fullscreen",
  ],
  exampleTitles: {
    "layout-toggle-icons-toolbar": "A list's view and density",
    "layout-toggle-icons-fullscreen": "Full screen",
  },
  notes: [
    {
      id: "on",
      title: "What on means",
      text: "`on` is an open panel, a filled screen, a grid, dense rows and wrapped lines. The icon shows how things are, not what a press will do, but for full screen, where the arrows point to where a press leads.",
    },
    {
      id: "full-screen",
      title: "Leaving full screen",
      text: "People leave full screen with Escape, and no button is pressed then. So don't keep the state yourself: `useFullscreen` listens to the browser, and its `active` is what `on` and `aria-pressed` need.",
      code: 'const { active, toggle } = useFullscreen(stage);\n\n<Toggle aria-label="Full screen" pressed={active} onPressedChange={toggle}>\n  <FullscreenToggleIcon />\n</Toggle>',
    },
    {
      id: "names",
      title: "Names for the buttons",
      text: 'Name the button after the thing and let its state say the rest: "Sidebar" with `aria-expanded`, "Full screen", "Grid", "Compact rows" and "Wrap lines" with `aria-pressed`. A name that changes with the state as well would say it twice.',
    },
  ],
  props: [
    { component: "SidebarToggleIcon", rows: sidebarRows, inherits: svgNote },
    { component: "FullscreenToggleIcon", rows: fullscreenRows, inherits: svgNote },
    {
      component: "ViewToggleIcon",
      rows: plain("The grid. Off is the list."),
      inherits: svgNote,
    },
    {
      component: "DensityToggleIcon",
      rows: plain("The rows are dense."),
      inherits: svgNote,
    },
    {
      component: "WrapToggleIcon",
      rows: plain("Long lines go on in the next row."),
      inherits: svgNote,
    },
  ],
  variants: {
    axes: {
      icon: [
        "sidebar-start",
        "sidebar-end",
        "sidebar-bottom",
        "fullscreen-corners",
        "fullscreen-arrows",
        "view",
        "density",
        "wrap",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
  },
  accessibility:
    "Hidden from screen readers: the button has the name, and `aria-expanded` or `aria-pressed` says the state. The two states differ in shape, not in colour alone. The sidebar and the wrapped line turn round in right-to-left text.",
  motion:
    "The panel's edge slides, the corners change places through the middle, and the rows of the list part and become squares. It takes a fifth to a quarter of a second, in CSS alone, so nothing plays when the page opens. No line gets thinner on the way. With reduced motion the change is instant.",
  size: {
    limit: 1_700,
    why: "It is five icons in eight forms, each with two drawings and the way between them.",
  },
} as const satisfies Item;

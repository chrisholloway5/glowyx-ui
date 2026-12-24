import type {
  NavLevelsLinkOwnProps,
  NavLevelsOwnProps,
  NavLevelsPanelOwnProps,
  NavLevelsTitleOwnProps,
  NavLevelsTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const levelsProps: PropDocs<NavLevelsOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. The name of the landmark, such as "Shop". The first level goes by it too, so a back button says "Back to Shop".',
  },
  value: {
    type: "readonly string[]",
    description:
      "The way to the open level, when you hold it yourself: the values of the panels one after the other. [] is the first level.",
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "The way to the level that is open at first, in the server's HTML too.",
  },
  onValueChange: {
    type: "(value: string[], details: NavLevelsChangeDetails) => void",
    description:
      'Called with the new way when somebody goes down a level or back. details.reason is "trigger-press", "back-press" or "escape-key".',
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each link finds out from it whether it is the current one. Of several that fit, the one with the longest address wins.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The smallest height of a row: sm 32px, md 36px, lg 40px. Under a finger all are 44px, and a long name makes its row grow.",
  },
  variant: {
    type: '"plain" | "divided"',
    default: '"plain"',
    description:
      "divided draws a hairline between higher rows, for touch. The current row then stands out by its weight.",
  },
  height: {
    type: '"fill" | "auto"',
    default: '"fill"',
    description:
      "fill takes the height of the element around it. auto is as high as the open level and grows or shrinks with it, for a popover. Either scrolls when it has less room.",
  },
  backLabel: {
    type: "(title: string) => string",
    default: '(title) => "Back to " + title',
    description:
      'What the back buttons say, from the name of the level above. The name is "" when that level has none.',
  },
};

const panelProps: PropDocs<NavLevelsPanelOwnProps> = {
  value: {
    type: "string",
    description:
      "Its name in the value of NavLevels and for the trigger that opens it. The first level has none. Best the address that its pages share, such as /shop/lamps.",
  },
};

const triggerProps: PropDocs<NavLevelsTriggerOwnProps> = {
  value: { type: "string", description: "Required. The value of the panel it opens." },
  current: {
    type: "boolean",
    description:
      "Whether the current page is somewhere under it. By default it is when its value is an address and path is under that.",
  },
  icon: { type: "ReactNode", description: "Stands before the text, hidden from screen readers." },
};

const linkProps: PropDocs<NavLevelsLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current page. It wins over the path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too: /team on /team/3, never on /teams. exact takes only itself.",
  },
  icon: { type: "ReactNode", description: "Stands before the text, hidden from screen readers." },
};

const titleProps: PropDocs<NavLevelsTitleOwnProps> = {
  href: {
    type: "string",
    description: "The address of the level's own page, if it has one. The title is then a link.",
  },
};

export default {
  kind: "component",
  id: "nav-levels",
  title: "Nav Levels",
  description: "Goes through a deep navigation one level at a time, with a way back.",
  category: "navigation",
  keywords: ["drill down", "nested menu", "multi level", "mobile menu", "sidebar", "departments"],
  imports: [
    "NavLevels",
    "NavLevelsBack",
    "NavLevelsLink",
    "NavLevelsList",
    "NavLevelsPanel",
    "NavLevelsTitle",
    "NavLevelsTrigger",
  ],
  usage:
    '<NavLevels label="Shop">\n  <NavLevelsPanel>\n    <NavLevelsList>\n      <NavLevelsLink href="/new">New</NavLevelsLink>\n      <NavLevelsTrigger value="lamps">Lamps</NavLevelsTrigger>\n    </NavLevelsList>\n  </NavLevelsPanel>\n  <NavLevelsPanel value="lamps">\n    <NavLevelsBack />\n    <NavLevelsTitle href="/lamps">Lamps</NavLevelsTitle>\n    <NavLevelsList>\n      <NavLevelsLink href="/lamps/table">Table lamps</NavLevelsLink>\n    </NavLevelsList>\n  </NavLevelsPanel>\n</NavLevels>',
  examples: ["nav-levels-basic", "nav-levels-sidebar", "nav-levels-popover", "nav-levels-current"],
  exampleTitles: {
    "nav-levels-basic": "Three levels",
    "nav-levels-sidebar": "Settings in place of the main list",
    "nav-levels-popover": "In a popover",
    "nav-levels-current": "Open where the page is",
  },
  notes: [
    {
      id: "levels",
      title: "Levels",
      text: 'The panels stand side by side, not in each other: a `NavLevelsTrigger` opens the one with its `value`. The way to a level is a list of those values, so `["lamps", "table"]` is the second level under the first. If a level goes away while it is open, the nearest one above it takes its place. A trigger without a panel does nothing and says so in the console while you develop.',
    },
    {
      id: "height",
      title: "How high it is",
      text: 'By default it fills the element around it, which therefore needs a height, as a sidebar has. The rows then scroll and the way back stays in view. With `height="auto"` it is as high as its open level. Give it a `max-height` when it must not grow further.',
    },
    {
      id: "current-page",
      title: "The current page",
      text: "`path` marks the link to the page people are on. It doesn't open a level by itself: pass the way as `defaultValue`, or hold `value` and set it when the page changes. With addresses as the values, each trigger on the way is marked too.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to the link itself: that is how it finds out whether it is current. A press on a link changes nothing here. If a drawer or a popover is around it, close that yourself.",
      code: '<NavLevelsLink href="/lamps" render={<Link href="/lamps" />}>\n  Lamps\n</NavLevelsLink>',
    },
  ],
  props: [
    { component: "NavLevels", rows: levelsProps, inherits: partsNote },
    { component: "NavLevelsPanel", rows: panelProps },
    { component: "NavLevelsTrigger", rows: triggerProps },
    { component: "NavLevelsLink", rows: linkProps },
    { component: "NavLevelsTitle", rows: titleProps },
  ],
  size: {
    limit: 4_200,
    why: "Seven parts, and the levels themselves: their way, their names, the slide, the height and where the focus goes.",
  },
  variants: {
    axes: {
      variant: ["plain", "divided"],
      size: ["sm", "md", "lg"],
      level: ["first", "below"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the links and buttons of the level in sight." },
    { keys: "Enter", action: "Follows a link." },
    {
      keys: "Enter or Space",
      action: "On a row with an arrow: opens its level. On Back: goes back.",
    },
    {
      keys: "Escape",
      action: "Goes back one level. In a dialog or a popover it closes that instead.",
    },
  ],
  accessibility:
    'One nav with a name and a list for each level, named after its title. The rows that open a level are buttons with aria-expanded, not entries of a menu. When a level opens, the focus goes to its back button, which says where it leads and is described by the name of the new level; on the way back it returns to the row one came from. Levels out of sight are inert, so neither Tab nor a screen reader finds them. The current page has aria-current="page".',
  motion:
    "A level slides in over 200 ms from the end side, and back from the start side; right to left it is the other way round. A quick second press turns it round where it is. With reduced motion the levels change at once.",
} as const satisfies Item;

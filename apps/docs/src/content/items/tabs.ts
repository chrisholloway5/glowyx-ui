import type {
  TabsContentProps,
  TabsCountOwnProps,
  TabsListLabels,
  TabsListProps,
  TabsProps,
  TabsTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tabsProps = {
  value: {
    type: "string | number | null",
    description: "The value of the selected tab. Use with onValueChange to control the tabs.",
  },
  defaultValue: {
    type: "string | number | null",
    default: "the first tab that isn't disabled",
    description: "The value of the tab that starts selected, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string | number | null, details) => void",
    description: "Called with the new value when the selected tab changes.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the tabs run, and which arrow keys move between them.",
  },
} satisfies Partial<PropDocs<TabsProps>>;

const tabsListProps = {
  variant: {
    type: '"pill" | "line" | "ghost" | "enclosed"',
    default: '"pill"',
    description:
      "pill raises the selected tab on a grey tray, line underlines it on a thin line, ghost fills it and has no tray, enclosed opens it into a panel with a border.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the list, as Button's: 32, 40 or 44px.",
  },
  fullWidth: {
    type: "boolean",
    default: "false",
    description:
      "Shares the whole width out among the tabs, equally until one needs more. A vertical list ignores it.",
  },
  overflow: {
    type: '"clip" | "arrows" | "menu"',
    default: '"clip"',
    description:
      "What helps people when the tabs don't fit. clip lets the row scroll and shows nothing, arrows puts two buttons beside the row that move it, menu puts the last tabs into a menu, never the selected one. A vertical list always scrolls.",
  },
  labels: {
    type: "Partial<TabsListLabels>",
    description: 'The words that the list writes itself with overflow="menu". See below.',
  },
  activateOnFocus: {
    type: "boolean",
    default: "true",
    description:
      "Shows a tab's panel as soon as the arrow keys reach it. Set false to wait for Enter or Space.",
  },
  loopFocus: {
    type: "boolean",
    default: "true",
    description: "Moves focus from the last tab to the first, and back.",
  },
} satisfies Partial<PropDocs<TabsListProps>>;

const tabsTriggerProps = {
  value: {
    type: "string | number",
    description: "Names the tab. Matches the value of its TabsContent.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the tab and keeps it from being chosen.",
  },
} satisfies Partial<PropDocs<TabsTriggerProps>>;

const tabsContentProps = {
  value: {
    type: "string | number",
    description: "Names the panel. Matches the value of its TabsTrigger.",
  },
  keepMounted: {
    type: "boolean",
    default: "false",
    description: "Keeps the panel in the page, hidden, while its tab is not selected.",
  },
} satisfies Partial<PropDocs<TabsContentProps>>;

const tabsCountProps: PropDocs<TabsCountOwnProps> = {
  value: { type: "number | null", description: "Required. The count. 0 is shown and null isn't." },
  max: {
    type: "number",
    default: "99",
    description: "The highest number that is written out. Above it stands 99+, read out in full.",
  },
  label: {
    type: "string",
    description:
      'What a screen reader reads for it, such as "12 open". By default the count in full.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language that the number is written in. By default the visitor's.",
  },
};

const listLabels: PropDocs<TabsListLabels> = {
  more: {
    type: "(count: number) => string",
    default: '"3 more"',
    description: "What the button says that opens the tabs without room.",
  },
  moreName: {
    type: "(count: number) => string",
    default: '"3 more tabs"',
    description:
      "Its name for screen readers. Begin it with the words on the button, which people say to press it by voice.",
  },
};

export default {
  kind: "component",
  id: "tabs",
  title: "Tabs",
  description: "Panels of content shown one at a time, chosen from a row of tabs.",
  category: "navigation",
  keywords: ["tab bar", "tab panel", "tab list", "switch views", "underline", "pills", "overflow"],
  imports: ["Tabs", "TabsContent", "TabsList", "TabsTrigger"],
  usage:
    'export function AccountTabs() {\n  return (\n    <Tabs defaultValue="profile">\n      <TabsList aria-label="Account">\n        <TabsTrigger value="profile">Profile</TabsTrigger>\n        <TabsTrigger value="password">Password</TabsTrigger>\n      </TabsList>\n      <TabsContent value="profile">Your name and photo.</TabsContent>\n      <TabsContent value="password">Change your password.</TabsContent>\n    </Tabs>\n  );\n}',
  examples: [
    "tabs-basic",
    "tabs-line",
    "tabs-enclosed",
    "tabs-counts",
    "tabs-arrows",
    "tabs-menu",
    "tabs-vertical",
    "tabs-vertical-line",
  ],
  exampleTitles: {
    "tabs-line": "Under a title",
    "tabs-enclosed": "Opening into a panel",
    "tabs-arrows": "Many tabs, with arrows",
    "tabs-menu": "The rest in a menu",
    "tabs-vertical-line": "Vertical, on a line",
  },
  notes: [
    {
      id: "mark-that-glides",
      title: "A mark that glides",
      text: "Put `TabsIndicator` into the list, after the tabs. It takes the look of the list's `variant` and carries the mark of the selected tab to the next one. After a resize, and on the first paint, it is simply there. Without it each tab draws its own mark.",
      code: '<TabsList variant="line" aria-label="Project">\n  <TabsTrigger value="plan">Plan</TabsTrigger>\n  <TabsTrigger value="costs">Costs</TabsTrigger>\n  <TabsIndicator />\n</TabsList>',
    },
    {
      id: "without-room",
      title: "More tabs than fit",
      text: 'By default the row scrolls and nothing says so. For more than a handful of tabs, take `overflow="arrows"` when people browse through them, or `overflow="menu"` when they look for one by its name. Both draw a box around the list, which takes the whole width. `ref` and `className` stay on the list. A tab may come from a component of your own, one for each component: with a menu it is drawn a second time as a line of that menu. The code of the menu is a file of its own, which the page loads once a tab has no room. If that fails, as without a network, the row scrolls instead.',
    },
    {
      id: "enclosed-tabs",
      title: "Enclosed tabs",
      text: 'With `variant="enclosed"`, TabsList stands straight in Tabs, and TabsContent gets a border, the card\'s fill and 16px of room. Pass `className="p-0"` to TabsContent for a picture or a table that fills it.',
    },
  ],
  props: [
    {
      component: "Tabs",
      rows: tabsProps,
      inherits: everyPropOf("tabs", "Base UI Tabs"),
    },
    { component: "TabsList", rows: tabsListProps },
    { component: "TabsTrigger", rows: tabsTriggerProps },
    { component: "TabsContent", rows: tabsContentProps },
    { component: "TabsCount", rows: tabsCountProps },
    {
      component: "TabsIndicator",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("span"),
    },
    { component: "TabsListLabels", rows: listLabels },
  ],
  variants: {
    axes: {
      variant: ["pill", "line", "ghost", "enclosed"],
      size: ["sm", "md", "lg"],
      orientation: ["horizontal", "vertical"],
      overflow: ["clip", "arrows", "menu"],
      state: ["default", "selected", "disabled"],
    },
    except: [
      {
        when: { orientation: ["vertical"], overflow: ["arrows", "menu"] },
        why: "A vertical list always scrolls.",
      },
    ],
  },
  keyboard: [
    { keys: "Arrow keys", action: "Move to the previous or next tab and show its panel." },
    { keys: "Home or End", action: "Moves to the first or last tab and shows its panel." },
    { keys: "Tab", action: 'With overflow="menu": moves on to the button that opens the rest.' },
  ],
  accessibility:
    'Name the list with aria-label, or with aria-labelledby pointing at a heading. Only the selected tab is in the Tab order. The arrow keys move between tabs and show each panel as they reach it; pass activateOnFocus={false} when a panel is slow to show, so Enter or Space chooses it. A list too wide for its container scrolls sideways, and the focused or newly selected tab scrolls into view, without moving the page. The arrows of overflow="arrows" are for the pointer alone and hidden from screen readers, as the arrow keys do the same. The button of overflow="menu" stands after the list, says how many tabs are behind it, and gives the focus to the tab that is chosen there. A count is part of the tab\'s name. A vertical list scrolls inside Tabs when Tabs has a height; if it only has a max-height, pass className="self-stretch" to TabsList. In a right-to-left page, wrap your app in DirectionProvider with direction="rtl" as well as setting dir="rtl": the arrow keys follow the provider, not dir.',
  motion:
    "Colours change over 150 ms, and a TabsIndicator glides for 200 ms. With reduced motion both change at once, and a row jumps instead of scrolling.",
  variables: [
    {
      name: "--glowyx-tabs-height",
      default: "var(--glowyx-control-sm, 2rem)",
      description:
        "The height of a tab, whatever the list's size. Unset, it goes by variant and size.",
      part: "tabs-trigger",
    },
    {
      name: "--glowyx-tabs-gap",
      default: "0.25rem",
      description: "Between the tabs.",
      part: "tabs-list",
    },
    {
      name: "--glowyx-tabs-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description:
        "The corner of the tray and of the tabs. Tabs with a line below them keep theirs.",
      part: ["tabs-list", "tabs-trigger"],
    },
    {
      name: "--glowyx-tabs-line",
      default: "var(--glowyx-line-strong, 2px)",
      description: "How thick the line at the chosen tab is.",
      part: "tabs-trigger",
    },
  ],
} as const satisfies Item;

import type { TabsContentProps, TabsListProps, TabsProps, TabsTriggerProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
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

export default {
  kind: "component",
  id: "tabs",
  title: "Tabs",
  description: "Panels of content shown one at a time, chosen from a row of tabs.",
  category: "navigation",
  keywords: ["tab bar", "tab panel", "tab list", "switch views"],
  imports: ["Tabs", "TabsContent", "TabsList", "TabsTrigger"],
  usage:
    'export function AccountTabs() {\n  return (\n    <Tabs defaultValue="profile">\n      <TabsList aria-label="Account">\n        <TabsTrigger value="profile">Profile</TabsTrigger>\n        <TabsTrigger value="password">Password</TabsTrigger>\n      </TabsList>\n      <TabsContent value="profile">Your name and photo.</TabsContent>\n      <TabsContent value="password">Change your password.</TabsContent>\n    </Tabs>\n  );\n}',
  examples: ["tabs-basic", "tabs-vertical"],
  props: [
    {
      component: "Tabs",
      rows: tabsProps,
      inherits: everyPropOf("tabs", "Base UI Tabs"),
    },
    { component: "TabsList", rows: tabsListProps },
    { component: "TabsTrigger", rows: tabsTriggerProps },
    { component: "TabsContent", rows: tabsContentProps },
  ],
  variants: { axes: { orientation: ["horizontal", "vertical"], state: ["default", "disabled"] } },
  keyboard: [
    { keys: "Arrow keys", action: "Move to the previous or next tab and show its panel." },
    { keys: "Home or End", action: "Moves to the first or last tab and shows its panel." },
  ],
  accessibility:
    'Name the list with aria-label, or with aria-labelledby pointing at a heading. Only the selected tab is in the Tab order. The arrow keys move between tabs and show each panel as they reach it; pass activateOnFocus={false} when a panel is slow to show, so Enter or Space chooses it. A list too wide for its container scrolls sideways, and the focused tab scrolls into view. A vertical list scrolls inside Tabs when Tabs has a height; if it only has a max-height, pass className="self-stretch" to TabsList. In a right-to-left page, wrap your app in DirectionProvider with direction="rtl" as well as setting dir="rtl": the arrow keys follow the provider, not dir.',
  motion: "Colours change over 150 ms; at once with reduced motion.",
} as const satisfies Item;

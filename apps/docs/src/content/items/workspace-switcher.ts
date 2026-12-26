import type {
  WorkspaceSwitcherActionOwnProps,
  WorkspaceSwitcherContentOwnProps,
  WorkspaceSwitcherEntry,
  WorkspaceSwitcherItemOwnProps,
  WorkspaceSwitcherLabels,
  WorkspaceSwitcherProps,
  WorkspaceSwitcherTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import { containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs, PropRow } from "../types.ts";

const rootProps: PropDocs<WorkspaceSwitcherProps> = {
  items: {
    type: "Entry[] | { label, items: Entry[] }[]",
    required: true,
    description: "The entries, or groups of them. What an entry has stands in the second table.",
  },
  value: {
    type: "string | null",
    description: "The id of the one people are in, when your app keeps it.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The one at first, when the switcher keeps it.",
  },
  onValueChange: {
    type: "(value, details) => void | Promise<void>",
    description:
      "Called with the id somebody chose; the whole entry is `details.item`. Return a promise, and the new name shows with a spinner until it settles. If it is rejected, the former name comes back.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Runs with what `onValueChange` was rejected with. Tell people there. Without this handler it goes to the console.",
  },
  switching: {
    type: "boolean",
    default: "false",
    description:
      "Whether the app is on its way to another one, such as `isPending` of the `useTransition` that goes there. The one that was chosen shows with a spinner meanwhile.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "The entries are still on their way. A skeleton of the same size stands in, until the current one is among `items`.",
  },
  search: {
    type: '"auto" | boolean',
    default: '"auto"',
    description:
      "The search field. By itself it is there from eight entries on, and for fewer as soon as somebody types a letter.",
  },
  collapsed: {
    type: "boolean",
    default: "what the Sidebar around it says, or false",
    description: "Shows the picture only, with the name in a tooltip.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts it out of use." },
  open: { type: "boolean", description: "Whether the panel is open, when your app decides it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the panel is open at first.",
  },
  onOpenChange: {
    type: "(open, details) => void",
    description: "Called when the panel opens or closes, with the reason.",
  },
  labels: {
    type: "Partial<WorkspaceSwitcherLabels>",
    description: "The words it writes itself, each with an English default. See the last table.",
  },
  children: {
    type: "ReactNode",
    description: "A `WorkspaceSwitcherTrigger` and a `WorkspaceSwitcherContent`.",
  },
};

const entryFields: PropDocs<WorkspaceSwitcherEntry> = {
  id: {
    type: "string",
    required: true,
    description:
      "What `onValueChange` gets. The colour behind the first letters comes from it too, so a team keeps its colour when it is renamed.",
  },
  name: {
    type: "string",
    required: true,
    description: "Cut off on the button, whole in the panel.",
  },
  detail: {
    type: "string",
    description:
      "A short second line, such as the plan. It tells two of one name apart, and the search finds it.",
  },
  image: {
    type: "string | ReactNode",
    description:
      "The address of a picture, or a mark of your own, such as an icon. Without it the first letters of the name show.",
  },
  href: {
    type: "string",
    description:
      "Its page, for an app in which a workspace is an address. The entry is a link then.",
  },
  disabled: { type: "boolean", default: "false", description: "Can be seen and not chosen." },
};

const triggerProps: PropDocs<WorkspaceSwitcherTriggerOwnProps> = {
  variant: {
    type: '"row" | "outline" | "plain"',
    default: '"row"',
    description:
      "row fills the width of a sidebar and has a fill under the mouse, outline is a box as wide as its text, and plain is text without a box, for a top bar.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The smallest height: 36px with everything in one line, 48px or 56px.",
  },
};

const contentProps: PropDocs<WorkspaceSwitcherContentOwnProps> &
  Record<"side" | "container", PropRow> = {
  renderItem: {
    type: "(item: Entry) => ReactElement",
    description:
      "Draws an entry, for a router's link or something at the end of the row. Return a `WorkspaceSwitcherItem`.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below the entries: `WorkspaceSwitcherAction`s.",
  },
  side: {
    ...sideRow("the panel", "the button"),
    default: '"bottom", or "inline-end" when it is folded',
  },
  container: containerRow("the panel"),
};

const itemProps: PropDocs<WorkspaceSwitcherItemOwnProps> & Record<"render", PropRow> = {
  item: {
    type: "Entry",
    required: true,
    description:
      "The entry, as `renderItem` gets it. Its picture, name and detail are drawn from it.",
  },
  children: {
    type: "ReactNode",
    description: "What stands at the end of the row, such as a Badge.",
  },
  render: {
    type: "ReactElement",
    description: "A router's link. The entry's `href` is handed to it.",
  },
};

const actionProps: PropDocs<WorkspaceSwitcherActionOwnProps> = {
  icon: {
    type: "ReactNode",
    default: "a plus",
    description: "The icon before the words. null for none.",
  },
  href: { type: "string", description: "Makes it a link." },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether a press closes the panel.",
  },
};

const labelRows: PropDocs<WorkspaceSwitcherLabels> = {
  trigger: {
    type: "string",
    default: '"Workspace"',
    description: "What is switched. It names the button and the panel for screen readers.",
  },
  placeholder: {
    type: "string",
    default: '"Choose a workspace"',
    description: "Shows while none is chosen.",
  },
  search: { type: "string", default: '"Search"', description: "Stands in the search field." },
  empty: {
    type: "string",
    default: '"Nothing found"',
    description: "Shows when there is no entry, or none that fits what was typed.",
  },
  results: {
    type: "(count: number) => string",
    default: '(count) => count + " results"',
    description: "What screen readers hear once people stop typing.",
  },
};

export default {
  kind: "component",
  id: "workspace-switcher",
  title: "Workspace Switcher",
  description: "Shows the team or project one is in and switches to another, with a search.",
  category: "navigation",
  keywords: [
    "team switcher",
    "organization switcher",
    "account switcher",
    "project picker",
    "tenant",
    "sidebar header",
  ],
  needs: ["combobox", "searchable-select", "avatar"],
  imports: [
    "WorkspaceSwitcher",
    "WorkspaceSwitcherAction",
    "WorkspaceSwitcherContent",
    "WorkspaceSwitcherTrigger",
  ],
  usage:
    'const teams = [\n  { id: "harbour", name: "Harbour Team", detail: "12 people" },\n  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },\n];\n\nexport function TeamSwitcher() {\n  return (\n    <WorkspaceSwitcher items={teams} defaultValue="harbour">\n      <WorkspaceSwitcherTrigger />\n      <WorkspaceSwitcherContent>\n        <WorkspaceSwitcherAction href="/teams/new">New team</WorkspaceSwitcherAction>\n      </WorkspaceSwitcherContent>\n    </WorkspaceSwitcher>\n  );\n}',
  examples: [
    "workspace-switcher-basic",
    "workspace-switcher-groups",
    "workspace-switcher-many",
    "workspace-switcher-in-a-sidebar",
    "workspace-switcher-links",
    "workspace-switcher-saving",
  ],
  exampleTitles: {
    "workspace-switcher-groups": "Groups, and a new team",
    "workspace-switcher-many": "Forty entries and a search",
    "workspace-switcher-in-a-sidebar": "In a sidebar that folds",
    "workspace-switcher-links": "Each team has an address",
    "workspace-switcher-saving": "A change that can fail",
  },
  notes: [
    {
      id: "one",
      title: "When there is only one",
      text: "Somebody with a single team and nothing to do in the panel sees its name as plain text, not a button that opens nothing. With an action below the entries, such as New team, it is a button from the first team on.",
    },
    {
      id: "links",
      title: "When a workspace is an address",
      text: "Give the entries an `href`, and they are links: they open in a new tab with Ctrl or Command, and `onValueChange` is still called; `details.cancel()` there keeps people on the page. With a router, draw them with its link through `renderItem`. Take the `value` from the address, and hand the router's waiting state on as `switching`, so that the button shows at once where people are going.",
      code: "<WorkspaceSwitcher items={teams} value={params.team} switching={isPending}>\n  <WorkspaceSwitcherTrigger />\n  <WorkspaceSwitcherContent\n    renderItem={(team) => (\n      <WorkspaceSwitcherItem item={team} render={<Link href={team.href} />} />\n    )}\n  />\n</WorkspaceSwitcher>",
    },
    {
      id: "pictures",
      title: "Pictures and colours",
      text: "Without a picture the first letters of the name stand on a colour that comes from the `id`. The same team has the same colour everywhere, but two teams can share one. Letters stay whole in every script, and so does an emoji or a flag.",
    },
    {
      id: "words",
      title: "Not a workspace",
      text: "For projects, shops or gardens, say so in `labels`: `trigger` is what screen readers hear before the name.",
    },
  ],
  props: [
    { component: "WorkspaceSwitcher", rows: rootProps },
    { component: "WorkspaceSwitcher entry", rows: entryFields },
    {
      component: "WorkspaceSwitcherTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes any attribute of a",
        label: "button",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/button",
      },
    },
    {
      component: "WorkspaceSwitcherContent",
      rows: contentProps,
      inherits: everyPropOf("combobox", "Base UI Combobox Popup"),
    },
    {
      component: "WorkspaceSwitcherItem",
      rows: itemProps,
      inherits: everyPropOf("combobox", "Base UI Combobox Item"),
    },
    {
      component: "WorkspaceSwitcherAction",
      rows: actionProps,
      inherits: renderNote("button"),
    },
    { component: "WorkspaceSwitcher labels", rows: labelRows },
  ],
  variants: {
    axes: {
      variant: ["row", "outline", "plain"],
      size: ["sm", "md", "lg"],
      state: ["default", "switching", "loading", "collapsed"],
    },
  },
  keyboard: [
    {
      keys: "Enter, Space, or an arrow key",
      action: "On the button: opens the panel at the current entry.",
    },
    {
      keys: "Letters",
      action: "On the button or in the panel: search. The field comes up with the first letter.",
    },
    {
      keys: "Up and Down",
      action: "Move through the entries, and from the last one into the actions.",
    },
    { keys: "Enter", action: "Switches to the marked entry." },
    { keys: "Tab", action: "Goes on to the actions below the entries." },
    { keys: "Escape", action: "Closes the panel and changes nothing." },
  ],
  accessibility:
    'The button is a combobox with the name from `labels.trigger` and the current entry as its value: "Workspace, Harbour Team". The panel is a dialog with a search field and a list of options, in which the current one is selected. The actions stand after the list and are plain buttons and links, not options. After a choice the focus goes back to the button, which has the new name by then. The pictures are decoration and aren\'t read, so give two entries of one name a `detail`.',
  motion:
    "The panel fades in within 150 ms, and not at all with reduced motion. The spinner waits 200 ms, so a quick change shows none.",
  size: {
    limit: 4_600,
    why: "One control that is a button, a skeleton, plain text or a folded picture, with a panel of entries, links and actions.",
  },
  variables: [
    {
      name: "--glowyx-workspace-switcher-width",
      default: "16rem",
      description: "The least width of the menu.",
      part: "combobox-content",
    },
  ],
} as const satisfies Item;

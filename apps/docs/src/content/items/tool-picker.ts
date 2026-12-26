import type {
  ToolPickerGroupOwnProps,
  ToolPickerItemOwnProps,
  ToolPickerOwnProps,
  ToolPickerPart,
  ToolPickerProps,
  ToolPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { alignRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<
  Omit<ToolPickerOwnProps, "children"> &
    Pick<ToolPickerProps, "open" | "defaultOpen" | "onOpenChange">
> = {
  value: {
    type: "string[]",
    description: "The ids of what is on. An app with parts counts by the ids of its parts.",
  },
  defaultValue: { type: "string[]", default: "[]", description: "What is on to begin with." },
  onValueChange: {
    type: "(value: string[], { reason }) => void",
    description:
      'Called when something is switched. reason is "item", "all", "chip" or "connect". Ids that aren\'t offered at the moment stay in the value.',
  },
  max: { type: "number", description: "How many can be on at once. Default: any number." },
  size: { type: '"sm" | "md"', default: '"md"', description: "sm for a small prompt." },
  running: {
    type: "boolean",
    default: "false",
    description: "An answer runs now: the list says that changes count from the next one.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be switched. The list still opens, to be read.",
  },
  labels: {
    type: "Partial<ToolPickerLabels>",
    description:
      "The words it writes itself: title, trigger, all, parts, some, writes, connect, connectAgain, expired, failed, full, running, chips, remove, removed and more.",
  },
  open: { type: "boolean", description: "Whether the list is open, when you keep it yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open to begin with.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the list opens or closes.",
  },
};

const triggerProps: PropDocs<ToolPickerTriggerOwnProps> = {
  variant: {
    type: '"icon" | "chips"',
    default: '"icon"',
    description: "Shows how many are on, or which, each with a cross.",
  },
  maxChips: {
    type: "number",
    default: "4",
    description: "So many chips are shown, and a button for the rest.",
  },
  children: { type: "ReactNode", description: "The icon. Default a spanner." },
};

const groupProps: PropDocs<ToolPickerGroupOwnProps> = {
  title: { type: "string", description: "Its name, which stands above it. Required." },
  showAll: {
    type: "boolean",
    default: "true",
    description: "Whether its name has a checkbox for all of it. It needs two tools.",
  },
};

const itemProps: PropDocs<ToolPickerItemOwnProps> = {
  value: {
    type: "string",
    description: "The id that goes into the value, unless it has tools. Required.",
  },
  title: { type: "string", description: "Its name. Required." },
  description: { type: "ReactNode", description: "What it is for, in a line." },
  icon: { type: "ReactNode", description: "Stands before the name, and in its chip." },
  status: {
    type: '"ready" | "connect" | "connecting" | "error"',
    default: '"ready"',
    description:
      "connect: somebody has to connect it first, or again. connecting: that is on its way. error: it didn't work.",
  },
  error: { type: "string", description: "What went wrong, in words, for the status error." },
  onConnect: {
    type: "() => unknown",
    description:
      'Called to connect. Set status to "ready" once it has worked. Return false, or a promise that gives false or rejects, when it didn\'t.',
  },
  tools: {
    type: "ToolPickerPart[]",
    description: "The parts of a connected app, each with a switch of its own.",
  },
  writes: {
    type: "boolean",
    default: "false",
    description: "It changes something, and doesn't only read.",
  },
  disabled: { type: "boolean", default: "false", description: "It can't be switched." },
};

const partRows: PropDocs<ToolPickerPart> = {
  value: { type: "string", description: "The id that goes into the value. Required." },
  title: { type: "string", description: "Its name. Required." },
  description: { type: "string", description: "More about it, in a line." },
  writes: { type: "boolean", description: "It changes something, and doesn't only read." },
};

export default {
  kind: "component",
  id: "tool-picker",
  title: "Tool Picker",
  description:
    "Switches on what the assistant may use in this chat: search, files, connected apps.",
  category: "ai",
  keywords: ["connectors", "integrations", "mcp", "plugins", "web search", "capabilities", "agent"],
  imports: ["ToolPicker", "ToolPickerContent", "ToolPickerItem", "ToolPickerTrigger"],
  usage:
    'export function Tools() {\n  return (\n    <ToolPicker defaultValue={["web"]}>\n      <ToolPickerTrigger />\n      <ToolPickerContent>\n        <ToolPickerItem value="web" title="Web search" description="Finds pages" />\n        <ToolPickerItem value="files" title="Your files" />\n      </ToolPickerContent>\n    </ToolPicker>\n  );\n}',
  examples: [
    "tool-picker-basic",
    "tool-picker-connected-apps",
    "tool-picker-chips",
    "tool-picker-connect",
  ],
  exampleTitles: {
    "tool-picker-basic": "Search, files and code",
    "tool-picker-connected-apps": "Apps with parts to choose",
    "tool-picker-chips": "What is on stands in the prompt",
    "tool-picker-connect": "An app that isn't connected yet",
  },
  notes: [
    {
      id: "value",
      title: "What is in the value",
      text: "The ids of single tools: `[\"web\", \"calendar.read\"]`. An app with `tools` is never in it by its own id, only its parts are. An id that no item offers now stays in the value and isn't shown or counted, so an app that is briefly down doesn't lose people's choice. Leave out what you can't offer when you call the model.",
    },
    {
      id: "connect",
      title: "Connecting",
      text: "`onConnect` opens the way in, and your app sets `status`: `connecting`, then `ready` or `error`. Only `ready` switches the tool on, and only when somebody had asked for it here. Of an app with parts, those that only read are switched on, and the list of parts opens, so that people decide about the rest themselves.",
      code: '<ToolPickerItem\n  value="calendar"\n  title="Calendar"\n  status={status}\n  onConnect={async () => {\n    setStatus("connecting");\n    setStatus((await connectCalendar()) ? "ready" : "error");\n  }}\n/>',
    },
    {
      id: "expired",
      title: "A connection that has ended",
      text: "Give the tool the status `connect` again and leave its id in the value. The list then says that the connection has ended and offers to connect again, and its chip has a warning. It doesn't drop out quietly, and people can still switch it off.",
    },
    {
      id: "writes",
      title: "What may change things",
      text: "Set `writes` on every tool that sends, saves or deletes. It then says so beside its name. It is a word for people and no protection: ask before such a tool runs.",
    },
  ],
  props: [
    { component: "ToolPicker", rows: rootProps },
    {
      component: "ToolPickerTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes the other props of",
        label: "Icon Button",
        href: "/docs/components/icon-button/",
      },
    },
    {
      component: "ToolPickerContent",
      rows: {
        side: sideRow("the list", "the trigger", '"top"'),
        align: alignRow("the list", "the trigger", '"start"'),
        sideOffset: sideOffsetRow("the list", "the trigger"),
        container: containerRow("the list"),
      },
      inherits: everyPropOf("popover", "Base UI's Popover.Popup"),
    },
    { component: "ToolPickerGroup", rows: groupProps },
    { component: "ToolPickerItem", rows: itemProps },
    { component: "tools", rows: partRows },
  ],
  // Open, it would take the focus from the panel.
  panel: { controls: { ToolPicker: { defaultOpen: false } } },
  variants: {
    axes: {
      variant: ["icon", "chips"],
      size: ["sm", "md"],
      status: ["ready", "connect", "connecting", "error"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens the list on the trigger, and switches a tool in it." },
    { keys: "Tab", action: "To the next switch, checkbox or button." },
    { keys: "Escape", action: "Closes the list, and the focus goes back to the trigger." },
    { keys: "Delete or Backspace", action: "On the cross of a chip: switches that tool off." },
  ],
  accessibility:
    "The trigger says how many tools are on: “Tools, 3 on”. The list is a dialog with groups of switches, each named by its title and described by its line. An app with parts and a group have a checkbox, because a switch has no state for “some”. Connect has the name of its app, and when it has done its work the focus goes to the switch that takes its place. What went wrong and why no more can be switched on is said in words, and read out when it comes up.",
  motion:
    "The list fades in over 150 ms, and the parts of an app open and close. With reduced motion both happen at once.",
  size: {
    limit: 4700,
    why: "Parts, groups, chips, a limit and connecting are one list with one value.",
  },
  variables: [
    {
      name: "--glowyx-tool-picker-list-width",
      default: "20rem",
      description: "How wide the popup is.",
      part: "tool-picker-content",
    },
  ],
} as const satisfies Item;

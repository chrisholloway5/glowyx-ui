import type { StatusDotOwnProps, StatusOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shared = {
  tone: {
    type: '"default" | "info" | "success" | "warning" | "error" | "progress"',
    default: '"default"',
    description:
      "What the state means, which sets the colour and the icon. progress is for something under way. A word that isn't one of these, such as a new one from your server, is drawn as default.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text, 12, 14 or 16px, and the dot and icon that go with it.",
  },
  pulse: {
    type: "boolean",
    default: "false",
    description: "A slow ring round the dot, for what is going on right now.",
  },
} as const;

const statusProps: PropDocs<StatusOwnProps> = {
  tone: shared.tone,
  variant: {
    type: '"dot" | "icon" | "soft" | "outline"',
    default: '"dot"',
    description:
      "A dot before the word, the tone's icon, or a pill with a dot: tinted, or with a line round it.",
  },
  size: shared.size,
  pulse: shared.pulse,
  icon: {
    type: "ReactNode",
    description: "Stands in place of the dot or the tone's icon. Pass null to show none.",
  },
  live: {
    type: "boolean",
    default: "false",
    description: "Has a screen reader read the state when it changes while somebody watches.",
  },
  children: {
    type: "ReactNode",
    description: "The word. Required: a colour alone tells nothing to somebody who can't see it.",
  },
};

const dotProps: PropDocs<StatusDotOwnProps> = {
  ...shared,
  label: {
    type: "string",
    description: 'What the dot says, such as "Online". Required: it is read in the dot\'s place.',
  },
};

export default {
  kind: "component",
  id: "status",
  title: "Status",
  description: "A dot or icon with a word: online, delayed, failed, or any state of your own.",
  category: "data-display",
  keywords: ["state", "indicator", "dot", "online", "health", "live", "uptime"],
  imports: ["Status"],
  usage: 'export function OrderState() {\n  return <Status tone="success">Delivered</Status>;\n}',
  examples: ["status-basic", "status-looks", "status-services", "status-live", "status-dot-alone"],
  exampleTitles: {
    "status-looks": "Four looks",
    "status-services": "A list of services",
    "status-live": "A state that changes",
    "status-dot-alone": "The dot alone",
  },
  notes: [
    {
      id: "status-or-badge",
      title: "Status, Badge or Tag",
      text: "A Status says how something is, and changes with it. A `Badge` holds a count or a short label. A `Tag` is a topic or a person, which can be a link or be removed.",
    },
    {
      id: "own-states",
      title: "Your own states",
      text: "Keep one list that gives each state its tone and its word, and use it everywhere. A state that the list doesn't have yet is drawn in grey.",
      code: 'const states = {\n  shipped: { tone: "progress", word: "On its way" },\n  delivered: { tone: "success", word: "Delivered" },\n} as const;\n\nconst state = states[order.state];\n\n<Status tone={state?.tone}>{state?.word ?? order.state}</Status>',
    },
  ],
  props: [
    { component: "Status", rows: statusProps, inherits: renderNote("span") },
    { component: "StatusDot", rows: dotProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      tone: ["default", "info", "success", "warning", "error", "progress"],
      variant: ["dot", "icon", "soft", "outline"],
      size: ["sm", "md", "lg"],
      pulse: ["off", "on"],
    },
    except: [
      { when: { variant: ["icon"], pulse: ["on"] }, why: "The ring goes round a dot." },
      {
        when: { tone: ["default"], pulse: ["on"] },
        why: "The grey tone is for what isn't going on.",
      },
    ],
  },
  accessibility:
    "Plain text to a screen reader: the dot and the icon are hidden, and the word says it all. Where colour may be lost, as in print, take the icon variant, in which each tone has a shape of its own. live makes it a polite status region: keep it on the page and change its word. StatusDot has role img and its label as its name: say near it in words what its colour means, for those who see it but can't tell the colours apart.",
  motion:
    "The pulse is one CSS animation of size and opacity that lays nothing out again, so a table can hold hundreds. With reduced motion it is a ring that stands still. Let few things pulse at a time.",
  variables: [
    {
      name: "--glowyx-status-radius",
      type: "radius",
      default: "min(calc(var(--radius) * 4), 0.875rem)",
      description: "The corner of a status that has a ground or an edge.",
    },
  ],
} as const satisfies Item;

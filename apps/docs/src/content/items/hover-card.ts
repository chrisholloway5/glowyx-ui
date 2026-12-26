import type {
  HoverCardContentOwnProps,
  HoverCardContentProps,
  HoverCardFactsOwnProps,
  HoverCardHeaderOwnProps,
  HoverCardOwnProps,
  HoverCardProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<HoverCardOwnProps> = {
  openDelay: {
    type: "number",
    default: "400",
    description:
      "How long the pointer rests on the trigger before the card opens, in milliseconds.",
  },
  closeDelay: {
    type: "number",
    default: "200",
    description: "How long the card stays after the pointer has left it, in milliseconds.",
  },
  load: {
    type: "() => Promise<unknown>",
    description:
      "Gets what the card shows, and HoverCardContent hands it to its function child. It runs once the pointer or the keyboard focus has been on the trigger for 100 ms, or when the card opens.",
  },
  cacheKey: {
    type: "string",
    description:
      'Cards with the same key load once between them, such as "person:42". Without it each card loads for itself, and keeps that even when load changes: give a key to a card that can come to be about somebody else.',
  },
};

const rootProps = {
  open: { type: "boolean", description: "Whether the card is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at the start. It then takes the focus.",
  },
  onOpenChange: {
    type: "(open, details) => void",
    description:
      'Runs when the card opens or closes. details.reason is "trigger-hover" when the pointer did it, and details.cancel() keeps things as they are.',
  },
} satisfies Partial<PropDocs<HoverCardProps>>;

const contentOwnProps: PropDocs<HoverCardContentOwnProps> = {
  children: {
    type: "ReactNode | ((value: T) => ReactNode)",
    description:
      "The parts, or a function that makes them from what load came back with. Write the type at its parameter: (person: Person) => ….",
  },
  loading: {
    type: "ReactNode",
    description:
      "Shown while load runs. By default grey shapes for a header, a line and a button. Give it about the height of your card, so that the card doesn't grow under the pointer.",
  },
  error: {
    type: "ReactNode | (({ error, retry }) => ReactNode)",
    description: "Shown when load failed. By default errorLabel and a button that tries again.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading details"',
    description: "The card's name for screen readers while it loads.",
  },
  errorLabel: {
    type: "string",
    default: '"The details couldn’t be loaded"',
    description: "Says that loading failed.",
  },
  retryLabel: { type: "string", default: '"Try again"', description: "The button below it." },
};

const placement = {
  side: {
    type: '"top" | "right" | "bottom" | "left" | "inline-start" | "inline-end"',
    default: '"bottom"',
    description: "The side of the trigger it opens on, while there is room.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"center"',
    description: "How it lines up with the trigger.",
  },
  sideOffset: { type: "number", default: "4", description: "The gap to the trigger, in pixels." },
} satisfies Partial<PropDocs<HoverCardContentProps>>;

const headerProps: PropDocs<HoverCardHeaderOwnProps> = {
  avatar: { type: "ReactNode", description: "An Avatar, or another picture of about 48px." },
  name: {
    type: "ReactNode",
    description: "Who or what it is, as text or as a link to its page. It names the card.",
  },
  description: { type: "ReactNode", description: "A line below the name." },
};

const factsProps: PropDocs<HoverCardFactsOwnProps> = {
  items: {
    type: "{ label: ReactNode; value: ReactNode }[]",
    description: "The facts in order. One whose value is null, undefined or false is left out.",
  },
};

export default {
  kind: "component",
  id: "hover-card",
  title: "Hover Card",
  description: "Details of a person or thing, on hover, by keyboard and by touch.",
  category: "overlays",
  keywords: ["profile card", "user card", "mention", "popover on hover", "peek", "quick view"],
  imports: ["HoverCard", "HoverCardContent", "HoverCardHeader", "HoverCardTrigger"],
  usage:
    'export function Mention() {\n  return (\n    <HoverCard>\n      <HoverCardTrigger>Mara Lindqvist</HoverCardTrigger>\n      <HoverCardContent>\n        <HoverCardHeader name="Mara Lindqvist" description="Product designer" />\n      </HoverCardContent>\n    </HoverCard>\n  );\n}',
  examples: [
    "hover-card-basic",
    "hover-card-loading",
    "hover-card-cover",
    "hover-card-project",
    "hover-card-group",
    "hover-card-failed",
  ],
  exampleTitles: {
    "hover-card-loading": "Loaded when it is wanted",
    "hover-card-cover": "With a cover",
    "hover-card-project": "A project",
    "hover-card-group": "A row of avatars",
    "hover-card-failed": "When loading fails",
  },
  notes: [
    {
      id: "hover-and-press",
      title: "Hover shows it, a press keeps it",
      text: "Under the pointer the card comes and goes, and leaves the focus where it is. A click, a tap, Enter or Space opens it to stay and moves the focus into it, so that everyone reaches its buttons. Pressing the trigger of a hovered card keeps that card. Scrolling closes one that is only hovered.",
    },
    {
      id: "which-one",
      title: "Preview Card, Popover or Tooltip",
      text: "For a link with a glimpse of the page it leads to, use Preview Card. For something people open on purpose, such as a small form, use Popover. For the name of an icon button, use Tooltip. The trigger of a Hover Card is a button, so give the card a link to the full page: in `name`, or as a button in `HoverCardActions`.",
    },
    {
      id: "loading",
      title: "Loading what it shows",
      text: "`load` runs shortly before the card opens, and its result is kept for 5 minutes. With the same `cacheKey`, all mentions of one person share one request. The key holds for the whole app, so put the kind of thing in it, and the account too if people can switch accounts without a reload. A new key loads anew: put a version in it when people can change what the card shows. An error is tried again on the next visit.",
      code: '<HoverCard load={() => getPerson(id)} cacheKey={"person:" + id}>\n  <HoverCardTrigger>{name}</HoverCardTrigger>\n  <HoverCardContent>\n    {(person: Person) => <HoverCardHeader name={person.name} description={person.role} />}\n  </HoverCardContent>\n</HoverCard>',
    },
    {
      id: "groups",
      title: "Cards that stand close together",
      text: "Put a `HoverCardGroup` around them. After the first card the next opens at once, and only one is open at a time. It adds no element, so it can stand around an `AvatarGroup`. Don't put a Hover Card inside another: use a plain link there.",
    },
  ],
  props: [
    { component: "HoverCard", rows: { ...ownProps, ...rootProps } },
    {
      component: "HoverCardTrigger",
      rows: {
        render: renderRow,
        disabled: { type: "boolean", default: "false", description: "The card doesn't open." },
      },
      inherits: everyPropOf("popover", "Base UI Popover Trigger"),
    },
    {
      component: "HoverCardContent",
      rows: { ...contentOwnProps, ...placement },
      inherits: everyPropOf("popover", "Base UI Popover Popup"),
    },
    { component: "HoverCardHeader", rows: headerProps, inherits: renderNote("div") },
    {
      component: "HoverCardFacts",
      rows: factsProps,
      inherits: { ...renderNote("div"), text: "Also takes any dl attribute. More on render in" },
    },
  ],
  variants: {
    axes: {
      layout: ["header", "header and facts", "cover"],
      side: ["top", "right", "bottom", "left"],
      state: ["ready", "loading", "error"],
    },
    except: [
      {
        when: { state: ["loading", "error"], side: ["top", "right", "left"] },
        why: "These states are the same on every side.",
      },
      {
        when: { state: ["loading", "error"], layout: ["header and facts", "cover"] },
        why: "The parts aren't there yet.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the trigger: opens the card and moves the focus into it." },
    {
      keys: "Tab",
      action:
        "Moves through what is in the card, and past its end closes it. On the way through a page it opens nothing.",
    },
    { keys: "Escape", action: "Closes the card. The focus goes back to the trigger." },
  ],
  accessibility:
    "The trigger is a button that says it opens a dialog, and the card is a dialog named by its header. A card without a HoverCardHeader needs an `aria-label` on HoverCardContent. A hovered card isn't announced. One that was opened by a press is, and when it had to load, its name is read out once it is there. Around a picture alone, give the trigger an `aria-label`.",
  motion:
    "The card fades and scales in from its trigger over 150 ms, and appears at once with reduced motion.",
  size: {
    limit: 3500,
    why: "Eight parts, the loading and keeping of what a card shows, and the group.",
  },
  variables: [
    {
      name: "--glowyx-hover-card-width",
      default: "20rem",
      description: "How wide it is.",
      part: "hover-card-content",
    },
    {
      name: "--glowyx-hover-card-gap",
      default: "0.75rem",
      description: "The space between two of its parts.",
      part: "hover-card-content",
    },
  ],
} as const satisfies Item;

import type { RefreshControlOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RefreshControlOwnProps> = {
  updatedAt: {
    type: "string | number | Date | null",
    description: "When the figures came.",
  },
  onRefresh: {
    type: "() => void | Promise<unknown>",
    description:
      "Required. Loads the figures again. A promise makes the button load, and a rejection counts as a failure.",
  },
  every: {
    type: "number",
    description: "How often it loads by itself, in seconds, when you control it. 0 is off.",
  },
  defaultEvery: { type: "number", default: "0", description: "The rhythm at first." },
  onEveryChange: {
    type: "(seconds: number) => void",
    description: "Runs when another rhythm is chosen.",
  },
  choices: {
    type: "number[]",
    default: "[0, 60, 300, 900]",
    description: "The rhythms of the menu, in seconds.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Rests, as it does while the page is hidden.",
  },
  staleAfter: {
    type: "number",
    description: "From which age on the figures are old, in seconds. Then it says Old with a sign.",
  },
  showAge: {
    type: "boolean",
    default: "true",
    description: "Shows the age beside the buttons. The button's name says it either way.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
  variant: {
    type: '"outline" | "ghost"',
    default: '"outline"',
    description: "How much the buttons stand out.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes it out of use, and stops the rhythm.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the times." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says the age already.",
  },
  labels: {
    type: "Partial<RefreshControlLabels>",
    description: "Its words, for another language.",
  },
};

export default {
  kind: "component",
  id: "refresh-control",
  title: "Refresh Control",
  description: "Says how old the figures are, fetches new ones and sets how often that happens.",
  category: "data-display",
  keywords: [
    "auto refresh",
    "reload",
    "last updated",
    "data freshness",
    "polling",
    "live dashboard",
  ],
  imports: ["RefreshControl"],
  clientUsage: true,
  usage: '<RefreshControl onRefresh={() => fetch("/api/orders")} />',
  examples: ["refresh-control-basic", "refresh-control-every-minute", "refresh-control-paused"],
  exampleTitles: {
    "refresh-control-every-minute": "Loads by itself",
    "refresh-control-paused": "Resting, and a failure",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "The control loads nothing itself. Do the request in `onRefresh`, give its promise back, and set `updatedAt` when new figures came. Reject the promise when it failed. It says nothing by itself: only a press by hand is followed by Updated or Couldn't update.",
    },
    {
      id: "rhythm",
      title: "When it loads by itself",
      text: "The rhythm counts from the end of the last load, so two never run at once. It rests while the page is hidden or `paused`, and loads once on coming back if it is due. After each failure the wait doubles, up to eight times the rhythm, and one success brings it back.",
    },
  ],
  props: [
    {
      component: "RefreshControl",
      rows: { ...ownProps, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "ghost"],
      size: ["sm", "md", "lg"],
      age: ["shown", "old", "hidden", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the refresh button, then to the rhythm." },
    { keys: "Enter or Space", action: "Loads again, or opens the rhythms." },
    { keys: "Up / Down", action: "Move among the rhythms." },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    "A group named Data with two buttons: Refresh, which says the age in its name, and How often, which says the rhythm. After a press by hand it says Updated or Couldn't update once. It says nothing when it loads by itself. Old and failed are words with a sign, not a colour alone.",
  motion: "The arrow turns while it loads. With reduced motion it stands still and a dot fades.",
} as const satisfies Item;

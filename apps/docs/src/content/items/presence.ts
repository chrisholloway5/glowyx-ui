import type { PresenceDotOwnProps, PresenceOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const status = {
  type: '"online" | "away" | "busy" | "offline" | "unknown"',
  default: '"unknown"',
};

const props: PropDocs<PresenceOwnProps> = {
  status: {
    ...status,
    description:
      "unknown draws no mark. Use it until your connection stands, so that nobody looks offline who isn't.",
  },
  children: {
    type: "ReactNode",
    description:
      "An Avatar, which gets the mark on its lower end corner. Without it the mark stands beside its word.",
  },
  showLabel: {
    type: "boolean",
    description:
      "Shows the words. false round an avatar, where they are only read out, and true without one.",
  },
  label: {
    type: "string",
    description:
      'What to say in place of the status\'s own word, such as "In a meeting". Pass "" when the page says it already.',
  },
  lastSeen: {
    type: "string | number | Date | null",
    description:
      "When somebody who is offline was there, as an ISO text with its zone, milliseconds or a Date. From a week on it is written as a date.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The size of the text, and of the mark beside it: 10, 12 or 14px. On an avatar the mark follows the avatar's size by itself.",
  },
  pulse: {
    type: "boolean",
    default: "false",
    description: "Sends out three soft waves when somebody comes online while the page is open.",
  },
  delay: {
    type: "number",
    default: "1000",
    description:
      "How long another status has to last before it is drawn, in milliseconds. Pass 0 for the reader's own status.",
  },
  labels: {
    type: "Partial<PresenceLabels>",
    description:
      'The words, for your language: online, away, busy, offline, justNow, and lastSeen(time), which gets the written time ("Last seen 5 min. ago").',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the time. Without it, that of DateSettingsProvider or the reader.",
  },
  timeZone: {
    type: "string",
    description: "Whose yesterday it is. Without it, that of DateSettingsProvider or the reader.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. With it the server's page says how long ago already, and not the date.",
  },
};

const dotProps: PropDocs<PresenceDotOwnProps> = {
  status: { ...status, description: "Which mark. unknown draws nothing." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "10, 12 or 14px." },
  pulse: {
    type: "boolean",
    default: "false",
    description: "Sends out three soft waves, once, when the mark comes into the page.",
  },
};

export default {
  kind: "component",
  id: "presence",
  title: "Presence",
  description: "Whether somebody is there: online, away, busy or gone, on an avatar or in text.",
  category: "feedback",
  keywords: ["online status", "availability", "last seen", "status dot", "away", "user status"],
  imports: ["Avatar", "AvatarFallback", "AvatarImage", "Presence"],
  usage:
    'export function Person() {\n  return (\n    <Presence status="online">\n      <Avatar>\n        <AvatarImage src="/ana.jpg" alt="Ana Reyes" />\n        <AvatarFallback>AR</AvatarFallback>\n      </Avatar>\n    </Presence>\n  );\n}',
  examples: ["presence-basic", "presence-label", "presence-last-seen", "presence-who-is-here"],
  exampleTitles: {
    "presence-basic": "On avatars",
    "presence-label": "In the head of a chat",
    "presence-last-seen": "When they were there",
  },
  notes: [
    {
      id: "shapes",
      title: "A shape for each state",
      text: "Green, amber and red look alike to many people. So online is a full disc, away a crescent, busy a disc with a bar and offline a ring. They can be told apart in grey, in print and in forced colours.",
    },
    {
      id: "delay",
      title: "It waits a second",
      text: "A phone in a tunnel is gone and back within a moment. Another status is drawn once it has lasted for a second, and the first one at once. Where people set their own status, pass `delay={0}`, or their click seems to do nothing.",
    },
    {
      id: "avatar-name",
      title: "With AvatarName",
      text: "Give it a PresenceDot as its mark, and the word as `markLabel`.",
      code: '<AvatarName name="Ana Reyes" mark={<PresenceDot status="online" />} markLabel="Online" />',
    },
    {
      id: "people",
      title: "Presence is for people",
      text: "How a server, an order or a build is doing is another matter. A Badge with a word says that.",
    },
  ],
  props: [
    { component: "Presence", rows: props, inherits: renderNote("span") },
    { component: "PresenceDot", rows: dotProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      status: ["online", "away", "busy", "offline"],
      size: ["sm", "md", "lg"],
      look: ["avatar", "avatar and words", "words", "dot"],
    },
  },
  accessibility:
    'The state is read after the name of the avatar: "Ana Reyes, Online". A mark is never the only sign, but PresenceDot alone is hidden from screen readers, so write the word beside it. A change isn\'t announced, since a list of people changes all the time. In a chat with one person you may say it yourself with useAnnounce.',
  motion:
    "Nothing moves unless you set pulse. Then three waves of size and opacity run over about four seconds when somebody comes online, and stop. With reduced motion there are none.",
} as const satisfies Item;

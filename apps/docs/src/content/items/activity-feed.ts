import type {
  ActivityActor,
  ActivityChangeOwnProps,
  ActivityEntry,
  ActivityFeedOwnProps,
  ActivityGroupOwnProps,
  ActivityItemOwnProps,
  ActivityTarget,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const feedProps: PropDocs<ActivityFeedOwnProps> = {
  items: {
    type: "ActivityEntry[]",
    description: "What happened, in the order it should stand in: the newest first.",
  },
  children: {
    type: "ReactNode",
    description:
      'In place of items: ActivityGroups with ActivityItems in them, or the ActivityItems alone with group="none".',
  },
  label: {
    type: "string",
    default: '"Activity"',
    description:
      "What it is, for screen readers. aria-labelledby with the id of a heading does too.",
  },
  group: {
    type: '"day" | "none"',
    default: '"day"',
    description: "A list for each day under its heading, or one list, whose times say the day.",
  },
  merge: {
    type: "boolean",
    default: "true",
    description:
      "Draws the same action by the same person as one line that opens. What has a detail or changes always stands alone.",
  },
  within: {
    type: "number",
    default: "15",
    description: "How many minutes at most lie between two that are merged.",
  },
  variant: {
    type: '"line" | "plain" | "cards"',
    default: '"line"',
    description: "A line that joins the entries, only room between them, or a card for each.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text, 13 or 14px, and of the pictures, 24 or 28px.",
  },
  relative: {
    type: "boolean",
    default: "true",
    description:
      'Says "5 min. ago" for what happened today, and in a list without days for the last week. With false it is the date and the time of day.',
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6 | null",
    default: "3",
    description: "The level of the days, one below the heading of the feed. null for plain text.",
  },
  sticky: {
    type: "boolean",
    default: "true",
    description: "Keeps the day at the top of what scrolls until the next one comes.",
  },
  onLoadMore: {
    type: "(options: { signal: AbortSignal }) => Promise<unknown>",
    description:
      "Fetches the older entries and puts them behind yours. The promise settles when that is done, and a rejection shows the error with a button to try again.",
  },
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether there are older entries.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The first entries are on their way.",
  },
  empty: {
    type: "ReactNode",
    description: "What a feed without entries shows instead of the word in labels.",
  },
  renderLink: {
    type: "(link: { href: string }) => ReactElement",
    description:
      "Draws the links with your router's own: ({ href }) => <Link href={href} />. Write the function outside the component, or each render of yours draws every entry again.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the dates. Default: that of DateSettingsProvider, else the visitor's.",
  },
  timeZone: {
    type: "string",
    description:
      "Whose days they are. Default: that of DateSettingsProvider, else the visitor's, and UTC until the page is hydrated.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it the server's HTML has dates, and the words follow in the browser.",
  },
  labels: {
    type: "Partial<ActivityFeedLabels>",
    description:
      "The words it writes itself, for another language: system, and, several, times, field, to, removed, showMore, showLess, ofValue and empty, and those of Load More.",
  },
};

const entryProps: PropDocs<ActivityEntry> = {
  id: {
    type: "string",
    description:
      "Required. Names it among the others. Of two with the same one the first is drawn.",
  },
  actor: {
    type: "ActivityActor | null",
    description: 'Whoever did it. Without one the sentence begins with "System".',
  },
  action: {
    type: "ReactNode",
    description:
      'Required. What they did, such as "changed". The person stands before it and the target behind it. A text with {actor} or {target} in it is the whole sentence: "{target} was paid".',
  },
  target: { type: "ActivityTarget", description: "What they did it to." },
  time: {
    type: "string | number | Date",
    description:
      'Required. A moment: an ISO text with its zone, milliseconds or a Date. Or a day, such as "2026-12-24".',
  },
  icon: {
    type: "ReactNode",
    description: "Stands in place of the person's picture.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description: "The colour of the icon. Say what it means in the sentence too.",
  },
  detail: {
    type: "ReactNode",
    description: "What belongs to it, below the sentence: the words of a comment, a picture.",
  },
  changes: {
    type: "ActivityFieldChange[]",
    description: "The fields it changed: { field, from, to } for each.",
  },
};

const actorProps: PropDocs<ActivityActor> = {
  name: { type: "string", description: "Required." },
  id: {
    type: "string",
    description: "Tells two people with one name apart. Default: the href, else the name.",
  },
  src: {
    type: "string",
    description: "The address of their picture. Without one, their initials are drawn.",
  },
  href: {
    type: "string",
    description: "The address of their page. Leave it out for somebody who is gone.",
  },
  lang: {
    type: "string",
    description:
      "The language of the name, where it isn't the page's, such as ar. A screen reader takes that voice.",
  },
};

const targetProps: PropDocs<ActivityTarget> = {
  label: { type: "ReactNode", description: "Required. What it is called." },
  href: { type: "string", description: "Its address. One that runs a script is never a link." },
  plural: {
    type: "string | ((count: number) => string)",
    description:
      'What several of them are called: "files" makes "6 files". A function gets the number, for a language with more than one plural.',
  },
};

const groupProps: PropDocs<ActivityGroupOwnProps> = {
  date: {
    type: "string | null",
    description:
      "The day of its heading, such as 2026-12-24. Without one there is no heading. null is for entries without a day.",
  },
  children: { type: "ReactNode", description: "ActivityItems." },
};

const itemProps: PropDocs<Pick<ActivityItemOwnProps, "entries">> = {
  entries: {
    type: "ActivityEntry[]",
    description:
      "The entries of a run from groupActivities, drawn as one line. They take the place of the other props, which are those of an ActivityEntry.",
  },
};

const changeProps: PropDocs<ActivityChangeOwnProps> = {
  field: { type: "string", description: 'Required. What was changed: "Status".' },
  from: { type: "ReactNode", description: "The old value. Leave it out for a field that was set." },
  to: { type: "ReactNode", description: "The new value. Leave it out for one that was removed." },
  labels: {
    type: "Partial<ActivityFeedLabels>",
    description:
      "Its words: field, to, removed, showMore, showLess and ofValue. By default those of the feed.",
  },
};

export default {
  kind: "component",
  id: "activity-feed",
  title: "Activity Feed",
  description: "Who did what and when: a history of people's actions, grouped by day.",
  category: "data-display",
  keywords: [
    "activity log",
    "audit log",
    "history",
    "timeline",
    "recent activity",
    "change history",
    "notifications",
  ],
  imports: ["ActivityFeed"],
  usage:
    'export function History() {\n  return (\n    <ActivityFeed\n      items={[\n        {\n          id: "1042",\n          actor: { name: "Ana Silva", href: "/people/ana" },\n          action: "commented on",\n          target: { label: "Budget 2027", href: "/files/budget" },\n          time: "2026-12-24T14:05:00Z",\n        },\n      ]}\n    />\n  );\n}',
  examples: [
    "activity-feed-basic",
    "activity-feed-changes",
    "activity-feed-with-comments",
    "activity-feed-dashboard-panel",
    "activity-feed-growing",
  ],
  exampleTitles: {
    "activity-feed-basic": "A week in a project",
    "activity-feed-changes": "What was changed",
    "activity-feed-with-comments": "Comments among the actions",
    "activity-feed-dashboard-panel": "The last five on a dashboard",
    "activity-feed-growing": "New ones above, older ones below",
  },
  notes: [
    {
      id: "sentence",
      title: "The sentence",
      text: "An entry is one sentence: the person, the action and the target. Write the action in the past, as the words between the two. Where a language has another order, put `{actor}` and `{target}` in the text, and it is the whole sentence.",
      code: '{ action: "commented on" }\n{ action: "{actor} hat {target} kommentiert" }\n{ action: "{target} was paid" }',
    },
    {
      id: "runs",
      title: "Runs",
      text: "When one person does the same thing again and again, each time at most 15 minutes after the one before, it is one line. It names up to two targets. Of more it says how many there are, with the `plural` of the target, and a press lists them all. An entry with a `detail` or with `changes` always stands alone, so nothing is hidden that has something to say.",
    },
    {
      id: "days",
      title: "Whose days they are",
      text: "Days are cut in the visitor's time zone. A server doesn't know that zone, so its HTML has the days and times of UTC, and they follow in the browser. If you know the zone, pass `timeZone`, and `now` for a page that is made for each visit: then the HTML is right from the start.",
      code: "<ActivityFeed items={items} timeZone={user.timeZone} now={Date.now()} />",
    },
    {
      id: "new-ones",
      title: "New entries",
      text: "Put new entries before the others whenever they come. They fade in, and what people read further down stays where it is. Screen readers don't announce them: in a busy project they would never stop.",
    },
    {
      id: "own-parts",
      title: "Your own parts",
      text: "`groupActivities` sorts and merges without drawing anything, on a server too. Draw its days with `ActivityGroup` and its runs with `ActivityItem`, and put between them what you like.",
      code: "<ActivityFeed>\n  {groupActivities(entries, { timeZone }).map(({ date, runs }) => (\n    <ActivityGroup key={date} date={date}>\n      {runs.map((run) => (\n        <ActivityItem key={run.id} entries={run.entries} />\n      ))}\n    </ActivityGroup>\n  ))}\n</ActivityFeed>",
    },
    {
      id: "which",
      title: "Which list to take",
      text: "Activity Feed is for short lines about what people did. For posts and articles that people read one by one, take Feed. For the steps of one thing, such as an order, take Timeline, and for a talk, Comment.",
    },
  ],
  props: [
    { component: "ActivityFeed", rows: feedProps, inherits: renderNote("div") },
    { component: "ActivityEntry", rows: entryProps },
    { component: "ActivityActor", rows: actorProps },
    { component: "ActivityTarget", rows: targetProps },
    { component: "ActivityGroup", rows: groupProps, inherits: renderNote("div") },
    {
      component: "ActivityItem",
      rows: itemProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a list item. More on render in",
      },
    },
    { component: "ActivityChange", rows: changeProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      variant: ["line", "plain", "cards"],
      size: ["sm", "md"],
      group: ["day", "none"],
      state: ["ready", "loading", "empty"],
    },
    except: [
      {
        when: { state: ["loading", "empty"], size: ["sm"] },
        why: "Without entries only the size of the text differs.",
      },
      {
        when: { state: ["loading", "empty"], group: ["none"] },
        why: "Without entries there are no days.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next link, or to the count of a merged run." },
    {
      keys: "Enter, Space",
      action: "On the count of a run, lists what it stands for, or folds it.",
    },
    { keys: "Enter", action: "On Load more, goes on to the first entry it has brought." },
  ],
  accessibility:
    'A list for each day, under a heading of the level you choose. Each entry reads as one sentence with its time: "Ana Silva commented on Budget 2027, 5 minutes ago, 14:05". Pictures and icons are left out of it. Between an old and a new value a screen reader hears "to", and the arrow is for the eyes. Times are time elements with the full date in their title. New entries aren\'t announced.',
  motion:
    "Entries that come in above fade in for half a second, and a run opens in 0.15 seconds. With reduced motion both are there at once. Times change once a minute at most, and only while the page is visible.",
  size: {
    limit: 5_300,
    why: "Sentences with their links, runs that open, old values beside new ones, days, and the place somebody reads at are one list.",
  },
  variables: [
    {
      name: "--glowyx-activity-feed-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of a `card`.",
      part: "activity-item",
    },
    {
      name: "--glowyx-activity-feed-pad",
      default: "0.75rem",
      description: "The space inside a `card`.",
      part: "activity-item",
    },
  ],
} as const satisfies Item;
